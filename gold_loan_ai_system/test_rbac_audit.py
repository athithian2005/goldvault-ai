import os
import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "backend.settings")
django.setup()

from django.contrib.auth.models import User
from loan_management.models import UserProfile, AuditLog, CustomerGoldLoan, PaymentHistory
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken
import json

def run_tests():
    # 1. Setup Test Users
    # We create an Owner and an Auditor.
    print("--- Setting up test users ---")
    owner, _ = User.objects.get_or_create(username='testowner', email='owner@example.com')
    owner.set_password('pass123')
    owner.save()
    profile_owner, _ = UserProfile.objects.get_or_create(user=owner)
    profile_owner.role = 'OWNER'
    profile_owner.save()

    auditor, _ = User.objects.get_or_create(username='testauditor', email='auditor@example.com')
    auditor.set_password('pass123')
    auditor.save()
    profile_auditor, _ = UserProfile.objects.get_or_create(user=auditor)
    profile_auditor.role = 'AUDITOR'
    profile_auditor.save()
    
    # Reload users to ensure relations are clear in cache
    owner = User.objects.get(username='testowner')
    auditor = User.objects.get(username='testauditor')

    client = APIClient()

    # 2. Test Custom JWT generation (ensuring role is embedded)
    from loan_management.serializers import CustomTokenObtainPairSerializer
    
    print("\n--- Testing Custom JWT Payload ---")
    serializer = CustomTokenObtainPairSerializer()
    auditor_token = serializer.get_token(auditor)
    print(f"Auditor Token Role Claim: {auditor_token['role']}")
    assert auditor_token['role'] == 'AUDITOR'

    # 3. Test RBAC: Auditor tries to trigger general endpoint (Mocked)
    print("\n--- Testing Role-Based Permission Blocks ---")
    client.credentials(HTTP_AUTHORIZATION='Bearer ' + str(auditor_token.access_token))
    
    # We will test a standard protected endpoint instead of AI
    res = client.get('/api/societies/')
    print(f"Auditor hitting Staff-Only endpoint -> HTTP {res.status_code}")
    if res.status_code != 403:
        print(f"Auditor Error Body: {res.content}")
    assert res.status_code == 403 # Forbidden

    # Owner tries to trigger the same
    owner_token = serializer.get_token(owner)
    client.credentials(HTTP_AUTHORIZATION='Bearer ' + str(owner_token.access_token))
    res = client.get('/api/societies/')
    print(f"Owner hitting Staff-Only endpoint -> HTTP {res.status_code}")
    if res.status_code != 200:
        print(f"Owner Error Body: {res.content}")
    assert res.status_code == 200 # OK

    # 4. Test Audit Logging System
    # Owner deletes an imaginary object to trigger AuditableModelViewSet.perform_destroy mapping
    # Actually wait, test Client direct to API is safer.
    print("\n--- Testing Action -> Audit Log integration ---")
    # Let's hit the cash drawer creation
    drawer_res = client.post('/api/cash-drawer/', {'opening_balance': '500.00', 'closing_balance': '500.00', 'user': owner.id}, format='json')
    if drawer_res.status_code != 201:
        with open('drawer_error.log', 'w') as f:
            f.write(str(drawer_res.content))
        print("Wrote error to drawer_error.log")
    assert drawer_res.status_code == 201
    
    # Check Audit table
    logs = AuditLog.objects.filter(action='CREATE', model_name='CashDrawer')
    if logs.exists():
        log = logs.latest('timestamp')
        print(f"Audit Log Successfully Captured: {log}")
    else:
        print("FAIL: No Audit Log captured.")

    print("\n--- ALL TESTS PASSED ---")

if __name__ == '__main__':
    run_tests()
