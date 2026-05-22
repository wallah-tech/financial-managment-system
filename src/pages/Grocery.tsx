import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/ui/Card';
import { Table } from '../components/ui/Table';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { Input, Select } from '../components/ui/Input';
import { api } from '../services/api';
import { Member, GroceryContribution } from '../types';
import { Plus } from 'lucide-react';

export const Grocery: React.FC = () => {
  const { tenant } = useAuth();
  const [groceries, setGroceries] = useState<GroceryContribution[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    member_id: '',
    grocery_shares: 0,
    grocery_due: 0,
    amount_paid: 0,
    billing_period: '',
  });

  useEffect(() => {
    loadData();
  }, [tenant]);

  const loadData = async () => {
    if (!tenant) { /* allowed for super_admin */ }
    setIsLoading(true);
    try {
      const [groceryData, membersData] = await Promise.all([
        api.grocery.getAll(tenant?.id),
        api.members.getAll(tenant?.id),
      ]);
      setGroceries(groceryData);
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenant) {
      alert('Please select a specific tenant context from the top menu first.');
      return;
    }

    try {
      await api.grocery.create({
        ...formData,
        tenant_id: tenant?.id,
        balance: formData.grocery_due - formData.amount_paid,
      });
      setShowModal(false);
      setFormData({
        member_id: '',
        grocery_shares: 0,
        grocery_due: 0,
        amount_paid: 0,
        billing_period: '',
      });
      loadData();
    } catch (error) {
      console.error('Error creating grocery contribution:', error);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  if (isLoading) {
    return <div className="flex items-center justify-center h-64">Loading grocery contributions...</div>;
  }

  const totalDue = groceries.reduce((sum, g) => sum + g.grocery_due, 0);
  const totalPaid = groceries.reduce((sum, g) => sum + g.amount_paid, 0);
  const totalBalance = groceries.reduce((sum, g) => sum + g.balance, 0);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Grocery Contributions</h1>
          <p className="text-gray-600 mt-1">Manage grocery shopping pool contributions</p>
        </div>
        <Button onClick={() => setShowModal(true)}>
          <Plus size={20} className="mr-2" />
          Record Contribution
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <div className="text-center">
            <p className="text-sm text-gray-600">Total Due</p>
            <p className="text-3xl font-bold text-gray-900 mt-2">{formatCurrency(totalDue)}</p>
          </div>
        </Card>
        <Card>
          <div className="text-center">
            <p className="text-sm text-gray-600">Total Paid</p>
            <p className="text-3xl font-bold text-green-600 mt-2">{formatCurrency(totalPaid)}</p>
          </div>
        </Card>
        <Card>
          <div className="text-center">
            <p className="text-sm text-gray-600">Outstanding Balance</p>
            <p className="text-3xl font-bold text-red-600 mt-2">{formatCurrency(totalBalance)}</p>
          </div>
        </Card>
      </div>

      <Card>
        <div className="mb-6 p-4 bg-blue-50 rounded-lg">
          <p className="text-sm text-blue-800">
            <strong>Grocery Rules:</strong> {tenant?.grocery_rules}
          </p>
        </div>
      </Card>

      <Card title="Grocery Contribution Records">
        <Table
          columns={[
            {
              header: 'Member',
              accessor: (row) => getMemberName(row.member_id),
            },
            { header: 'Shares', accessor: 'grocery_shares' },
            {
              header: 'Amount Due',
              accessor: (row) => formatCurrency(row.grocery_due),
            },
            {
              header: 'Amount Paid',
              accessor: (row) => formatCurrency(row.amount_paid),
            },
            {
              header: 'Balance',
              accessor: (row) => formatCurrency(row.balance),
            },
            { header: 'Period', accessor: 'billing_period' },
          ]}
          data={groceries}
          emptyMessage="No grocery contribution records found."
        />
      </Card>

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="Record Grocery Contribution"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Select
            label="Member"
            options={[
              { value: '', label: 'Select Member' },
              ...members.map(m => ({ value: m.id, label: m.full_name })),
            ]}
            value={formData.member_id}
            onChange={(e) => setFormData({ ...formData, member_id: e.target.value })}
            required
          />
          <Input
            label="Number of Shares"
            type="number"
            min="1"
            value={formData.grocery_shares}
            onChange={(e) => setFormData({ ...formData, grocery_shares: parseInt(e.target.value) })}
            required
          />
          <Input
            label="Amount Due (USD)"
            type="number"
            min="0"
            step="0.01"
            value={formData.grocery_due}
            onChange={(e) => setFormData({ ...formData, grocery_due: parseFloat(e.target.value) })}
            required
          />
          <Input
            label="Amount Paid (USD)"
            type="number"
            min="0"
            step="0.01"
            value={formData.amount_paid}
            onChange={(e) => setFormData({ ...formData, amount_paid: parseFloat(e.target.value) })}
            required
          />
          <Input
            label="Billing Period"
            type="month"
            value={formData.billing_period}
            onChange={(e) => setFormData({ ...formData, billing_period: e.target.value })}
            required
          />

          <div className="flex justify-end space-x-3 pt-4">
            <Button variant="secondary" onClick={() => setShowModal(false)} type="button">
              Cancel
            </Button>
            <Button type="submit">Record Contribution</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
