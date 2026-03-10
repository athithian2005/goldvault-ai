from .models import Customer, CustomerGoldLoan, PaymentHistory, GoldRateHistory
from dateutil.relativedelta import relativedelta
from datetime import date
import logging

logger = logging.getLogger(__name__)

def calculate_customer_features(customer):
    loans = customer.loans.filter(is_deleted=False)
    if not loans.exists():
        return None
    
    total_loans = loans.count()
    total_principal = sum(loan.principal_amount for loan in loans)
    closed_loans = loans.filter(status='CLOSED').count()
    overdue_loans = loans.filter(status='OVERDUE').count()
    
    return {
        'total_loans': total_loans,
        'total_principal': float(total_principal),
        'closed_ratio': closed_loans / total_loans if total_loans > 0 else 0,
        'overdue_ratio': overdue_loans / total_loans if total_loans > 0 else 0
    }

def update_customer_segments():
    customers = Customer.objects.all()
    for customer in customers:
        features = calculate_customer_features(customer)
        if not features:
            continue

        if features['total_principal'] >= 500000:
            segment = 'HIGH_VALUE'
        elif features['overdue_ratio'] >= 0.5:
            segment = 'DEFAULTER'
        elif features['closed_ratio'] >= 0.75:
            segment = 'LOYAL'
        elif features['overdue_ratio'] > 0:
            segment = 'SLOW'
        else:
            segment = 'NEW'

        customer.customer_segment = segment
        customer.save(update_fields=['customer_segment'])

def calculate_loan_risk_features(loan):
    today = date.today()
    duration_months = 0
    if loan.starting_date:
        diff = relativedelta(today, loan.starting_date)
        duration_months = diff.years * 12 + diff.months
        
    return {
        'principal': float(loan.principal_amount),
        'rate': float(loan.interest_rate_monthly),
        'duration_months': duration_months
    }

def train_risk_model():
    # Placeholder for future ML training hook.
    return None

def update_loan_risk_scores():
    _ = train_risk_model()
    active_loans = CustomerGoldLoan.objects.filter(status='ACTIVE', is_deleted=False)
    
    for loan in active_loans:
        features = calculate_loan_risk_features(loan)
        # Deterministic heuristic risk score for production stability.
        # Duration contributes most, then rate, then ticket size bands.
        principal_band = 10 if features['principal'] >= 200000 else 5 if features['principal'] >= 100000 else 0
        base = features['duration_months'] * 4 + int(features['rate'] * 2) + principal_band
        risk_score = max(0, min(100, int(base)))
            
        loan.risk_score = risk_score
        loan.save(update_fields=['risk_score'])

def calculate_business_health():
    active_loans = CustomerGoldLoan.objects.filter(status='ACTIVE', is_deleted=False)
    total_active = active_loans.count()
    overdue_loans = CustomerGoldLoan.objects.filter(status='OVERDUE', is_deleted=False).count()
    
    overdue_percent = (overdue_loans / total_active * 100) if total_active > 0 else 0
    
    # Example logic for health index
    score = 100
    score -= overdue_percent * 2 
    
    return max(0, min(100, int(score)))

def check_gold_value_risk():
    try:
        latest_rate = GoldRateHistory.objects.latest('date')
    except GoldRateHistory.DoesNotExist:
        return []
        
    risky_loans = []
    active_loans = CustomerGoldLoan.objects.filter(status='ACTIVE', is_deleted=False)
    
    for loan in active_loans:
        total_value = 0
        for item in loan.items.all():
            if item.purity == '22K':
                total_value += float(item.weight_gm) * float(latest_rate.rate_22k)
            else:
                total_value += float(item.weight_gm) * float(latest_rate.rate_24k)
                
        total_payable = float(loan.total_payable)
        
        # Risk if total payable > 90% of gold value
        if total_payable > (total_value * 0.9):
            risky_loans.append({
                'ticket_number': loan.ticket_number,
                'customer': loan.customer.name,
                'total_payable': total_payable,
                'gold_value': total_value,
                'risk_ratio': round(total_payable / total_value * 100, 2) if total_value > 0 else 0
            })
            
    return risky_loans

def forecast_profit():
    # Enhanced forecast logic with confidence and multi-horizon projections.
    active_loans = CustomerGoldLoan.objects.filter(status='ACTIVE', is_deleted=False)
    
    total_principal_active = sum(loan.principal_amount for loan in active_loans)
    customer_interest_revenue = sum(
        loan.principal_amount * (loan.interest_rate_monthly / 100)
        for loan in active_loans
    )
    
    # Mocking society interest liability for demo (e.g. 5% of principal annually)
    society_interest_liability = float(total_principal_active) * 0.05 / 12
    net_expected_profit = float(customer_interest_revenue) - society_interest_liability
    status = "ON TRACK" if net_expected_profit > 0 else "AT RISK"

    active_count = active_loans.count()
    confidence_score = 60
    if active_count >= 50:
        confidence_score = 90
    elif active_count >= 20:
        confidence_score = 80
    elif active_count >= 10:
        confidence_score = 70

    monthly_projection = round(net_expected_profit, 2)
    projection_3m = round(monthly_projection * 3, 2)
    projection_6m = round(monthly_projection * 6, 2)
    projection_12m = round(monthly_projection * 12, 2)

    recommendation = "Increase recovery follow-up on high-risk accounts."
    if net_expected_profit > 0 and confidence_score >= 80:
        recommendation = "Maintain current pricing and collection strategy."
    elif net_expected_profit <= 0:
        recommendation = "Reduce cost of funds or revise lending rates."

    return {
        'total_active_principal': float(total_principal_active),
        'customer_interest_revenue': float(customer_interest_revenue),
        'society_interest_liability': float(society_interest_liability),
        'net_expected_profit': float(net_expected_profit),
        'status': status,
        'confidence_score': confidence_score,
        'projection_3m': projection_3m,
        'projection_6m': projection_6m,
        'projection_12m': projection_12m,
        'recommendation': recommendation,
    }
