"""
Seed script: python manage.py shell < seed.py
Creates tenants, admin users, and sample members/data for development.
"""
import os
import django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from datetime import date, timedelta
from decimal import Decimal
from core.models import Tenant, User
from members.models import Member
from finance.models import Share, Subscription, GroceryContribution
from loans.models import Loan, LoanRepayment

print("Seeding database...")

# -- Tenants --
t1, _ = Tenant.objects.get_or_create(code='WOV')
t1.name = 'Woman of Valour'
t1.status = 'active'
t1.interest_rate = Decimal('10.00')
t1.subscription_fee = Decimal('100.00')
t1.loan_threshold = Decimal('500.00')
t1.loan_penalty_rate = Decimal('5.00')
t1.min_due_fraction = Decimal('33.33')
t1.minimum_due_policy = 'Under $500: Full Loan + Interest + Subscription. Over $500: 1/3 Loan + Interest + Subscription. 5% penalty on unpaid minimum due.'
t1.grocery_rules = 'Monthly contribution based on shares'
t1.save()

t2, _ = Tenant.objects.get_or_create(code='TEX')
t2.name = 'Team Excellence'
t2.status = 'active'
t2.interest_rate = Decimal('15.00')
t2.max_shares = 10
t2.subscription_fee = Decimal('50.00')
t2.loan_threshold = Decimal('500.00')
t2.loan_penalty_rate = Decimal('5.00')
t2.min_due_fraction = Decimal('33.33')
t2.minimum_due_policy = 'Under $500: Full Loan + Interest + Subscription. Over $500: 1/3 Loan + Interest + Subscription. 5% penalty on unpaid minimum due.'
t2.grocery_rules = 'Quarterly contribution based on shares'
t2.save()

# -- Users --
if not User.objects.filter(email='superadmin@tendyfin.com').exists():
    User.objects.create_superuser(
        email='superadmin@tendyfin.com',
        password='Admin@1234',
        full_name='Super Admin',
    )
    print("Created superadmin@tendyfin.com / Admin@1234")

if not User.objects.filter(email='admin@wov.com').exists():
    User.objects.create_user(
        email='admin@wov.com',
        password='Admin@1234',
        full_name='WOV Admin',
        role='tenant_admin',
        tenant=t1,
    )
    print("Created admin@wov.com / Admin@1234")

if not User.objects.filter(email='finance@wov.com').exists():
    User.objects.create_user(
        email='finance@wov.com',
        password='Admin@1234',
        full_name='WOV Finance Officer',
        role='finance_officer',
        tenant=t1,
    )
    print("Created finance@wov.com / Admin@1234")

# -- Members --
member_data = [
    ('WOV001', 'Alice Wanjiku', '12345678', '+254711111111'),
    ('WOV002', 'Grace Muthoni', '23456789', '+254722222222'),
    ('WOV003', 'Faith Njeri', '34567890', '+254733333333'),
    ('WOV004', 'Esther Kamau', '45678901', '+254744444444'),
    ('WOV005', 'Ruth Wairimu', '56789012', '+254755555555'),
]

members = []
for num, name, nid, phone in member_data:
    m, _ = Member.objects.get_or_create(
        tenant=t1, member_number=num,
        defaults={
            'full_name': name,
            'national_id': nid,
            'phone': phone,
            'address': 'Nairobi',
            'join_date': date(2024, 1, 1),
            'status': 'active',
        }
    )
    members.append(m)

# -- Shares --
for i, m in enumerate(members):
    if not Share.objects.filter(tenant=t1, member=m).exists():
        Share.objects.create(
            tenant=t1, member=m,
            number_of_shares=i + 2,
            amount_paid=Decimal(str((i + 2) * 5000)),
            balance_cf=Decimal('0'),
            interest_on_balance=Decimal('0'),
            transaction_date=date(2024, 1, 15),
        )

# -- Subscriptions --
for i, m in enumerate(members):
    shares_count = i + 2
    sub_due = Decimal(str(shares_count * 100)) # 100 is tenant subscription fee
    for month in range(1, 4):
        period = f"2024-{month:02d}"
        if not Subscription.objects.filter(tenant=t1, member=m, billing_period=period).exists():
            Subscription.objects.create(
                tenant=t1, member=m,
                amount_due=sub_due,
                amount_paid=sub_due,
                billing_period=period,
            )

# -- Loans --
loan = None
if not Loan.objects.filter(tenant=t1, member=members[0]).exists():
    admin_user = User.objects.filter(tenant=t1, role='tenant_admin').first()
    loan = Loan.objects.create(
        tenant=t1,
        member=members[0],
        principal_amount=Decimal('50000.00'),
        interest_rate=Decimal('10.00'),
        issue_date=date(2024, 2, 1),
        due_date=date(2024, 8, 1),
        status='active',
        approved_by=admin_user,
    )
    # Repayment
    LoanRepayment.objects.create(
        tenant=t1,
        loan=loan,
        member=members[0],
        amount_paid=Decimal('10000.00'),
        payment_date=date(2024, 3, 1),
        payment_method='mobile_money',
    )
    print(f"Created loan for {members[0].full_name}")

print("\nSeed complete!")
print("\nLogin credentials:")
print("  superadmin@tendyfin.com  / Admin@1234  (Super Admin)")
print("  admin@wov.com            / Admin@1234  (Tenant Admin - Woman of Valour)")
print("  finance@wov.com          / Admin@1234  (Finance Officer)")
