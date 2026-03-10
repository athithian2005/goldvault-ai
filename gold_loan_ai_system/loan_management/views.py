from rest_framework import viewsets, status
from rest_framework.response import Response
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny
from django.utils import timezone
from django.db import transaction
from django.db.models import Sum, Count
import uuid
import json
from decimal import Decimal
from datetime import date

from .models import (
    UserProfile, Customer, CustomerGoldLoan, GoldItem,
    SocietyMaster, SocietyGoldLoan, PaymentHistory, CustomerSession,
    Account, JournalEntry, JournalLineItem, VaultLocker, GoldPacket, CashDrawer, NewEntry, AuditLog
)
from .serializers import (
    UserProfileSerializer, CustomerSerializer, CustomerGoldLoanSerializer,
    GoldItemSerializer, SocietyMasterSerializer, SocietyGoldLoanSerializer,
    PaymentHistorySerializer, CustomerSessionSerializer,
    AccountSerializer, JournalEntrySerializer, VaultLockerSerializer, GoldPacketSerializer, CashDrawerSerializer, NewEntrySerializer
)
from .permissions import (
    IsOwnerOrAdmin, IsStaffOrHigher, IsAuditorOrHigher,
    IsAdminOrAuditorReadOnly, IsAdminStaffOrAuditorReadOnly, IsAdminOrStaffCreateReadOnly
)

class AuditableModelViewSet(viewsets.ModelViewSet):
    """
    Base ViewSet that automatically triggers an AuditLog entry for Create, Update, and Delete actions.
    Should be inherited by critical views instead of ModelViewSet.
    """
    def get_client_ip(self, request):
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            return x_forwarded_for.split(',')[0]
        return request.META.get('REMOTE_ADDR')

    def perform_create(self, serializer):
        instance = serializer.save()
        from .models import AuditLog
        
        user = self.request.user if self.request.user.is_authenticated else None
        AuditLog.objects.create(
            user=user,
            action='CREATE',
            model_name=instance.__class__.__name__,
            object_id=str(instance.pk),
            changes=json.dumps(serializer.data, default=str),
            ip_address=self.get_client_ip(self.request)
        )

    def perform_update(self, serializer):
        # Could diff old vs new here, but for simplicity logging new state
        instance = serializer.save()
        from .models import AuditLog
        
        user = self.request.user if self.request.user.is_authenticated else None
        AuditLog.objects.create(
            user=user,
            action='UPDATE',
            model_name=instance.__class__.__name__,
            object_id=str(instance.pk),
            changes=json.dumps(serializer.data, default=str),
            ip_address=self.get_client_ip(self.request)
        )

    def perform_destroy(self, instance):
        from .models import AuditLog
        user = self.request.user if self.request.user.is_authenticated else None
        AuditLog.objects.create(
            user=user,
            action='DELETE',
            model_name=instance.__class__.__name__,
            object_id=str(instance.pk),
            changes=json.dumps({'status': 'Deleted permanently or softly'}, default=str),
            ip_address=self.get_client_ip(self.request)
        )
        instance.delete()

