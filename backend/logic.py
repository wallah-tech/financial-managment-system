from decimal import Decimal

def calculate_loan_interest(borrowed_amount: Decimal, interest_rate: Decimal) -> Decimal:
    """Calculates interest due on borrowed money."""
    return (borrowed_amount * interest_rate).quantize(Decimal('0.01'))

def calculate_total_due(borrowed_amount: Decimal, loan_interest: Decimal, subs_due: Decimal, grocery_due: Decimal) -> Decimal:
    """Calculates the total outstanding liability."""
    return (borrowed_amount + loan_interest + subs_due + grocery_due).quantize(Decimal('0.01'))

SMALL_LOAN_THRESHOLD = Decimal('500.00')

def calculate_minimum_due(borrowed_amount: Decimal, loan_interest: Decimal, percentage: Decimal = None) -> Decimal:
    """
    Minimum payment rule:
      - Borrowed < $500  → full principal + interest due next month
      - Borrowed >= $500 → principal / 3 + interest due next month (member may pay more)
    """
    if borrowed_amount < SMALL_LOAN_THRESHOLD:
        principal_part = borrowed_amount          # pay full principal
    else:
        principal_part = (borrowed_amount / Decimal('3')).quantize(Decimal('0.01'))
    return (principal_part + loan_interest).quantize(Decimal('0.01'))


def calculate_risk_ratio(borrowed_amount: Decimal, paid_amount: Decimal) -> float:
    """Calculates the risk ratio: Borrowed Amount / Paid Amount."""
    if paid_amount == 0:
        return float('inf') if borrowed_amount > 0 else 0.0
    return float(borrowed_amount / paid_amount)

def get_risk_level(risk_ratio: float) -> str:
    """Determines risk level based on the risk ratio."""
    if risk_ratio <= 0.5:
        return "Low"
    elif risk_ratio <= 1.0:
        return "Medium"
    elif risk_ratio <= 1.5:
        return "High"
    else:
        return "Critical"
