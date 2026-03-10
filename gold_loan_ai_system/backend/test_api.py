from django.contrib.auth.models import User
from django.test import TestCase
from rest_framework.test import APIClient

from loan_management.models import Customer, CustomerGoldLoan, UserProfile


class CustomerApiFlowTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.customer = Customer.objects.create(
            name="Test Customer",
            mobile="9876543210",
            address="123 Test Street",
        )
        CustomerGoldLoan.objects.create(
            ticket_number="TKT-1024",
            customer=self.customer,
            rate_per_gram=5000.00,
            principal_amount=50000.00,
            interest_rate_monthly=2.00,
            status="ACTIVE",
        )

    def test_customer_login_and_dashboard(self):
        login_data = {"mobile": "9876543210", "ticket_number": "TKT-1024"}
        login_res = self.client.post("/api/customers/login/", login_data, format="json")
        self.assertEqual(login_res.status_code, 200)

        token = login_res.data["session_token"]
        dashboard_res = self.client.get(
            "/api/customer-loans/customer_dashboard/",
            HTTP_X_SESSION_TOKEN=token,
        )
        self.assertEqual(dashboard_res.status_code, 200)
        self.assertIn("active_loans", dashboard_res.data)

    def test_ai_endpoints_require_admin(self):
        unauthorized = self.client.get("/api/ai/profit-forecast/")
        self.assertEqual(unauthorized.status_code, 401)

        user = User.objects.create_user(username="admin", password="pass123")
        UserProfile.objects.create(user=user, role="ADMIN")
        self.client.force_authenticate(user=user)

        authorized = self.client.get("/api/ai/profit-forecast/")
        self.assertEqual(authorized.status_code, 200)

    def test_ai_forecast_contains_enhanced_fields(self):
        user = User.objects.create_user(username="admin2", password="pass123")
        UserProfile.objects.create(user=user, role="ADMIN")
        self.client.force_authenticate(user=user)

        res = self.client.get("/api/ai/profit-forecast/")
        self.assertEqual(res.status_code, 200)
        self.assertTrue(res.data.get("success"))
        payload = res.data.get("data") or {}
        self.assertIn("confidence_score", payload)
        self.assertIn("projection_3m", payload)
        self.assertIn("projection_6m", payload)
        self.assertIn("projection_12m", payload)
        self.assertIn("recommendation", payload)

    def test_payment_post_does_not_crash_decimal_math(self):
        user = User.objects.create_user(username="staff1", password="pass123")
        UserProfile.objects.create(user=user, role="STAFF")
        self.client.force_authenticate(user=user)

        loan = CustomerGoldLoan.objects.get(ticket_number="TKT-1024")
        res = self.client.post(
            "/api/payments/",
            {"loan": loan.id, "amount_paid": "100"},
            format="json",
        )
        self.assertEqual(res.status_code, 201)
