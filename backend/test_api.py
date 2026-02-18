import requests
import json

BASE_URL = "http://localhost:8000"

def test_create_member():
    payload = {
        "name": "John Doe",
        "shares": 10,
        "paid_amount": 1000.00,
        "borrowed_amount": 200.00
    }
    response = requests.post(f"{BASE_URL}/members/", json=payload)
    print(f"Status Code: {response.status_code}")
    if response.status_code == 200:
        data = response.json()
        print(f"Response: {json.dumps(data, indent=2)}")
        # Verify logic
        # Interest = 200 * 0.10 = 20.00
        # Total Due = 200 + 20 + 0 + 0 = 220.00
        # Min Due = (200 * 0.20) + 20 = 40 + 20 = 60.00
        # Risk Score = 200 / 1000 = 0.2
        assert float(data['loan_interest']) == 20.00
        assert float(data['total_due']) == 220.00
        assert float(data['minimum_due']) == 60.00
        assert data['risk_score'] == 0.2
        print("Verification Successful!")
    else:
        print(f"Error: {response.text}")

if __name__ == "__main__":
    try:
        test_create_member()
    except Exception as e:
        print(f"Test failed: {e}")
