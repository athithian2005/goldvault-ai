import requests
import json

print("Attempting login...")
res = requests.post('http://localhost:8000/api/auth/token/', json={'username': 'user123', 'password': 'user123'})
print(res.status_code, res.text)

if res.status_code == 200:
    token = res.json()['access']
    headers = {'Authorization': f'Bearer {token}', 'Content-Type': 'application/json'}
    data = {
        "ticket_number": "TKT-TEST-888",
        "name": "John Doe",
        "mobile": "9876543210",
        "place": "New York",
        "gold_type": "GOLD",
        "weight": 10.5,
        "damage": "",
        "interest_rate": 2.0,
        "start_date": "2026-03-08",
        "principal_amount": 10000
    }
    
    print("\nAttempting to create entry...")
    res2 = requests.post('http://localhost:8000/api/new-entries/', json=data, headers=headers)
    print(res2.status_code, res2.text)
