from django.db import models
from django.contrib.auth.models import User
from datetime import date
from decimal import Decimal
from dateutil.relativedelta import relativedelta

class UserProfile(models.Model):
    ROLE_CHOICES = [('ADMIN', 'Admin'), ('STAFF', 'Staff'), ('AUDITOR', 'Auditor')]
    user = models.OneToOneField(User, on_delete=models.CASCADE)
    role = models.CharField(max_length=10, choices=ROLE_CHOICES, default='STAFF')
    
    def __str__(self):
        return f"{self.user.username} - {self.role}"

class Customer(models.Model):
    name = models.CharField(max_length=100)
    mobile = models.CharField(max_length=15, unique=True)
    address = models.TextField()
    customer_segment = models.CharField(
        max_length=20, 
        choices=[
            ('NEW', 'New'), 
            ('LOYAL', 'Loyal Payer'), 
            ('SLOW', 'Slow Payer'), 
            ('DEFAULTER', 'Chronic Defaulter'), 
            ('HIGH_VALUE', 'High-Value Client')
        ], 
        default='NEW'
    )
    
    def __str__(self):
        return f"{self.name} ({self.mobile})"

class GoldRateHistory(models.Model):
    date = models.DateField(default=date.today, unique=True)
    rate_22k = models.DecimalField(max_digits=10, decimal_places=2)
    rate_24k = models.DecimalField(max_digits=10, decimal_places=2)

    def __str__(self):
        return f"22K: {self.rate_22k} | 24K: {self.rate_24k} on {self.date}"


class NewEntry(models.Model):
    ITEM_CHOICES = [
        ('GOLD', 'Gold'),
        ('SILVER', 'Silver'),
    ]

    ticket_number = models.CharField(max_length=30, unique=True)
    name = models.CharField(max_length=120)
    mobile = models.CharField(max_length=15, default='', blank=True)
    place = models.CharField(max_length=255)
    gold_type = models.CharField(max_length=10, choices=ITEM_CHOICES)
    weight = models.DecimalField(max_digits=10, decimal_places=2)
    damage = models.TextField(blank=True, null=True)
    interest_rate = models.DecimalField(max_digits=5, decimal_places=2)
    start_date = models.DateField(default=date.today)
    principal_amount = models.DecimalField(max_digits=12, decimal_places=2)
    ending_date = models.DateField(blank=True, null=True)
    overall_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    TENURE_MONTHS = 12

    def save(self, *args, **kwargs):
        # Auto-update ending_date from start_date with fixed tenure.
        if self.start_date:
            self.ending_date = self.start_date + relativedelta(months=self.TENURE_MONTHS)

        # overall_amount = principal + (principal * rate * months)
        principal = Decimal(self.principal_amount or 0)
        monthly_rate = Decimal(self.interest_rate or 0) / Decimal('100')
        interest = principal * monthly_rate * Decimal(self.TENURE_MONTHS)
        self.overall_amount = principal + interest
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.ticket_number} - {self.name}"

# ==========================================
# LEDGER ACCOUNTING (Double Entry System)
# ==========================================
class Account(models.Model):
    ACCOUNT_TYPES = [
        ('ASSET', 'Asset'),
        ('LIABILITY', 'Liability'),
        ('EQUITY', 'Equity'),
        ('REVENUE', 'Revenue'),
        ('EXPENSE', 'Expense')
    ]
    name = models.CharField(max_length=100, unique=True) # e.g., "Main Cash Drawer", "Loan Principal Receivable"
    account_type = models.CharField(max_length=20, choices=ACCOUNT_TYPES)
    balance = models.DecimalField(max_digits=15, decimal_places=2, default=0.00) # Computed dynamically ideally, but cached here
    
    def __str__(self):
        return f"{self.name} - {self.balance}"

class JournalEntry(models.Model):
    transaction_id = models.CharField(max_length=50, unique=True)
    description = models.CharField(max_length=255)
    timestamp = models.DateTimeField(auto_now_add=True)
    user = models.ForeignKey(User, on_delete=models.PROTECT) # Never delete users who made transactions
    
    def __str__(self):
        return f"{self.transaction_id} - {self.description}"

