import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/ui/Card';
import { Table } from '../components/ui/Table';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { Input, Select } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { api } from '../services/api';
import { Member, Subscription, ShareOwnershipEntry } from '../types';
import { Plus } from 'lucide-react';

export const Subscriptions: React.FC = () => {
  const { tenant } = useAuth();
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [shareOwnership, setShareOwnership] = useState<ShareOwnershipEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    member_id: '',
    amount_due: 0,
    amount_paid: 0,
    billing_period: '',
  });

  useEffect(() => {
    loadData();
  }, [tenant]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [subsData, membersData, sharesReport] = await Promise.all([
        api.subscriptions.getAll(tenant?.id),
        api.members.getAll(tenant?.id),
        api.reports.getShareOwnership(tenant?.id).catch(() => []),
      ]);
      setSubscriptions(subsData);
      setMembers(membersData);
      setShareOwnership(sharesReport || []);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleMemberChange = (memberId: string) => {
    const memberShares = shareOwnership.find(s => s.member_id === memberId)?.total_shares || 0;
    const calculatedShares = Math.max(memberShares, 1);
    const fee = tenant?.subscription_fee || 0;
    setFormData({
      ...formData,
      member_id: memberId,
      amount_due: calculatedShares * fee,
    });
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
      await api.subscriptions.create({
        ...formData,
        tenant_id: tenant?.id,
        balance: formData.amount_due - formData.amount_paid,
        status: formData.amount_paid >= formData.amount_due ? 'paid' : 'partial',
      });
      setShowModal(false);
      setFormData({
        member_id: '',
        amount_due: 0,
        amount_paid: 0,
        billing_period: '',
      });
      loadData();
    } catch (error) {
      console.error('Error creating subscription:', error);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  if (isLoading) {
    return <div className="flex items-center justify-center h-64">Loading subscriptions...</div>;
  }

  const totalDue = subscriptions.reduce((sum, s) => sum + s.amount_due, 0);
  const totalPaid = subscriptions.reduce((sum, s) => sum + s.amount_paid, 0);
  const totalBalance = subscriptions.reduce((sum, s) => sum + s.balance, 0);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Subscriptions</h1>
          <p className="text-gray-600 mt-1">Manage member subscription payments</p>
        </div>
        <Button onClick={() => setShowModal(true)}>
          <Plus size={20} className="mr-2" />
          Record Subscription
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

      <Card title="Subscription Records">
        <Table
          columns={[
            {
              header: 'Member',
              accessor: (row) => getMemberName(row.member_id),
            },
            {
              header: 'Amount Due',
              accessor: (row) => formatCurrency(row.amount_due),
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
            {
              header: 'Status',
              accessor: (row) => (
                <Badge variant={row.status === 'paid' ? 'success' : row.status === 'partial' ? 'warning' : 'danger'}>
                  {row.status.toUpperCase()}
                </Badge>
              ),
            },
          ]}
          data={subscriptions}
          emptyMessage="No subscription records found."
        />
      </Card>

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="Record Subscription Payment"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Select
            label="Member"
            options={[
              { value: '', label: 'Select Member' },
              ...members.map(m => ({ value: m.id, label: m.full_name })),
            ]}
            value={formData.member_id}
            onChange={(e) => handleMemberChange(e.target.value)}
            required
          />
          <Input
            label="Amount Due (USD)"
            type="number"
            min="0"
            step="0.01"
            value={formData.amount_due}
            onChange={(e) => setFormData({ ...formData, amount_due: parseFloat(e.target.value) })}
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
            <Button type="submit">Record Subscription</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
