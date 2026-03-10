from loan_management.models import Customer, CustomerGoldLoan, GoldItem

def seed_test_data():
    customer, _ = Customer.objects.get_or_create(
        name="Test Customer",
        mobile="9876543210",
        address="123 Test Street"
    )

    loan, _ = CustomerGoldLoan.objects.get_or_create(
        ticket_number="TKT-1024",
        customer=customer,
        rate_per_gram=5000.00,
        principal_amount=50000.00,
        interest_rate_monthly=2.00,
        status='ACTIVE'
    )

    GoldItem.objects.get_or_create(
        loan=loan,
        gold_type="Chain",
        weight_gm=10.0,
        purity="22K"
    )

    CustomerGoldLoan.objects.get_or_create(
        ticket_number="TKT-1025",
        customer=customer,
        rate_per_gram=4500.00,
        principal_amount=15000.00,
        status='OVERDUE'
    )

    print(f"Customer Created: {customer.id}")
    print(f"Active Loan: {loan.id}")


if __name__ == "__main__":
    seed_test_data()