class JournalLineItem(models.Model):
    ENTRY_TYPES = [('DEBIT', 'Debit'), ('CREDIT', 'Credit')]
    journal_entry = models.ForeignKey(JournalEntry, on_delete=models.CASCADE, related_name='lines')
    account = models.ForeignKey(Account, on_delete=models.PROTECT)
    amount = models.DecimalField(max_digits=15, decimal_places=2)
    entry_type = models.CharField(max_length=10, choices=ENTRY_TYPES)
    
    def __str__(self):
        return f"{self.entry_type} {self.amount} - {self.account.name}"

# ==========================================
# PHYSICAL GOLD TRACKING (Vault)
# ==========================================
class VaultLocker(models.Model):
    branch_name = models.CharField(max_length=100)
    locker_number = models.CharField(max_length=50, unique=True)
    
    def __str__(self):
        return f"{self.branch_name} - {self.locker_number}"

# ==========================================
# LOAN MANAGEMENT
# ==========================================
class CustomerGoldLoan(models.Model):
    STATUS_CHOICES = [
        ('ACTIVE', 'Active'),
        ('CLOSED', 'Closed'),
        ('OVERDUE', 'Overdue'),
        ('FROZEN', 'Frozen'),
        ('AUCTION_ELIGIBLE', 'Auction Eligible'),
        ('NPA', 'Non-Performing Asset')
    ]
    ticket_number = models.CharField(max_length=20, unique=True)
    customer = models.ForeignKey(Customer, on_delete=models.PROTECT, related_name='loans')
    
    # Financials (Read-only after creation via API)
    rate_per_gram = models.DecimalField(max_digits=10, decimal_places=2)
    principal_amount = models.DecimalField(max_digits=12, decimal_places=2) 
    
    interest_rate_monthly = models.DecimalField(max_digits=5, decimal_places=2, default=2.00)
    accrued_interest = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    penal_interest = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    
    # Timeline
    starting_date = models.DateField(default=date.today)
    ending_date = models.DateField(null=True, blank=True)
    notice_sent_date = models.DateField(null=True, blank=True)
    
    # States
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='ACTIVE')
    is_frozen = models.BooleanField(default=False) # For legal/court freezes
    risk_score = models.IntegerField(default=0)
    is_deleted = models.BooleanField(default=False)

    def calculate_daily_interest(self, custom_end_date=None):
        if self.is_frozen:
            return Decimal('0.00')
            
        end = custom_end_date or date.today()
        days_active = (end - self.starting_date).days
        days_active = max(1, days_active)
        
        # Interest = Principal × 2% × (Number of Days / 30)
        interest = Decimal(self.principal_amount) * (Decimal(self.interest_rate_monthly) / Decimal('100.0')) * (Decimal(days_active) / Decimal('30.0'))
        return round(interest, 2)

    @property
    def total_payable(self):
        calculated_current_interest = self.calculate_daily_interest()
        # Accrued interest might store historic runs, but dynamically we compute everything from start 
        # unless we do end-of-day commits. For simplicity, total payable is principal + dynamic calc + penalties.
        return self.principal_amount + calculated_current_interest + self.penal_interest

    def __str__(self):
        return f"Ticket {self.ticket_number} - {self.customer.name}"

class GoldPacket(models.Model):
    loan = models.OneToOneField(CustomerGoldLoan, on_delete=models.CASCADE, related_name='gold_packet')
    barcode = models.CharField(max_length=100, unique=True)
    vault_locker = models.ForeignKey(VaultLocker, on_delete=models.PROTECT)
    appraiser_signature = models.ForeignKey(User, on_delete=models.PROTECT, related_name='appraised_packets')
    custodian_signature = models.ForeignKey(User, on_delete=models.PROTECT, related_name='vaulted_packets')
    sealed_date = models.DateTimeField(auto_now_add=True)
    is_released = models.BooleanField(default=False)
    
    def __str__(self):
        return f"Packet {self.barcode} in Locker {self.vault_locker.locker_number}"

