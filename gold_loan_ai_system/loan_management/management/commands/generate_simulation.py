from django.core.management.base import BaseCommand
from django.utils import timezone
from django.db import transaction
from django.contrib.auth.models import User
import random
from datetime import timedelta
import uuid

from loan_management.models import (
    Customer, CustomerGoldLoan, GoldItem, PaymentHistory,
    Account, JournalEntry, JournalLineItem, VaultLocker, GoldPacket, CashDrawer
)

class Command(BaseCommand):
    help = 'Simulates 6 months of highly realistic Production Data for AI testing.'

    def generate_phone(self):
        return f"+91{random.randint(7000000000, 9999999999)}"

    def handle(self, *args, **options):
        self.stdout.write(self.style.WARNING("=== INITIATING 6-MONTH PRODUCTION SIMULATION ==="))
        self.stdout.write("Wiping existing non-system data...")
        
        # Danger: We delete data to simulate a fresh 6 month run
        PaymentHistory.objects.all().delete()
        JournalLineItem.objects.all().delete()
        JournalEntry.objects.all().delete()
        GoldItem.objects.all().delete()
        GoldPacket.objects.all().delete()
        VaultLocker.objects.all().delete()
        CustomerGoldLoan.objects.all().delete()
        Customer.objects.all().delete()
        Account.objects.all().delete()

        # 1. Setup Master Accounts
        self.stdout.write("Setting up Master Ledgers...")
        cash_acct, _ = Account.objects.get_or_create(name='Main Vault Cash', defaults={'account_type': 'ASSET'})
        prin_acct, _ = Account.objects.get_or_create(name='Gold Loan Principal Receivable', defaults={'account_type': 'ASSET'})
        int_acct, _ = Account.objects.get_or_create(name='Interest Income', defaults={'account_type': 'REVENUE'})
        pen_acct, _ = Account.objects.get_or_create(name='Penalties & Fees', defaults={'account_type': 'REVENUE'})

        # Setup 50 Vault Lockers
        lockers = []
        for i in range(1, 51):
            l, _ = VaultLocker.objects.get_or_create(locker_number=f"VL-{str(i).zfill(3)}")
            lockers.append(l)

        # 2. Setup Base State - The timeline
        end_date = timezone.now().date()
        start_date = end_date - timedelta(days=180) # 6 months ago

        self.stdout.write(f"Generating reality starting from: {start_date}")

        admin_user = User.objects.first()

        # Customer Types Profile Distribution:
        # 60% Low Risk (Always pays on time or closes early)
        # 25% Medium Risk (Pays, but frequently 5-15 days late. Good yield)
        # 10% High Risk (Rarely pays, crosses 90+ days NPA)
        # 5% Strategic Defaulter (Borrows max LTV right before a gold crash, never returns)

        customers = []
        # Generate 600 Customers roughly 100/mo
        self.stdout.write("Fabricating 600 KYC profiles...")
        for i in range(600):
            roll = random.random()
            if roll < 0.60:
                profile = 'LOW_RISK'
            elif roll < 0.85:
                profile = 'MED_RISK'
            elif roll < 0.95:
                profile = 'HIGH_RISK'
            else:
                profile = 'STRATEGIC_DEFAULTER'

            # Age is somewhat correlated to stability.
            age = random.randint(30, 65) if profile == 'LOW_RISK' else random.randint(21, 55)

            c = Customer.objects.create(
                name=f"Simulated_User_{i}_{profile}",
                mobile=self.generate_phone(),
                address=f"{random.randint(1, 100)} Market Street, District {random.randint(1, 5)}"
            )
            # Store profile in object for our simulation logic (not saved to DB this way, just in memory)
            c.ai_sim_profile = profile 
            customers.append(c)

        # 3. Time Loop: Replay the last 180 Days
        self.stdout.write("Iterating temporal engine through 180 days. This generates thousands of ledger rows...")
        
        current_date = start_date
        gold_price_per_gram = 6500.0 # Base gold price at start
        ticket_counter = 1000

        loans_in_system = []

        while current_date <= end_date:
            # SHOCK EVENT: Day 120 (4 months in), Gold price crashes 15%
            if current_date == start_date + timedelta(days=120):
                gold_price_per_gram = gold_price_per_gram * 0.85
                self.stdout.write(self.style.ERROR(f"\n[!] DAY 120 SHOCK: Gold Market crashed 15%. New Price: {gold_price_per_gram}\n"))
            else:
                # Normal daily minor fluctuation (+/- 0.2%)
                gold_price_per_gram = gold_price_per_gram * (1 + random.uniform(-0.002, 0.002))

            # A. Daily EOD / Start of Day Cash Drawer
            # We don't need to generate cash drawers for every day to keep it clean, but let's do it if needed.

            # B. Loan Origination (2-5 loans per day)
            num_loans_today = random.randint(2, 5)
            for _ in range(num_loans_today):
                customer = random.choice(customers)
                
                # Determine Loan Size based on customer type (Strategic defaulters go for big loans)
                if customer.ai_sim_profile == 'LOW_RISK':
                    weight = random.uniform(10.0, 50.0)
                elif customer.ai_sim_profile == 'MED_RISK':
                    weight = random.uniform(20.0, 100.0)
                elif customer.ai_sim_profile == 'HIGH_RISK':
                    weight = random.uniform(50.0, 150.0)
                else:
                    weight = random.uniform(100.0, 500.0) # Defaulters bring heavy chains

                ltv = 0.75 # 75% LTV standard
                principal = int(weight * gold_price_per_gram * ltv)

                ticket = f"TKT-{current_date.strftime('%Y%m')}-{ticket_counter}"
                ticket_counter += 1

                with transaction.atomic():
                    loan = CustomerGoldLoan.objects.create(
                        ticket_number=ticket,
                        customer=customer,
                        principal_amount=principal,
                        interest_rate_monthly=2.0,
                        starting_date=current_date
                    )
                    
                    # Collateral
                    GoldItem.objects.create(
                        loan=loan, gold_type="Mixed Jewellery", 
                        weight_gm=weight, purity="22K"
                    )

                    # Ledger Entries (Disbursement)
                    je = JournalEntry.objects.create(
                        date=current_date, description=f"Loan Origination {ticket}"
                    )
                    JournalLineItem.objects.create(journal_entry=je, account=prin_acct, debit=principal, credit=0)
                    JournalLineItem.objects.create(journal_entry=je, account=cash_acct, debit=0, credit=principal)

                    # Vault Custody
                    GoldPacket.objects.create(
                        loan=loan,
                        barcode=str(uuid.uuid4())[:8].upper(),
                        locker_number=random.choice(lockers),
                        appraiser_name="Simulated Appraiser",
                        sealed_date=current_date,
                        is_released=False
                    )
                    
                    loan.sim_customer_profile = customer.ai_sim_profile
                    loan.sim_last_payment_date = current_date
                    loans_in_system.append(loan)


            # C. Payment & Behavioral Simulation Engine
            for loan in loans_in_system:
                if loan.status in ['CLOSED', 'AUCTIONED']:
                    continue

                days_since_start = (current_date - loan.starting_date).days
                days_since_last_pay = (current_date - loan.sim_last_payment_date).days
                
                # 1. Update Core Accruals manually for the simulation context
                daily_rate = 2.0 / 30.0 / 100.0
                daily_interest_chunk = float(loan.principal_amount) * daily_rate
                
                # Technically our DRF model calculates this dynamically on GET.
                # But for payments in this loop, we need to know what they owe at this exact simulated moment.
                total_accrued = daily_interest_chunk * days_since_last_pay
                total_payable = float(loan.principal_amount) + total_accrued

                make_payment = False
                payment_amount = 0

                profile = loan.sim_customer_profile
                
                if profile == 'LOW_RISK':
                    # Pays exactly around 30 days
                    if days_since_last_pay >= random.randint(28, 32):
                        make_payment = True
                        payment_amount = total_accrued  # Just pays interest 
                        
                        # 20% chance to just pay off the whole loan early
                        if random.random() < 0.20:
                            payment_amount = total_payable

                elif profile == 'MED_RISK':
                    # Late payers (40-60 cycle)
                    if days_since_last_pay >= random.randint(40, 60):
                        make_payment = True
                        # Often only pays half the interest, causing a buildup
                        payment_amount = total_accrued if random.random() < 0.5 else (total_accrued * 0.5)

                elif profile == 'HIGH_RISK':
                    # Only pays when extremely pressured (90+ days)
                    if days_since_last_pay >= random.randint(90, 120):
                        make_payment = True
                        payment_amount = total_accrued * 0.8 # Underpays interest

                elif profile == 'STRATEGIC_DEFAULTER':
                    # Never pays anything. Exists to be flagged as NPA later.
                    pass

                # If they pay, process the waterfall
                if make_payment and payment_amount > 0:
                    with transaction.atomic():
                        actual_payment = payment_amount
                        interest_cleared = 0
                        principal_cleared = 0

                        # Calculate true accrued as if calling the model method
                        true_accrued = loan.principal_amount * (loan.interest_rate_monthly / 100 / 30) * days_since_last_pay

                        if actual_payment >= true_accrued:
                            interest_cleared = true_accrued
                            principal_cleared = actual_payment - true_accrued
                        else:
                            interest_cleared = actual_payment

                        # Apply to instance simulating DB state
                        loan.principal_amount -= principal_cleared
                        
                        payment = PaymentHistory.objects.create(
                            loan=loan,
                            payment_date=current_date,
                            amount_paid=actual_payment,
                            payment_method='CASH'
                        )

                        je = JournalEntry.objects.create(date=current_date, description=f"Payment for {loan.ticket_number}")
                        JournalLineItem.objects.create(journal_entry=je, account=cash_acct, debit=actual_payment, credit=0)
                        
                        if interest_cleared > 0:
                            JournalLineItem.objects.create(journal_entry=je, account=int_acct, debit=0, credit=interest_cleared)
                        if principal_cleared > 0:
                            JournalLineItem.objects.create(journal_entry=je, account=prin_acct, debit=0, credit=principal_cleared)
                        
                        payment.target_journal_transaction_id = str(je.id)
                        payment.save()

                        if loan.principal_amount <= 0:
                            loan.status = 'CLOSED'
                            loan.principal_amount = 0

                            # Flag vault for release
                            packet = loan.gold_packet
                            packet.is_released = True
                            packet.save()

                        loan.sim_last_payment_date = current_date
                        loan.save()

            # D. Status Engine (Overdue/NPA checking based on simulated time)
            
            # (In reality this is a daily cron, we do it inline here)
            for loan in loans_in_system:
                if loan.status in ['CLOSED', 'AUCTIONED']:
                    continue
                    
                days_since_last_pay = (current_date - loan.sim_last_payment_date).days
                if days_since_last_pay > 90:
                    loan.status = 'NPA'
                    loan.save()
                elif days_since_last_pay > 30 and loan.status == 'ACTIVE':
                    loan.status = 'OVERDUE'
                    loan.save()


            # Increment day
            current_date += timedelta(days=1)

        self.stdout.write(self.style.SUCCESS(f"\n=== SIMULATION COMPLETE ==="))
        self.stdout.write(f"Generated {len(customers)} Customer Profiles.")
        self.stdout.write(f"Generated {len(loans_in_system)} Loans.")
        self.stdout.write(f"Generated {PaymentHistory.objects.count()} Waterfall Payments.")
        self.stdout.write(f"Generated {JournalLineItem.objects.count()} Double-Entry Ledger Lines.")
        self.stdout.write("Database is now structurally identical to a 6-month-old production bank.\nWe are ready to build the ML algorithms.")
