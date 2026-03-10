import requests
import json

res = requests.post('http://localhost:8000/api/auth/token/', json={'username': 'user123', 'password': 'user123'})
token = res.json().get('access')
headers = {'Authorization': f'Bearer {token}'}

# Get loans to find one to pay
loans = requests.get('http://localhost:8000/api/customer-loans/', headers=headers).json()
if not loans:
    print("No loans found to test payment on")
    exit()
    
target_loan = loans[0]
print(f"Testing payment on Loan {target_loan['ticket_number']}")

# Test a UPI payment
payload = {
    'loan': target_loan['id'],
    'amount_paid': 100.50,
    'payment_mode': 'UPI'
}

res = requests.post('http://localhost:8000/api/payments/', json=payload, headers=headers)
print("Payment POST status:", res.status_code)
print("Response:", res.text)

# Check Ledgers
res = requests.get('http://localhost:8000/api/accounts/', headers=headers)
try:
    accounts = res.json()
    print("\n--- Ledger Balances ---")
    for acc in accounts:
        if acc['name'] in ['Main Vault Cash', 'UPI Transactions (Bank)', 'Main Bank Account', 'Interest Income', 'Loan Principal Receivable']:
            print(f"{acc['name']}: {acc['balance']}")
except json.JSONDecodeError:
    print("Failed to decode accounts JSON. Status Code:", res.status_code)
    with open('django_error.html', 'w') as f:
        f.write(res.text)
    print("Saved error to django_error.html")