class GoldItem(models.Model):
    loan = models.ForeignKey(CustomerGoldLoan, on_delete=models.CASCADE, related_name='items')
    gold_type = models.CharField(max_length=50) # Chain, Ring, etc.
    weight_gm = models.DecimalField(max_digits=8, decimal_places=2)
    purity = models.CharField(max_length=10, choices=[('22K', '22K'), ('24K', '24K')], default='22K')
    photo = models.ImageField(upload_to='gold_items/', blank=True, null=True)

    def __str__(self):
        return f"{self.gold_type} ({self.weight_gm}g) - {self.loan.ticket_number}"

# ==========================================
# SOCIETY MODULE (Inter-Branch / B2B)
# ==========================================
class SocietyMaster(models.Model):
    society_name = models.CharField(max_length=100)
    society_code = models.CharField(max_length=50, unique=True)
    interest_rate = models.DecimalField(max_digits=5, decimal_places=2)
    contact_details = models.CharField(max_length=255, blank=True, null=True)

    def __str__(self):
        return f"{self.society_name} ({self.society_code})"

class SocietyGoldLoan(models.Model):
    STATUS_CHOICES = [('ACTIVE', 'Active'), ('CLOSED', 'Closed')]
    society = models.ForeignKey(SocietyMaster, on_delete=models.CASCADE)
    customer_loan = models.ForeignKey(CustomerGoldLoan, on_delete=models.SET_NULL, null=True, blank=True)
    shop_ticket_number = models.CharField(max_length=20)
    society_loan_number = models.CharField(max_length=50, unique=True)
    gold_weight_gm = models.DecimalField(max_digits=8, decimal_places=2)
    loan_amount = models.DecimalField(max_digits=12, decimal_places=2)
    pledge_date = models.DateField(default=date.today)
    due_date = models.DateField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='ACTIVE')
    
    def __str__(self):
        return f"{self.society_loan_number} - {self.society.society_code}"

# ==========================================
# PAYMENT HISTORY (Linked to Ledgers)
# ==========================================
class PaymentHistory(models.Model):
    loan = models.ForeignKey(CustomerGoldLoan, on_delete=models.PROTECT, related_name='payments')
    amount_paid = models.DecimalField(max_digits=12, decimal_places=2)
    is_interest = models.BooleanField(default=False)
    is_principal = models.BooleanField(default=False)
    payment_date = models.DateField(default=date.today)
    payment_mode = models.CharField(max_length=20, choices=[('CASH', 'Cash'), ('UPI', 'UPI'), ('BANK', 'Bank Transfer')], default='CASH')
    target_journal_entry = models.OneToOneField(JournalEntry, on_delete=models.PROTECT, null=True, blank=True)
    
    def __str__(self):
        return f"{self.amount_paid} for {self.loan.ticket_number}"

# ==========================================
# CASH MANAGEMENT (Till Tracking)
# ==========================================
class CashDrawer(models.Model):
    user = models.ForeignKey(User, on_delete=models.PROTECT)
    date = models.DateField(default=date.today)
    opening_balance = models.DecimalField(max_digits=15, decimal_places=2)
    closing_balance = models.DecimalField(max_digits=15, decimal_places=2, null=True, blank=True)
    is_closed = models.BooleanField(default=False)
    
    class Meta:
        unique_together = ('user', 'date')
        
    def __str__(self):
        return f"Drawer {self.user.username} on {self.date}"

# ==========================================
# SYSTEM & AUDIT
# ==========================================
class CustomerSession(models.Model):
    customer = models.ForeignKey(Customer, on_delete=models.CASCADE)
    session_token = models.CharField(max_length=100, unique=True)
    login_time = models.DateTimeField(auto_now_add=True)
    logout_time = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f"Session for {self.customer.name}"

class AuditLog(models.Model):
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    action = models.CharField(max_length=50) # e.g., 'UPDATE_LOAN', 'DELETE_CUSTOMER'
    model_name = models.CharField(max_length=50)
    object_id = models.CharField(max_length=50)
    changes = models.TextField() # JSON string of prior and new states
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    timestamp = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.action} on {self.model_name} by {self.user} at {self.timestamp}"
