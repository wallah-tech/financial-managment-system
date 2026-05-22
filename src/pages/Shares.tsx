import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/ui/Card';
import { Table } from '../components/ui/Table';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { Input, Select } from '../components/ui/Input';
import { api } from '../services/api';
import { Member, Share } from '../types';
import { Plus } from 'lucide-react';

export const Shares: React.FC = () => {
  const { tenant } = useAuth();
  const [shares, setShares] = useState<Share[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    member_id: '',
    number_of_shares: 0,
    amount_paid: 0,
    transaction_date: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    loadData();
  }, [tenant]);

  const loadData = async () => {
    if (!tenant) { /* allowed for super_admin */ }
    setIsLoading(true);
    try {
      const [sharesData, membersData] = await Promise.all([
        api.shares.getAll(tenant?.id),
        api.members.getAll(tenant?.id),
      ]);
      setShares(sharesData);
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

    if (tenant.max_shares && formData.number_of_shares > tenant.max_shares) {
      alert(`Maximum shares allowed: ${tenant.max_shares}`);
      return;
    }

    try {
      await api.shares.create({
        ...formData,
        tenant_id: tenant?.id,
        balance_cf: 0,
        interest_on_balance: 0,
      });
      setShowModal(false);
      setFormData({
        member_id: '',
        number_of_shares: 0,
        amount_paid: 0,
        transaction_date: new Date().toISOString().split('T')[0],
      });
      loadData();
    } catch (error) {
      console.error('Error creating share:', error);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  if (isLoading) {
    return <div className="flex items-center justify-center h-64">Loading shares...</div>;
  }

  const totalShares = shares.reduce((sum, s) => sum + s.number_of_shares, 0);
  const totalCapital = shares.reduce((sum, s) => sum + s.amount_paid, 0);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Shares Management</h1>
          <p className="text-gray-600 mt-1">Track member share capital and ownership</p>
        </div>
        <Button onClick={() => setShowModal(true)}>
          <Plus size={20} className="mr-2" />
          Record Shares
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <div className="text-center">
            <p className="text-sm text-gray-600">Total Shares</p>
            <p className="text-3xl font-bold text-gray-900 mt-2">{totalShares}</p>
          </div>
        </Card>
        <Card>
          <div className="text-center">
            <p className="text-sm text-gray-600">Total Capital</p>
            <p className="text-3xl font-bold text-blue-600 mt-2">{formatCurrency(totalCapital)}</p>
          </div>
        </Card>
        <Card>
          <div className="text-center">
            <p className="text-sm text-gray-600">Max Shares Per Member</p>
            <p className="text-3xl font-bold text-gray-900 mt-2">{tenant?.max_shares || 'Unlimited'}</p>
          </div>
        </Card>
      </div>

      <Card title="Share Records">
        <Table
          columns={[
            {
              header: 'Member',
              accessor: (row) => getMemberName(row.member_id),
            },
            { header: 'Shares', accessor: 'number_of_shares' },
            {
              header: 'Amount Paid',
              accessor: (row) => formatCurrency(row.amount_paid),
            },
            {
              header: 'Balance C/F',
              accessor: (row) => formatCurrency(row.balance_cf),
            },
            { header: 'Transaction Date', accessor: 'transaction_date' },
          ]}
          data={shares}
          emptyMessage="No share records found."
        />
      </Card>

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="Record Share Purchase"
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
            value={formData.number_of_shares}
            onChange={(e) => setFormData({ ...formData, number_of_shares: parseInt(e.target.value) })}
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
            label="Transaction Date"
            type="date"
            value={formData.transaction_date}
            onChange={(e) => setFormData({ ...formData, transaction_date: e.target.value })}
            required
          />

          {tenant?.max_shares && (
            <div className="p-3 bg-blue-50 rounded-lg">
              <p className="text-sm text-blue-800">
                Maximum shares per member: {tenant.max_shares}
              </p>
            </div>
          )}

          <div className="flex justify-end space-x-3 pt-4">
            <Button variant="secondary" onClick={() => setShowModal(false)} type="button">
              Cancel
            </Button>
            <Button type="submit">Record Shares</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
