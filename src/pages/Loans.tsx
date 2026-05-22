import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/ui/Card';
import { Table } from '../components/ui/Table';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { Input, Select } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { api, calculateLoanDetails } from '../services/api';
import { Member, Loan, LoanRepayment } from '../types';
import { Plus, DollarSign } from 'lucide-react';

export const Loans: React.FC = () => {
  const { tenant, user } = useAuth();
  const [loans, setLoans] = useState<Loan[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [selectedLoan, setSelectedLoan] = useState<Loan | null>(null);
  const [repayments, setRepayments] = useState<LoanRepayment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showLoanModal, setShowLoanModal] = useState(false);
  const [showRepaymentModal, setShowRepaymentModal] = useState(false);
  const [loanFormData, setLoanFormData] = useState({
    member_id: '',
    principal_amount: 0,
    issue_date: new Date().toISOString().split('T')[0],
    due_date: '',
  });
  const [repaymentFormData, setRepaymentFormData] = useState({
    amount_paid: 0,
    payment_date: new Date().toISOString().split('T')[0],
    payment_method: 'cash',
  });

  useEffect(() => {
    loadData();
  }, [tenant]);

  const loadData = async () => {
    if (!tenant) { /* allowed for super_admin */ }
    setIsLoading(true);
    try {
      const [loansData, membersData] = await Promise.all([
        api.loans.getAll(tenant?.id),
        api.members.getAll(tenant?.id),
      ]);
      setLoans(loansData);
      setMembers(membersData);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getMemberName = (memberId: string) => {
    return members.find(m => m.id === memberId)?.full_name || 'Unknown';
  };

  const handleLoanSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenant || !user) {
      alert('Please select a specific tenant context from the top menu first.');
      return;
    }

    const loanDetails = calculateLoanDetails(
      loanFormData.principal_amount,
      tenant.interest_rate
    );

    try {
      await api.loans.create({
        ...loanFormData,
        tenant_id: tenant?.id,
        interest_rate: tenant.interest_rate,
        ...loanDetails,
        status: 'pending',
        approved_by: null,
      });
      setShowLoanModal(false);
      setLoanFormData({
        member_id: '',
        principal_amount: 0,
        issue_date: new Date().toISOString().split('T')[0],
        due_date: '',
      });
      loadData();
    } catch (error) {
      console.error('Error creating loan:', error);
    }
  };

  const handleApproveLoan = async (loanId: string) => {
    if (!user) return;
    if (!confirm('Are you sure you want to approve this loan?')) return;

    try {
      await api.loans.approve(loanId);
      loadData();
    } catch (error) {
      console.error('Error approving loan:', error);
    }
  };

  const handleOpenRepaymentModal = async (loan: Loan) => {
    setSelectedLoan(loan);
    const repaymentData = await api.repayments.getByLoan(loan.id);
    setRepayments(repaymentData);
    setRepaymentFormData({
      amount_paid: 0,
      payment_date: new Date().toISOString().split('T')[0],
      payment_method: 'cash',
    });
    setShowRepaymentModal(true);
  };

  const handleRepaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenant || !user || !selectedLoan) {
      alert('Please select a specific tenant context from the top menu first.');
      return;
    }

    try {
      // The backend automatically updates loan outstanding_balance and status
      // in LoanRepayment.save(), so no separate loan update is needed.
      await api.repayments.create({
        ...repaymentFormData,
        loan_id: selectedLoan.id,
        member_id: selectedLoan.member_id,
      });

      setShowRepaymentModal(false);
      loadData();
    } catch (error) {
      console.error('Error recording repayment:', error);
      alert(`Error recording repayment: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const getLoanStatusBadge = (status: string) => {
    const variants: { [key: string]: 'default' | 'success' | 'warning' | 'danger' | 'info' } = {
      pending: 'warning',
      approved: 'info',
      active: 'success',
      completed: 'default',
      defaulted: 'danger',
    };
    return <Badge variant={variants[status] || 'default'}>{status.toUpperCase()}</Badge>;
  };

  if (isLoading) {
    return <div className="flex items-center justify-center h-64">Loading loans...</div>;
  }

  const totalLoansIssued = loans.reduce((sum, l) => sum + l.principal_amount, 0);
  const totalOutstanding = loans.reduce((sum, l) => sum + l.outstanding_balance, 0);
  const totalInterest = loans.reduce((sum, l) => sum + l.interest_amount, 0);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Loan Management</h1>
          <p className="text-gray-600 mt-1">Issue and track member loans</p>
        </div>
        <Button onClick={() => setShowLoanModal(true)}>
          <Plus size={20} className="mr-2" />
          Issue Loan
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <div className="text-center">
            <p className="text-sm text-gray-600">Total Loans Issued</p>
            <p className="text-3xl font-bold text-gray-900 mt-2">{formatCurrency(totalLoansIssued)}</p>
          </div>
        </Card>
        <Card>
          <div className="text-center">
            <p className="text-sm text-gray-600">Outstanding Balance</p>
            <p className="text-3xl font-bold text-red-600 mt-2">{formatCurrency(totalOutstanding)}</p>
          </div>
        </Card>
        <Card>
          <div className="text-center">
            <p className="text-sm text-gray-600">Total Interest</p>
            <p className="text-3xl font-bold text-green-600 mt-2">{formatCurrency(totalInterest)}</p>
          </div>
        </Card>
      </div>

      <Card title="Loan Records">
        <Table
          columns={[
            {
              header: 'Member',
              accessor: (row) => getMemberName(row.member_id),
            },
            {
              header: 'Principal',
              accessor: (row) => formatCurrency(row.principal_amount),
            },
            {
              header: 'Interest',
              accessor: (row) => formatCurrency(row.interest_amount),
            },
            {
              header: 'Total Repayable',
              accessor: (row) => formatCurrency(row.total_repayable),
            },
            {
              header: 'Outstanding',
              accessor: (row) => formatCurrency(row.outstanding_balance),
            },
            { header: 'Issue Date', accessor: 'issue_date' },
            {
              header: 'Status',
              accessor: (row) => getLoanStatusBadge(row.status),
            },
            {
              header: 'Actions',
              accessor: (row) => (
                <div className="flex space-x-2">
                  {row.status === 'pending' && (
                    <Button
                      size="sm"
                      onClick={() => handleApproveLoan(row.id)}
                    >
                      Approve
                    </Button>
                  )}
                  {(row.status === 'active' || row.status === 'approved') && (
                    <Button
                      size="sm"
                      variant="success"
                      onClick={() => handleOpenRepaymentModal(row)}
                    >
                      <DollarSign size={16} className="mr-1" />
                      Repay
                    </Button>
                  )}
                </div>
              ),
            },
          ]}
          data={loans}
          emptyMessage="No loans found."
        />
      </Card>

      <Modal
        isOpen={showLoanModal}
        onClose={() => setShowLoanModal(false)}
        title="Issue New Loan"
      >
        <form onSubmit={handleLoanSubmit} className="space-y-4">
          <Select
            label="Member"
            options={[
              { value: '', label: 'Select Member' },
              ...members.map(m => ({ value: m.id, label: m.full_name })),
            ]}
            value={loanFormData.member_id}
            onChange={(e) => setLoanFormData({ ...loanFormData, member_id: e.target.value })}
            required
          />
          <Input
            label="Principal Amount (USD)"
            type="number"
            min="1"
            step="0.01"
            value={loanFormData.principal_amount}
            onChange={(e) => setLoanFormData({ ...loanFormData, principal_amount: parseFloat(e.target.value) })}
            required
          />
          <Input
            label="Issue Date"
            type="date"
            value={loanFormData.issue_date}
            onChange={(e) => setLoanFormData({ ...loanFormData, issue_date: e.target.value })}
            required
          />
          <Input
            label="Due Date"
            type="date"
            value={loanFormData.due_date}
            onChange={(e) => setLoanFormData({ ...loanFormData, due_date: e.target.value })}
            required
          />

          {loanFormData.principal_amount > 0 && tenant && (
            <div className="p-4 bg-blue-50 rounded-lg space-y-2">
              <p className="text-sm font-medium text-blue-900">Loan Calculation Preview</p>
              <div className="space-y-1 text-sm text-blue-800">
                <p>Interest Rate: {tenant.interest_rate}%</p>
                <p>Interest Amount: {formatCurrency((loanFormData.principal_amount * tenant.interest_rate) / 100)}</p>
                <p className="font-semibold">Total Repayable: {formatCurrency(loanFormData.principal_amount + (loanFormData.principal_amount * tenant.interest_rate) / 100)}</p>
              </div>
            </div>
          )}

          <div className="flex justify-end space-x-3 pt-4">
            <Button variant="secondary" onClick={() => setShowLoanModal(false)} type="button">
              Cancel
            </Button>
            <Button type="submit">Issue Loan</Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={showRepaymentModal}
        onClose={() => setShowRepaymentModal(false)}
        title="Record Loan Repayment"
        size="lg"
      >
        {selectedLoan && (
          <div className="space-y-6">
            <Card>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Member</p>
                  <p className="font-semibold">{getMemberName(selectedLoan.member_id)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Principal</p>
                  <p className="font-semibold">{formatCurrency(selectedLoan.principal_amount)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Total Repayable</p>
                  <p className="font-semibold">{formatCurrency(selectedLoan.total_repayable)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Outstanding Balance</p>
                  <p className="font-semibold text-red-600">{formatCurrency(selectedLoan.outstanding_balance)}</p>
                </div>
              </div>
            </Card>

            <form onSubmit={handleRepaymentSubmit} className="space-y-4">
              <Input
                label="Repayment Amount (USD)"
                type="number"
                min="1"
                max={selectedLoan.outstanding_balance}
                step="0.01"
                value={repaymentFormData.amount_paid}
                onChange={(e) => setRepaymentFormData({ ...repaymentFormData, amount_paid: parseFloat(e.target.value) })}
                required
              />
              <Input
                label="Payment Date"
                type="date"
                value={repaymentFormData.payment_date}
                onChange={(e) => setRepaymentFormData({ ...repaymentFormData, payment_date: e.target.value })}
                required
              />
              <Select
                label="Payment Method"
                options={[
                  { value: 'mobile_money', label: 'Mobile Money (USD)' },
                  { value: 'bank_transfer', label: 'Bank Transfer' },
                  { value: 'cash', label: 'Cash (USD)' },
                  { value: 'cheque', label: 'Cheque' },
                ]}
                value={repaymentFormData.payment_method}
                onChange={(e) => setRepaymentFormData({ ...repaymentFormData, payment_method: e.target.value })}
                required
              />

              <div className="flex justify-end space-x-3 pt-4">
                <Button variant="secondary" onClick={() => setShowRepaymentModal(false)} type="button">
                  Cancel
                </Button>
                <Button type="submit">Record Repayment</Button>
              </div>
            </form>

            {repayments.length > 0 && (
              <Card title="Repayment History">
                <Table
                  columns={[
                    { header: 'Date', accessor: 'payment_date' },
                    {
                      header: 'Amount',
                      accessor: (row) => formatCurrency(row.amount_paid),
                    },
                    { header: 'Method', accessor: 'payment_method' },
                  ]}
                  data={repayments}
                />
              </Card>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
