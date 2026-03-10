import requests

res = requests.post('http://localhost:8000/api/auth/token/', json={'username': 'user123', 'password': 'user123'})
token = res.json().get('access')

headers = {'Authorization': f'Bearer {token}'}
res = requests.get('http://localhost:8000/api/vault/', headers=headers)
print("GET /vault/:", res.status_code)
packets = res.json()
print("Packets:", packets)

if packets:
    packet_id = packets[0]['id']
    print(f"\nAttempting to release packet {packet_id}...")
    res2 = requests.post(f'http://localhost:8000/api/vault/{packet_id}/release_to_customer/', headers=headers)
    print("POST release:", res2.status_code)
    print("Response:", res2.text)
