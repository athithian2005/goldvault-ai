import os
import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "backend.settings")
django.setup()

from django.contrib.auth.models import User
from rest_framework.test import APIClient
from loan_management.serializers import CustomTokenObtainPairSerializer

def run_tests():
    owner = User.objects.get(username='testowner')
    client = APIClient()
    
    serializer = CustomTokenObtainPairSerializer()
    owner_token = serializer.get_token(owner)
    client.credentials(HTTP_AUTHORIZATION='Bearer ' + str(owner_token.access_token))
    
    res = client.get('/api/dashboard/summary/')
    print(f"Status Code: {res.status_code}")
    if res.status_code == 200:
        print("Response JSON:")
        import json
        print(json.dumps(res.json(), indent=2))
    else:
        print("Error Payload:")
        print(res.content)

if __name__ == '__main__':
    run_tests()
