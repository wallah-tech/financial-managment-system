export type UserRole = 'super_admin' | 'tenant_admin' | 'finance_officer' | 'auditor' | 'member_viewer';

export type TenantStatus = 'active' | 'inactive' | 'suspended';
export type MemberStatus = 'active' | 'inactive' | 'suspended';
export type LoanStatus = 'pending' | 'approved' | 'active' | 'completed' | 'defaulted';
export type RecordType = 'share' | 'subscription' | 'grocery' | 'loan' | 'repayment';

export interface Tenant {
  id: string;
  name: string;
  code: string;
  status: TenantStatus;
  interest_rate: number;
  max_shares: number | null;
  subscription_fee: number;
  loan_threshold: number;
  loan_penalty_rate: number;
  min_due_fraction: number;
  minimum_due_policy: string;
  grocery_rules: string;
  created_at: string;
  updated_at: string;
}

export interface User {
  id: string;
  tenant_id: string;
  full_name: string;
  email: string;
  phone: string;
  role: UserRole;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface Member {
  id: string;
  tenant_id: string;
  member_number: string;
  full_name: string;
  national_id: string;
  phone: string;
  address: string;
  join_date: string;
  status: MemberStatus;
  created_at: string;
  updated_at: string;
}

export interface Share {
  id: string;
  tenant_id: string;
  member_id: string;
  number_of_shares: number;
  amount_paid: number;
  balance_cf: number;
  interest_on_balance: number;
  transaction_date: string;
  created_at: string;
}

export interface Subscription {
  id: string;
  tenant_id: string;
  member_id: string;
  amount_due: number;
  amount_paid: number;
  balance: number;
  billing_period: string;
  status: string;
  created_at: string;
}

export interface GroceryContribution {
  id: string;
  tenant_id: string;
  member_id: string;
  grocery_shares: number;
  grocery_due: number;
  amount_paid: number;
  balance: number;
  billing_period: string;
  created_at: string;
}

export interface Loan {
  id: string;
  tenant_id: string;
  member_id: string;
  principal_amount: number;
  interest_rate: number;
  interest_amount: number;
  total_repayable: number;
  outstanding_balance: number;
  issue_date: string;
  due_date: string;
  status: LoanStatus;
  approved_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface LoanRepayment {
  id: string;
  tenant_id: string;
  loan_id: string;
  member_id: string;
  amount_paid: number;
  payment_date: string;
  payment_method: string;
  recorded_by: string;
  created_at: string;
}

export interface MemberLedger {
  id: string;
  tenant_id: string;
  member_id: string;
  record_type: RecordType;
  reference_id: string;
  debit: number;
  credit: number;
  balance: number;
  narration: string;
  transaction_date: string;
  created_at: string;
}

export interface AuditLog {
  id: string;
  tenant_id: string;
  actor_user_id: string;
  action_type: string;
  entity_name: string;
  entity_id: string;
  old_values: string;
  new_values: string;
  action_time: string;
  ip_address: string;
}

export interface DashboardMetrics {
  total_members: number;
  total_capital: number;
  total_shares: number;
  total_subscriptions: number;
  total_grocery: number;
  total_loans_issued: number;
  total_outstanding_loans: number;
  total_expected_repayments: number;
  interest_income: number;
  liquidity: number;
}

export interface MemberFinancialSummary {
  id?: string;
  member_id: string;
  member_name: string;
  member_number?: string;
  total_shares: number;
  total_paid: number;
  total_borrowed: number;
  accumulated_borrowing: number;
  outstanding_balance: number;
  total_interest: number;
  subscription_due: number;
  grocery_due: number;
  total_due: number;
  minimum_due: number;
  penalty_due?: number;
  expected_subscription_due?: number;
  required_principal_due?: number;
  required_interest_due?: number;
  risk_ratio: number;
  risk_level: 'LOW' | 'MEDIUM' | 'HIGH';
}

export interface LoanRegisterEntry {
  loan_id: string;
  member_id: string;
  member_name: string;
  member_number: string;
  principal_amount: number;
  interest_rate: number;
  interest_amount: number;
  total_repayable: number;
  total_repaid: number;
  outstanding_balance: number;
  issue_date: string;
  due_date: string;
  status: LoanStatus;
  approved_by: string;
}

export interface ShareOwnershipEntry {
  member_id: string;
  member_name: string;
  member_number: string;
  total_shares: number;
  total_amount_paid: number;
  total_balance_cf: number;
  total_interest_on_balance: number;
  transaction_count: number;
}

export interface OutstandingDuesEntry {
  member_id: string;
  member_name: string;
  member_number: string;
  subscription_balance: number;
  grocery_balance: number;
  loan_outstanding: number;
  total_due: number;
  status: MemberStatus;
}