class CustomerViewSet(viewsets.ModelViewSet):
    queryset = Customer.objects.all()
    serializer_class = CustomerSerializer
    permission_classes = [IsAdminStaffOrAuditorReadOnly]

    @action(detail=False, methods=['post'], permission_classes=[AllowAny])
    def login(self, request):
        mobile = (request.data.get('mobile') or '').strip()
        ticket_number = (request.data.get('ticket_number') or '').strip()

        if not mobile or not ticket_number:
            return Response({'error': 'Mobile and Ticket Number are required'}, status=status.HTTP_400_BAD_REQUEST)

        def normalize_mobile(value: str) -> str:
            digits = ''.join(ch for ch in value if ch.isdigit())
            # Keep last 10 digits for common India-format matching (+91, spaces, etc.)
            return digits[-10:] if len(digits) >= 10 else digits

        input_mobile_norm = normalize_mobile(mobile)
        if not input_mobile_norm:
            return Response({'error': 'Invalid mobile number format'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Prefer exact mobile match first.
            customer = Customer.objects.filter(mobile=mobile).first()
            if not customer:
                # Fallback: normalized mobile compare for tolerant matching.
                customer = next(
                    (c for c in Customer.objects.all() if normalize_mobile(c.mobile) == input_mobile_norm),
                    None
                )
            if not customer:
                raise Customer.DoesNotExist

            # Accept either ticket_number string or numeric loan id.
            if ticket_number.isdigit():
                loan = CustomerGoldLoan.objects.filter(customer=customer, id=int(ticket_number)).first()
            else:
                loan = CustomerGoldLoan.objects.filter(customer=customer, ticket_number__iexact=ticket_number).first()

            if not loan:
                return Response(
                    {'error': 'Invalid Loan ID / Ticket Number for this mobile'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Create session
            session_token = str(uuid.uuid4())
            session = CustomerSession.objects.create(customer=customer, session_token=session_token)
            
            return Response({
                'message': 'Login successful',
                'session_token': session.session_token,
                'customer_id': customer.id,
                'customer_name': customer.name
            })
        except Customer.DoesNotExist:
            return Response({'error': 'Customer not found'}, status=status.HTTP_404_NOT_FOUND)

class CustomerGoldLoanViewSet(AuditableModelViewSet):
    permission_classes = [IsAdminOrStaffCreateReadOnly]
    queryset = CustomerGoldLoan.objects.all().order_by('-starting_date')
    serializer_class = CustomerGoldLoanSerializer

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        # 1. Standard Validation
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        # 2. Get active user (Assuming standard Django auth for this professional system, fallback to first User for demo)
        from django.contrib.auth.models import User
        active_user = request.user if request.user.is_authenticated else User.objects.first()
        if not active_user:
            return Response({'error': 'System requires an active staff user to generate ledger entries.'}, status=400)

        # 3. Create the Loan Record
        loan = serializer.save()

        # 4. Generate Double-Entry Accounting (Ledger Logic)
        # Fetch or create the constant system accounts
        cash_account, _ = Account.objects.get_or_create(name="Main Vault Cash", defaults={'account_type': 'ASSET'})
        principal_receivable, _ = Account.objects.get_or_create(name="Loan Principal Receivable", defaults={'account_type': 'ASSET'})

        # The Journal Entry
        journal = JournalEntry.objects.create(
            transaction_id=f"TXN-DSB-{loan.ticket_number}-{uuid.uuid4().hex[:6]}".upper(),
            description=f"Loan Disbursement for Ticket {loan.ticket_number}",
            user=active_user
        )

        # Debit: Loan Principal Receivable (Increase Asset)
        JournalLineItem.objects.create(
            journal_entry=journal, account=principal_receivable,
            amount=loan.principal_amount, entry_type='DEBIT'
        )
        
        # Credit: Main Vault Cash (Decrease Asset)
        JournalLineItem.objects.create(
            journal_entry=journal, account=cash_account,
            amount=loan.principal_amount, entry_type='CREDIT'
        )

        # Update cache balances loosely 
        cash_account.balance = Decimal(str(cash_account.balance)) - Decimal(str(loan.principal_amount))
        cash_account.save()
        principal_receivable.balance = Decimal(str(principal_receivable.balance)) + Decimal(str(loan.principal_amount))
        principal_receivable.save()

        # 5. Generate Physical Gold Vaulting Strategy
        default_locker, _ = VaultLocker.objects.get_or_create(locker_number="L-DEFAULT", defaults={'branch_name': 'Main Branch'})
        GoldPacket.objects.create(
            loan=loan,
            barcode=f"PKT-{loan.ticket_number}",
            vault_locker=default_locker,
            appraiser_signature=active_user,
            custodian_signature=active_user
        )

        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)

    @action(detail=False, methods=['get'], permission_classes=[AllowAny])
    def customer_dashboard(self, request):
        session_token = request.headers.get('X-Session-Token')
        if not session_token:
            auth_header = request.headers.get('Authorization', '')
            # Backward compatibility for older clients that sent the raw token in Authorization.
            if auth_header and not auth_header.lower().startswith('bearer '):
                session_token = auth_header
        if not session_token:
            return Response({'error': 'Unauthorized'}, status=status.HTTP_401_UNAUTHORIZED)
        
        try:
            session = CustomerSession.objects.get(session_token=session_token, logout_time__isnull=True)
            customer = session.customer

            active_loans = CustomerGoldLoan.objects.filter(customer=customer, status='ACTIVE')
            closed_loans = CustomerGoldLoan.objects.filter(customer=customer, status='CLOSED')

            return Response({
                'active_loans': CustomerGoldLoanSerializer(active_loans, many=True).data,
                'closed_loans': CustomerGoldLoanSerializer(closed_loans, many=True).data,
                'full_history': CustomerGoldLoanSerializer(
                    CustomerGoldLoan.objects.filter(customer=customer).order_by('-starting_date'), many=True
                ).data
            })
        except CustomerSession.DoesNotExist:
            return Response({'error': 'Invalid or expired session'}, status=status.HTTP_401_UNAUTHORIZED)

    @action(detail=True, methods=['get'], permission_classes=[AllowAny])
    def settlement_quote(self, request, pk=None):
        loan = self.get_object()
        closure_date_str = request.query_params.get('closure_date')

        try:
            closure_date = date.fromisoformat(closure_date_str) if closure_date_str else date.today()
        except ValueError:
            return Response({'error': 'Invalid closure_date. Use YYYY-MM-DD.'}, status=400)

        if closure_date < loan.starting_date:
            return Response({'error': 'closure_date cannot be before loan starting_date.'}, status=400)

        dynamic_interest = loan.calculate_daily_interest(custom_end_date=closure_date)
        penal_interest = loan.penal_interest or Decimal('0.00')
        settlement_amount = loan.principal_amount + dynamic_interest + penal_interest

        return Response({
            'loan_id': loan.id,
            'ticket_number': loan.ticket_number,
            'closure_date': closure_date.isoformat(),
            'principal_outstanding': float(loan.principal_amount),
            'dynamic_interest': float(dynamic_interest),
            'penal_interest': float(penal_interest),
            'settlement_amount': float(round(settlement_amount, 2)),
        })

class GoldItemViewSet(AuditableModelViewSet):
    permission_classes = [IsAdminOrStaffCreateReadOnly]
    queryset = GoldItem.objects.all()
    serializer_class = GoldItemSerializer

class SocietyMasterViewSet(AuditableModelViewSet):
    permission_classes = [IsStaffOrHigher]
    queryset = SocietyMaster.objects.all()
    serializer_class = SocietyMasterSerializer

class SocietyGoldLoanViewSet(AuditableModelViewSet):
    permission_classes = [IsAdminOrStaffCreateReadOnly]
    queryset = SocietyGoldLoan.objects.all().order_by('-pledge_date')
    serializer_class = SocietyGoldLoanSerializer

class PaymentHistoryViewSet(AuditableModelViewSet):
    permission_classes = [IsAdminOrStaffCreateReadOnly]
    queryset = PaymentHistory.objects.all().order_by('-payment_date')
    serializer_class = PaymentHistorySerializer
    
    @transaction.atomic
    def create(self, request, *args, **kwargs):
        # 1. Validation Setup
        from decimal import Decimal
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        loan_id = request.data.get('loan')
        amount_paid = Decimal(str(request.data.get('amount_paid')))
        
        from django.contrib.auth.models import User
        active_user = request.user if request.user.is_authenticated else User.objects.first()

        # 2. Lock the row to prevent race conditions during payment (Bank grade concurrency)
        loan = CustomerGoldLoan.objects.select_for_update().get(id=loan_id)
        
        if loan.status in ['CLOSED', 'AUCTIONED', 'NPA']:
            return Response({'error': f'Cannot process payment. Loan is {loan.status}'}, status=400)

        # 3. Dynamic Financial Math
        current_interest_due = loan.calculate_daily_interest() + loan.penal_interest
        
        interest_paid = Decimal('0.00')
        principal_paid = Decimal('0.00')
        
        # Payment Waterfall: Interest first, then Principal
        if amount_paid >= current_interest_due:
            interest_paid = current_interest_due
            principal_paid = amount_paid - current_interest_due
        else:
            interest_paid = amount_paid
            principal_paid = Decimal('0.00')
            
        # Update Loan core balances strictly
        # If principal paid > actual principal left, consider it overpayment/settlement (for now, cap it)
        if principal_paid >= loan.principal_amount:
            principal_paid = loan.principal_amount
            loan.status = 'CLOSED'
            
            # Unseal gold packet logically
            if hasattr(loan, 'gold_packet'):
                loan.gold_packet.is_released = True
                loan.gold_packet.save()

        loan.principal_amount -= principal_paid
        # Reset current interest trackers as they are paid off
        loan.accrued_interest = Decimal('0.00') 
        loan.penal_interest = Decimal('0.00')
        loan.starting_date = timezone.now().date() # Reset accumulator date
        loan.save()

        # 4. Generate Ledger Entries
        payment_mode = request.data.get('payment_mode', 'CASH')
        
        # Determine the target asset account based on payment mode
        if payment_mode == 'UPI':
            asset_account_name = "UPI Transactions (Bank)"
        elif payment_mode == 'BANK':
            asset_account_name = "Main Bank Account"
        else:
            asset_account_name = "Main Vault Cash"
            
        cash_account, _ = Account.objects.get_or_create(name=asset_account_name, defaults={'account_type': 'ASSET'})
        principal_receivable, _ = Account.objects.get_or_create(name="Loan Principal Receivable", defaults={'account_type': 'ASSET'})
        interest_income, _ = Account.objects.get_or_create(name="Interest Income", defaults={'account_type': 'REVENUE'})
        
        journal = JournalEntry.objects.create(
            transaction_id=f"TXN-RPY-{loan.ticket_number}-{uuid.uuid4().hex[:6]}".upper(),
            description=f"Loan Repayment for {loan.ticket_number}",
            user=active_user
        )
        
        # Debit: Cash (+Asset)
        JournalLineItem.objects.create(journal_entry=journal, account=cash_account, amount=amount_paid, entry_type='DEBIT')
        
        # Credit: Principal Receivable (-Asset)
        if principal_paid > 0:
            JournalLineItem.objects.create(journal_entry=journal, account=principal_receivable, amount=principal_paid, entry_type='CREDIT')
            
        # Credit: Interest Income (+Revenue)
        if interest_paid > 0:
            JournalLineItem.objects.create(journal_entry=journal, account=interest_income, amount=interest_paid, entry_type='CREDIT')
            
        # Update account balances
        cash_account.balance = Decimal(str(cash_account.balance)) + Decimal(str(amount_paid)); cash_account.save()
        principal_receivable.balance = Decimal(str(principal_receivable.balance)) - Decimal(str(principal_paid)); principal_receivable.save()
        interest_income.balance = Decimal(str(interest_income.balance)) + Decimal(str(interest_paid)); interest_income.save()

        # 5. Create absolute payment history record
        payment = serializer.save(
            is_interest=(interest_paid > 0),
            is_principal=(principal_paid > 0),
            payment_mode=payment_mode,
            target_journal_entry=journal
        )

        headers = self.get_success_headers(serializer.data)
        
        # Manually trigger audit log since we fully overrode create() safely skipping super()
        from .models import AuditLog
        AuditLog.objects.create(
            user=active_user,
            action='CREATE',
            model_name='PaymentHistory',
            object_id=str(payment.pk),
            changes=json.dumps(serializer.data, default=str),
            ip_address=self.get_client_ip(self.request)
        )
        
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)

class CashDrawerViewSet(AuditableModelViewSet):
    """ EOD (End of Day) Cash Reconciliation """
    permission_classes = [IsAdminStaffOrAuditorReadOnly]
    queryset = CashDrawer.objects.all().order_by('-date')
    serializer_class = CashDrawerSerializer

    @action(detail=False, methods=['post'])
    def open_drawer(self, request):
        from django.contrib.auth.models import User
        active_user = request.user if request.user.is_authenticated else User.objects.first()
        opening_balance = request.data.get('opening_balance', 0)
        
        drawer, created = CashDrawer.objects.get_or_create(
            user=active_user, date=timezone.now().date(),
            defaults={'opening_balance': opening_balance}
        )
        if not created and drawer.is_closed:
            return Response({'error': 'Drawer already closed for today'}, status=400)
            
        return Response(CashDrawerSerializer(drawer).data)

    @action(detail=True, methods=['post'])
    def close_drawer(self, request, pk=None):
        drawer = self.get_object()
        if drawer.is_closed:
             return Response({'error': 'Already closed'}, status=400)
             
        # In a real system you'd calculate this by querying JournalEntries for this user today against the Cash Account
        actual_cash_counted = request.data.get('actual_cash_counted')
        if not actual_cash_counted:
            return Response({'error': 'Must provide actual_cash_counted'}, status=400)
            
        drawer.closing_balance = actual_cash_counted
        drawer.is_closed = True
        drawer.save()
        
        # Log Closure Explicitly
        from .models import AuditLog
        AuditLog.objects.create(user=request.user, action='UPDATE', model_name='CashDrawer', object_id=str(drawer.pk), changes="Drawer Closed", ip_address=self.get_client_ip(request))
        
        return Response({'message': 'Drawer closed successfully', 'final_balance': drawer.closing_balance})

class GoldPacketViewSet(AuditableModelViewSet):
    """ Vault Custody Tracking """
    permission_classes = [IsAdminOrAuditorReadOnly]
    queryset = GoldPacket.objects.all()
    serializer_class = GoldPacketSerializer
    
    @action(detail=True, methods=['post'])
    def release_to_customer(self, request, pk=None):
        packet = self.get_object()
        loan = packet.loan
        
        if loan.status != 'CLOSED':
            return Response({'error': 'Cannot release gold. Loan is not fully settled.'}, status=400)
            
        if packet.is_released:
            return Response({'error': 'Gold packet already released.'}, status=400)
            
        packet.is_released = True
        packet.save()
        return Response({'message': f'Gold Packet {packet.barcode} authorized for release to customer.'})

from .ai_logic import (
    update_customer_segments, update_loan_risk_scores, 
    calculate_business_health, check_gold_value_risk, forecast_profit
)

class AIFeaturesViewSet(viewsets.ViewSet):
    permission_classes = [IsOwnerOrAdmin] # ADMIN only

    @action(detail=False, methods=['post'], url_path='trigger-models')
    def trigger_models(self, request):
        update_customer_segments()
        update_loan_risk_scores()
        return Response({"message": "AI Models ran successfully: KMeans Segmenter & Risk Scorer updated."})

    @action(detail=False, methods=['get'], url_path='business-health')
    def business_health(self, request):
        score = calculate_business_health()
        return Response({"health_score": score})

    @action(detail=False, methods=['get'], url_path='gold-value-risk')
    def gold_value_risk(self, request):
        risks = check_gold_value_risk()
        return Response({"risky_loans": risks})

    @action(detail=False, methods=['get'], url_path='profit-forecast')
    def profit_forecast(self, request):
        try:
            result = forecast_profit()
            return Response({
                "success": True,
                "data": result,
                "error": None
            })
        except Exception as e:
            return Response({
                "success": False,
                "data": None,
                "error": "Forecast engine failure: " + str(e)
            }, status=500)

    @action(detail=False, methods=['get'], url_path='loan-risk/(?P<ticket_number>[^/.]+)')
    def loan_risk(self, request, ticket_number=None):
        from .models import CustomerGoldLoan
        try:
            loan = CustomerGoldLoan.objects.get(ticket_number=ticket_number)
            is_high_risk = loan.risk_score > 60
            return Response({
                "ticket_number": loan.ticket_number,
                "customer_name": loan.customer.name,
                "risk_score": loan.risk_score,
                "risk_level": "WARNING" if is_high_risk else "SAFE",
                "overdue_count": loan.customer.loans.filter(status='OVERDUE').count()
            })
        except CustomerGoldLoan.DoesNotExist:
            return Response({"error": "Loan not found"}, status=404)

class DashboardViewSet(viewsets.ViewSet):
    """
    Executive Dashboard Metrics endpoint.
    Retrieves key financial, risk, and cash metrics.
    """
    permission_classes = [IsAdminOrAuditorReadOnly]

    @action(detail=False, methods=['get'])
    def summary(self, request):
        today = timezone.now().date()
        first_day_of_month = today.replace(day=1)

        # 1. Live Financial Overview
        active_loans = CustomerGoldLoan.objects.filter(status='ACTIVE', is_deleted=False)
        total_active_loans = active_loans.count()
        total_principal = active_loans.aggregate(Sum('principal_amount'))['principal_amount__sum'] or 0.00
        
        total_gold_weight = GoldItem.objects.filter(loan__in=active_loans).aggregate(Sum('weight_gm'))['weight_gm__sum'] or 0.00
        
        interest_this_month = PaymentHistory.objects.filter(
            payment_date__gte=first_day_of_month,
            is_interest=True
        ).aggregate(Sum('amount_paid'))['amount_paid__sum'] or 0.00

        # Calculate expected interest for all active loans (rough estimate: monthly rate * principal)
        # Note: True accurate expected interest calculates daily. For a dashboard, sum of standard monthly run rate is often used.
        # We will loop for accuracy since calculate_daily_interest() is a property method on the model
        expected_interest = sum((loan.principal_amount * loan.interest_rate_monthly / Decimal('100.0')) for loan in active_loans)

        # 2. Risk & Exposure
        overdue_loans = CustomerGoldLoan.objects.filter(status='OVERDUE', is_deleted=False).count()
        
        # 3. Cash Monitoring
        # Get the latest cash drawer for today
        latest_drawer = CashDrawer.objects.filter(date=today).order_by('-id').first()
        current_drawer_balance = latest_drawer.closing_balance if latest_drawer and latest_drawer.is_closed else (latest_drawer.opening_balance if latest_drawer else 0.00)

        # Cash IN: Any payments today
        cash_in_today = PaymentHistory.objects.filter(payment_date=today).aggregate(Sum('amount_paid'))['amount_paid__sum'] or 0.00
        
        # Cash OUT: Any loans disbursed today
        cash_out_today = CustomerGoldLoan.objects.filter(starting_date=today, is_deleted=False).aggregate(Sum('principal_amount'))['principal_amount__sum'] or 0.00

        data = {
            "active_loans": total_active_loans,
            "principal_outstanding": float(total_principal),
            "gold_weight_total": float(total_gold_weight),
            "interest_this_month": float(interest_this_month),
            "expected_interest": float(expected_interest),
            "overdue_loans": overdue_loans,
            "cash_drawer_balance": float(current_drawer_balance),
            "cash_in_today": float(cash_in_today),
            "cash_out_today": float(cash_out_today)
        }

        return Response({
            "success": True,
            "data": data,
            "error": None
        })


class NewEntryViewSet(viewsets.ModelViewSet):
    queryset = NewEntry.objects.all().order_by('-created_at')
    serializer_class = NewEntrySerializer
    permission_classes = [IsAdminOrStaffCreateReadOnly]

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        # 1. Save the flat NewEntry record first
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        new_entry = serializer.save()

        # 2. Get active user
        from django.contrib.auth.models import User
        active_user = request.user if request.user.is_authenticated else User.objects.first()
        if not active_user:
            return Response({'error': 'System requires an active staff user.'}, status=400)

        # 3. Create or Get Customer
        customer, created = Customer.objects.get_or_create(
            mobile=new_entry.mobile,
            defaults={'name': new_entry.name, 'address': new_entry.place}
        )

        # 4. Create the CustomerGoldLoan record
        rate_per_gram = Decimal(new_entry.principal_amount) / Decimal(new_entry.weight) if new_entry.weight > 0 else Decimal('0')
        loan = CustomerGoldLoan.objects.create(
            ticket_number=new_entry.ticket_number,
            customer=customer,
            rate_per_gram=rate_per_gram,
            principal_amount=new_entry.principal_amount,
            interest_rate_monthly=new_entry.interest_rate,
            starting_date=new_entry.start_date,
            status='ACTIVE'
        )

        # 5. Create GoldItem
        GoldItem.objects.create(
            loan=loan,
            gold_type=new_entry.gold_type,
            weight_gm=new_entry.weight,
            purity='22K'
        )

        # 6. Generate Double-Entry Accounting
        cash_account, _ = Account.objects.get_or_create(name="Main Vault Cash", defaults={'account_type': 'ASSET'})
        principal_receivable, _ = Account.objects.get_or_create(name="Loan Principal Receivable", defaults={'account_type': 'ASSET'})

        journal = JournalEntry.objects.create(
            transaction_id=f"TXN-DSB-{loan.ticket_number}-{uuid.uuid4().hex[:6]}".upper(),
            description=f"Loan Disbursement for Ticket {loan.ticket_number}",
            user=active_user
        )

        JournalLineItem.objects.create(
            journal_entry=journal, account=principal_receivable,
            amount=loan.principal_amount, entry_type='DEBIT'
        )
        JournalLineItem.objects.create(
            journal_entry=journal, account=cash_account,
            amount=loan.principal_amount, entry_type='CREDIT'
        )

        cash_account.balance = Decimal(str(cash_account.balance)) - Decimal(str(loan.principal_amount))
        cash_account.save()
        principal_receivable.balance = Decimal(str(principal_receivable.balance)) + Decimal(str(loan.principal_amount))
        principal_receivable.save()

        # 7. Generate Physical Gold Vaulting Strategy
        default_locker, _ = VaultLocker.objects.get_or_create(locker_number="L-DEFAULT", defaults={'branch_name': 'Main Branch'})
        GoldPacket.objects.create(
            loan=loan,
            barcode=f"PKT-{loan.ticket_number}",
            vault_locker=default_locker,
            appraiser_signature=active_user,
            custodian_signature=active_user
        )

        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)


class AuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = AuditLog.objects.all().order_by('-timestamp')
    permission_classes = [IsAdminOrAuditorReadOnly]

    def list(self, request, *args, **kwargs):
        logs = self.get_queryset()[:500]
        data = [{
            'id': x.id,
            'action': x.action,
            'model_name': x.model_name,
            'object_id': x.object_id,
            'changes': x.changes,
            'ip_address': x.ip_address,
            'timestamp': x.timestamp,
            'user': x.user.username if x.user else None,
        } for x in logs]
        return Response(data)


class UserProfileViewSet(viewsets.ModelViewSet):
    queryset = UserProfile.objects.select_related('user').all().order_by('id')
    serializer_class = UserProfileSerializer
    permission_classes = [IsOwnerOrAdmin]  # ADMIN only

    @action(detail=False, methods=['post'])
    def create_account(self, request):
        from django.contrib.auth.models import User

        username = (request.data.get('username') or '').strip()
        password = request.data.get('password') or ''
        role = (request.data.get('role') or 'STAFF').strip().upper()
        first_name = (request.data.get('first_name') or '').strip()
        last_name = (request.data.get('last_name') or '').strip()
        email = (request.data.get('email') or '').strip()

        if not username or not password:
            return Response({'error': 'username and password are required.'}, status=400)

        if role not in ['ADMIN', 'STAFF', 'AUDITOR']:
            return Response({'error': 'role must be ADMIN, STAFF, or AUDITOR.'}, status=400)

        if User.objects.filter(username=username).exists():
            return Response({'error': 'username already exists.'}, status=400)

        user = User.objects.create_user(
            username=username,
            password=password,
            first_name=first_name,
            last_name=last_name,
            email=email
        )
        # Keep Django is_staff aligned for admin/staff users.
        user.is_staff = role in ['ADMIN', 'STAFF']
        user.save(update_fields=['is_staff'])

        profile = UserProfile.objects.create(user=user, role=role)
        data = UserProfileSerializer(profile).data
        return Response(data, status=201)
