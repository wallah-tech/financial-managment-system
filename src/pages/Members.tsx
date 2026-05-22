import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/ui/Card';
import { Table } from '../components/ui/Table';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { api } from '../services/api';
import { Member } from '../types';
import { Plus, Eye, CreditCard as Edit, Trash2 } from 'lucide-react';

export const Members: React.FC = () => {
  const { tenant } = useAuth();
  const [members, setMembers] = useState<Member[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    full_name: '',
    national_id: '',
    phone: '',
    address: '',
    join_date: '',
  });

  useEffect(() => {
    loadMembers();
  }, [tenant]);

  const loadMembers = async () => {
    if (!tenant) { /* allowed for super_admin */ }
    setIsLoading(true);
    try {
      const data = await api.members.getAll(tenant?.id);
      setMembers(data);
    } catch (error) {
      console.error('Error loading members:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenCreateModal = () => {
    setIsEditing(false);
    setFormData({
      full_name: '',
      national_id: '',
      phone: '',
      address: '',
      join_date: new Date().toISOString().split('T')[0],
    });
    setShowModal(true);
  };

  const handleOpenEditModal = (member: Member) => {
    setIsEditing(true);
    setSelectedMember(member);
    setFormData({
      full_name: member.full_name,
      national_id: member.national_id,
      phone: member.phone,
      address: member.address,
      join_date: member.join_date,
    });
    setShowModal(true);
  };

  const handleViewMember = (member: Member) => {
    setSelectedMember(member);
    setShowViewModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenant) {
      alert('Please select a specific tenant context from the top menu first.');
      return;
    }

    try {
      if (isEditing && selectedMember) {
        await api.members.update(selectedMember.id, formData);
      } else {
        await api.members.create({
          ...formData,
          tenant_id: tenant?.id,
          status: 'active',
        });
      }
      setShowModal(false);
      loadMembers();
    } catch (error) {
      console.error('Error saving member:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this member?')) return;

    try {
      await api.members.delete(id);
      loadMembers();
    } catch (error) {
      console.error('Error deleting member:', error);
    }
  };

  if (isLoading) {
    return <div className="flex items-center justify-center h-64">Loading members...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Members</h1>
          <p className="text-gray-600 mt-1">Manage member profiles and accounts</p>
        </div>
        <Button onClick={handleOpenCreateModal}>
          <Plus size={20} className="mr-2" />
          Add Member
        </Button>
      </div>

      <Card>
        <Table
          columns={[
            { header: 'Member Number', accessor: 'member_number' },
            { header: 'Full Name', accessor: 'full_name' },
            { header: 'Phone', accessor: 'phone' },
            { header: 'Join Date', accessor: 'join_date' },
            {
              header: 'Status',
              accessor: (row) => (
                <Badge variant={row.status === 'active' ? 'success' : 'default'}>
                  {row.status.toUpperCase()}
                </Badge>
              ),
            },
            {
              header: 'Actions',
              accessor: (row) => (
                <div className="flex space-x-2">
                  <button
                    onClick={() => handleViewMember(row)}
                    className="text-blue-600 hover:text-blue-800"
                  >
                    <Eye size={18} />
                  </button>
                  <button
                    onClick={() => handleOpenEditModal(row)}
                    className="text-green-600 hover:text-green-800"
                  >
                    <Edit size={18} />
                  </button>
                  <button
                    onClick={() => handleDelete(row.id)}
                    className="text-red-600 hover:text-red-800"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              ),
            },
          ]}
          data={members}
          emptyMessage="No members found. Add your first member to get started."
        />
      </Card>

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={isEditing ? 'Edit Member' : 'Add New Member'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Full Name"
            value={formData.full_name}
            onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
            required
          />
          <Input
            label="National ID"
            value={formData.national_id}
            onChange={(e) => setFormData({ ...formData, national_id: e.target.value })}
            required
          />
          <Input
            label="Phone"
            type="tel"
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            required
          />
          <Input
            label="Address"
            value={formData.address}
            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            required
          />
          <Input
            label="Join Date"
            type="date"
            value={formData.join_date}
            onChange={(e) => setFormData({ ...formData, join_date: e.target.value })}
            required
          />

          <div className="flex justify-end space-x-3 pt-4">
            <Button variant="secondary" onClick={() => setShowModal(false)} type="button">
              Cancel
            </Button>
            <Button type="submit">
              {isEditing ? 'Update Member' : 'Create Member'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={showViewModal}
        onClose={() => setShowViewModal(false)}
        title="Member Details"
      >
        {selectedMember && (
          <div className="space-y-4">
            <div>
              <p className="text-sm text-gray-600">Member Number</p>
              <p className="text-lg font-semibold">{selectedMember.member_number}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Full Name</p>
              <p className="text-lg font-semibold">{selectedMember.full_name}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">National ID</p>
              <p className="text-lg font-semibold">{selectedMember.national_id}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Phone</p>
              <p className="text-lg font-semibold">{selectedMember.phone}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Address</p>
              <p className="text-lg font-semibold">{selectedMember.address}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Join Date</p>
              <p className="text-lg font-semibold">{selectedMember.join_date}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Status</p>
              <Badge variant={selectedMember.status === 'active' ? 'success' : 'default'}>
                {selectedMember.status.toUpperCase()}
              </Badge>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
