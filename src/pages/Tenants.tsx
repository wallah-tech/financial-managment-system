import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/ui/Card';
import { Table } from '../components/ui/Table';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { Input, Select, TextArea } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { api } from '../services/api';
import { Tenant } from '../types';
import { Plus, Trash2 } from 'lucide-react';

export const Tenants: React.FC = () => {
  const { user } = useAuth();
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    status: 'active',
    interest_rate: '10.00',
    max_shares: '',
    subscription_fee: '100.00',
    loan_threshold: '500.00',
    loan_penalty_rate: '5.00',
    min_due_fraction: '33.33',
    minimum_due_policy: 'Under $500: Full Loan + Interest + Subscription. Over $500: 1/3 Loan + Interest + Subscription. 5% penalty on unpaid minimum due.',
    grocery_rules: 'Monthly contribution based on shares',
  });
  const [error, setError] = useState('');

  useEffect(() => {
    loadTenants();
  }, []);

  const loadTenants = async () => {
    setIsLoading(true);
    try {
      const data = await api.tenants.getAll();
      setTenants(data);
    } catch (err: any) {
      console.error('Error loading tenants:', err);
      setError(err.message || 'Failed to load groups');
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenCreateModal = () => {
    setFormData({
      name: '',
      code: '',
      status: 'active',
      interest_rate: '10.00',
      max_shares: '',
      subscription_fee: '100.00',
      loan_threshold: '500.00',
      loan_penalty_rate: '5.00',
      min_due_fraction: '33.33',
      minimum_due_policy: 'Under $500: Full Loan + Interest + Subscription. Over $500: 1/3 Loan + Interest + Subscription. 5% penalty on unpaid minimum due.',
      grocery_rules: 'Monthly contribution based on shares',
    });
    setError('');
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // validations
    if (!formData.name.trim() || !formData.code.trim()) {
      setError('Name and Code are required');
      return;
    }

    try {
      const payload = {
        name: formData.name,
        code: formData.code.toUpperCase(),
        status: formData.status as any,
        interest_rate: parseFloat(formData.interest_rate) || 0,
        subscription_fee: parseFloat(formData.subscription_fee) || 0,
        max_shares: formData.max_shares ? parseInt(formData.max_shares) : null,
        minimum_due_policy: formData.minimum_due_policy,
        grocery_rules: formData.grocery_rules,
        loan_threshold: parseFloat(formData.loan_threshold) || 0,
        loan_penalty_rate: parseFloat(formData.loan_penalty_rate) || 0,
        min_due_fraction: parseFloat(formData.min_due_fraction) || 0,
      };

      await api.tenants.create(payload);
      setShowModal(false);
      loadTenants();
      window.dispatchEvent(new CustomEvent('tenants-changed'));
    } catch (err: any) {
      console.error('Error creating tenant:', err);
      setError(err.message || 'Failed to create group');
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`WARNING: Deleting "${name}" will remove all members, accounts, and financial records associated with this group. Are you sure you want to proceed?`)) {
      return;
    }

    try {
      await api.tenants.delete(id);
      loadTenants();
      window.dispatchEvent(new CustomEvent('tenants-changed'));
    } catch (err: any) {
      console.error('Error deleting tenant:', err);
      alert(err.message || 'Failed to delete group');
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  if (user?.role !== 'super_admin') {
    return (
      <div className="flex items-center justify-center h-64 text-red-500 font-semibold">
        Access Denied. You must be a Super Admin to view this page.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Groups / Tenants</h1>
          <p className="text-gray-600 mt-1">Configure and manage system-wide tenant groups</p>
        </div>
        <Button onClick={handleOpenCreateModal}>
          <Plus size={20} className="mr-2" />
          Add Group
        </Button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-64 text-gray-500">Loading groups...</div>
      ) : (
        <Card>
          <Table
            columns={[
              { header: 'Group Code', accessor: 'code' },
              { header: 'Group Name', accessor: 'name' },
              {
                header: 'Status',
                accessor: (row) => {
                  let variant: 'success' | 'warning' | 'danger' | 'default' = 'default';
                  if (row.status === 'active') variant = 'success';
                  else if (row.status === 'suspended') variant = 'danger';
                  else if (row.status === 'inactive') variant = 'warning';
                  return <Badge variant={variant}>{row.status.toUpperCase()}</Badge>;
                }
              },
              {
                header: 'Interest Rate',
                accessor: (row) => `${row.interest_rate}%`
              },
              {
                header: 'Sub Fee',
                accessor: (row) => formatCurrency(row.subscription_fee)
              },
              {
                header: 'Max Shares',
                accessor: (row) => row.max_shares !== null ? row.max_shares : 'Unlimited'
              },
              {
                header: 'Actions',
                accessor: (row) => (
                  <div className="flex space-x-2">
                    <button
                      onClick={() => handleDelete(row.id, row.name)}
                      className="text-red-600 hover:text-red-800 transition-colors"
                      title="Delete Group"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                )
              }
            ]}
            data={tenants}
            emptyMessage="No groups found. Create one to get started."
          />
        </Card>
      )}

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="Add New Group / Tenant"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-red-50 text-red-600 px-3 py-2 rounded-lg text-sm">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Group Name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g. Woman of Valour"
              required
            />
            <Input
              label="Group Code"
              value={formData.code}
              onChange={(e) => setFormData({ ...formData, code: e.target.value })}
              placeholder="e.g. WOV"
              maxLength={20}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Status"
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              options={[
                { value: 'active', label: 'Active' },
                { value: 'inactive', label: 'Inactive' },
                { value: 'suspended', label: 'Suspended' }
              ]}
            />
            <Input
              label="Max Shares per Member (leave empty for unlimited)"
              type="number"
              value={formData.max_shares}
              onChange={(e) => setFormData({ ...formData, max_shares: e.target.value })}
              placeholder="Unlimited"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Interest Rate (%)"
              type="number"
              step="0.01"
              value={formData.interest_rate}
              onChange={(e) => setFormData({ ...formData, interest_rate: e.target.value })}
              required
            />
            <Input
              label="Subscription Fee (USD)"
              type="number"
              step="0.01"
              value={formData.subscription_fee}
              onChange={(e) => setFormData({ ...formData, subscription_fee: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <Input
              label="Loan Threshold (USD)"
              type="number"
              step="0.01"
              value={formData.loan_threshold}
              onChange={(e) => setFormData({ ...formData, loan_threshold: e.target.value })}
              required
            />
            <Input
              label="Penalty Rate (%)"
              type="number"
              step="0.01"
              value={formData.loan_penalty_rate}
              onChange={(e) => setFormData({ ...formData, loan_penalty_rate: e.target.value })}
              required
            />
            <Input
              label="Min Due Fraction (%)"
              type="number"
              step="0.01"
              value={formData.min_due_fraction}
              onChange={(e) => setFormData({ ...formData, min_due_fraction: e.target.value })}
              required
            />
          </div>

          <TextArea
            label="Minimum Due Policy"
            value={formData.minimum_due_policy}
            onChange={(e) => setFormData({ ...formData, minimum_due_policy: e.target.value })}
            rows={2}
          />

          <TextArea
            label="Grocery Rules"
            value={formData.grocery_rules}
            onChange={(e) => setFormData({ ...formData, grocery_rules: e.target.value })}
            rows={2}
          />

          <div className="flex justify-end space-x-3 pt-4">
            <Button variant="secondary" onClick={() => setShowModal(false)} type="button">
              Cancel
            </Button>
            <Button type="submit">
              Create Group
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
