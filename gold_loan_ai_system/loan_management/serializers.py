from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from .models import (
    UserProfile, Customer, CustomerGoldLoan, GoldItem,
    SocietyMaster, SocietyGoldLoan, PaymentHistory, CustomerSession,
    Account, JournalEntry, JournalLineItem, VaultLocker, GoldPacket, CashDrawer, NewEntry
)

class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)

        # Add custom claims
        token['name'] = user.get_full_name() or user.username
        try:
            token['role'] = user.userprofile.role
        except AttributeError:
            # Fallback if profile doesn't exist
            token['role'] = 'ADMIN' if user.is_superuser else ('STAFF' if user.is_staff else 'AUDITOR')

        return token

class UserProfileSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)
    first_name = serializers.CharField(source='user.first_name', read_only=True)
    last_name = serializers.CharField(source='user.last_name', read_only=True)
    email = serializers.EmailField(source='user.email', read_only=True)

    class Meta:
        model = UserProfile
        fields = ['id', 'user', 'username', 'first_name', 'last_name', 'email', 'role']

class CustomerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Customer
        fields = '__all__'

# ================= Accounting & Ledger =================
class AccountSerializer(serializers.ModelSerializer):
    class Meta:
        model = Account
        fields = '__all__'

class JournalLineItemSerializer(serializers.ModelSerializer):
    account_name = serializers.CharField(source='account.name', read_only=True)
    class Meta:
        model = JournalLineItem
        fields = '__all__'

class JournalEntrySerializer(serializers.ModelSerializer):
    lines = JournalLineItemSerializer(many=True, read_only=True)
    username = serializers.CharField(source='user.username', read_only=True)
    class Meta:
        model = JournalEntry
        fields = '__all__'

# ================= Vault Tracking =================
class VaultLockerSerializer(serializers.ModelSerializer):
    class Meta:
        model = VaultLocker
        fields = '__all__'

class GoldPacketSerializer(serializers.ModelSerializer):
    locker_number = serializers.CharField(source='vault_locker.locker_number', read_only=True)
    appraiser_name = serializers.CharField(source='appraiser_signature.username', read_only=True)
    class Meta:
        model = GoldPacket
        fields = '__all__'

class GoldItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = GoldItem
        fields = '__all__'

# ================= Cash Management =================
class CashDrawerSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)
    class Meta:
        model = CashDrawer
        fields = '__all__'

# ================= Financial Core =================
class PaymentHistorySerializer(serializers.ModelSerializer):
    target_journal_transaction_id = serializers.CharField(source='target_journal_entry.transaction_id', read_only=True)
    class Meta:
        model = PaymentHistory
        fields = '__all__'
        read_only_fields = ['target_journal_entry']

class CustomerGoldLoanSerializer(serializers.ModelSerializer):
    items = GoldItemSerializer(many=True, read_only=True)
    payments = PaymentHistorySerializer(many=True, read_only=True)
    gold_packet = GoldPacketSerializer(read_only=True)
    total_payable = serializers.ReadOnlyField()
    customer_name = serializers.CharField(source='customer.name', read_only=True)
    customer_mobile = serializers.CharField(source='customer.mobile', read_only=True)

    class Meta:
        model = CustomerGoldLoan
        fields = '__all__'
        read_only_fields = ['accrued_interest', 'penal_interest', 'status', 'is_frozen', 'risk_score', 'notice_sent_date']

class SocietyMasterSerializer(serializers.ModelSerializer):
    class Meta:
        model = SocietyMaster
        fields = '__all__'

class SocietyGoldLoanSerializer(serializers.ModelSerializer):
    class Meta:
        model = SocietyGoldLoan
        fields = '__all__'

class CustomerSessionSerializer(serializers.ModelSerializer):
    class Meta:
        model = CustomerSession
        fields = '__all__'


class NewEntrySerializer(serializers.ModelSerializer):
    class Meta:
        model = NewEntry
        fields = '__all__'
        read_only_fields = ['ending_date', 'overall_amount', 'created_at', 'updated_at']
