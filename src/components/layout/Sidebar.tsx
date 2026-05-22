import React from 'react';
import {
  LayoutDashboard,
  Users,
  TrendingUp,
  DollarSign,
  ShoppingCart,
  CreditCard,
  FileText,
  Shield,
  ClipboardList,
  Settings,
  Building2
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  path: string;
}

const navItems: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} />, path: 'dashboard' },
  { id: 'members', label: 'Members', icon: <Users size={20} />, path: 'members' },
  { id: 'shares', label: 'Shares', icon: <TrendingUp size={20} />, path: 'shares' },
  { id: 'subscriptions', label: 'Subscriptions', icon: <DollarSign size={20} />, path: 'subscriptions' },
  { id: 'grocery', label: 'Grocery', icon: <ShoppingCart size={20} />, path: 'grocery' },
  { id: 'loans', label: 'Loans', icon: <CreditCard size={20} />, path: 'loans' },
  { id: 'reports', label: 'Reports', icon: <FileText size={20} />, path: 'reports' },
  { id: 'risk', label: 'Risk Assessment', icon: <Shield size={20} />, path: 'risk' },
  { id: 'audit', label: 'Audit Trail', icon: <ClipboardList size={20} />, path: 'audit' },
  { id: 'settings', label: 'Settings', icon: <Settings size={20} />, path: 'settings' },
];

interface SidebarProps {
  activeView: string;
  onViewChange: (view: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeView, onViewChange }) => {
  const { user } = useAuth();

  const items = [...navItems];
  if (user?.role === 'super_admin') {
    // Insert Groups before Settings
    const settingsIndex = items.findIndex(item => item.id === 'settings');
    if (settingsIndex !== -1) {
      items.splice(settingsIndex, 0, {
        id: 'tenants',
        label: 'Groups',
        icon: <Building2 size={20} />,
        path: 'tenants'
      });
    } else {
      items.push({
        id: 'tenants',
        label: 'Groups',
        icon: <Building2 size={20} />,
        path: 'tenants'
      });
    }
  }

  return (
    <aside className="w-64 bg-white border-r border-gray-200 min-h-screen">
      <nav className="px-4 py-6">
        <ul className="space-y-1">
          {items.map((item) => (
            <li key={item.id}>
              <button
                onClick={() => onViewChange(item.path)}
                className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
                  activeView === item.path
                    ? 'bg-blue-50 text-blue-600 font-medium'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <span className={activeView === item.path ? 'text-blue-600' : 'text-gray-500'}>
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
};
