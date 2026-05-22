import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { StatCard } from '../components/ui/Card';
import { Card } from '../components/ui/Card';
import { Table } from '../components/ui/Table';
import { api } from '../services/api';
import { DashboardMetrics, MemberFinancialSummary } from '../types';
import { Users, DollarSign, TrendingUp, AlertCircle } from 'lucide-react';

export const Dashboard: React.FC = () => {
  const { tenant } = useAuth();
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [topDebtors, setTopDebtors] = useState<MemberFinancialSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, [tenant]);

  const loadDashboardData = async () => {
    setIsLoading(true);
    try {
      const [metricsData, summaries] = await Promise.all([
        api.dashboard.getMetrics(tenant?.id),
        api.dashboard.getMemberSummaries(tenant?.id),
      ]);


      setMetrics(metricsData);
      const debtors = summaries
        .filter(s => s.outstanding_balance > 0)
        .sort((a, b) => b.outstanding_balance - a.outstanding_balance)
        .slice(0, 5);
      setTopDebtors(debtors);
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading dashboard...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">{tenant?.name} Dashboard</h1>
        <p className="text-gray-600 mt-1">Financial overview and key metrics</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Members"
          value={metrics?.total_members || 0}
          icon={<Users size={24} />}
        />
        <StatCard
          title="Total Capital"
          value={formatCurrency(metrics?.total_capital || 0)}
          icon={<DollarSign size={24} />}
        />
        <StatCard
          title="Outstanding Loans"
          value={formatCurrency(metrics?.total_outstanding_loans || 0)}
          icon={<TrendingUp size={24} />}
        />
        <StatCard
          title="Interest Income"
          value={formatCurrency(metrics?.interest_income || 0)}
          icon={<AlertCircle size={24} />}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Financial Summary">
          <div className="space-y-4">
            <div className="flex justify-between items-center py-2 border-b border-gray-200">
              <span className="text-gray-600">Total Shares</span>
              <span className="font-semibold text-gray-900">{metrics?.total_shares}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-gray-200">
              <span className="text-gray-600">Total Subscriptions</span>
              <span className="font-semibold text-gray-900">{formatCurrency(metrics?.total_subscriptions || 0)}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-gray-200">
              <span className="text-gray-600">Total Grocery Contributions</span>
              <span className="font-semibold text-gray-900">{formatCurrency(metrics?.total_grocery || 0)}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-gray-200">
              <span className="text-gray-600">Total Loans Issued</span>
              <span className="font-semibold text-gray-900">{formatCurrency(metrics?.total_loans_issued || 0)}</span>
            </div>
            <div className="flex justify-between items-center py-2">
              <span className="text-gray-600">Liquidity</span>
              <span className="font-semibold text-green-600">{formatCurrency(metrics?.liquidity || 0)}</span>
            </div>
          </div>
        </Card>

        <Card title="Top 5 Debtors">
          <Table
            columns={[
              { header: 'Member', accessor: 'member_name' },
              {
                header: 'Outstanding',
                accessor: (row) => formatCurrency(row.outstanding_balance),
              },
              {
                header: 'Risk',
                accessor: (row) => (
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    row.risk_level === 'HIGH' ? 'bg-red-100 text-red-800' :
                    row.risk_level === 'MEDIUM' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-green-100 text-green-800'
                  }`}>
                    {row.risk_level}
                  </span>
                ),
              },
            ]}
            data={topDebtors}
            emptyMessage="No outstanding debts"
          />
        </Card>
      </div>

      <Card title="Tenant Configuration">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-gray-600">Interest Rate</p>
            <p className="text-lg font-semibold text-gray-900">{tenant?.interest_rate}%</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Subscription Fee</p>
            <p className="text-lg font-semibold text-gray-900">{formatCurrency(tenant?.subscription_fee || 0)}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Max Shares</p>
            <p className="text-lg font-semibold text-gray-900">{tenant?.max_shares || 'Unlimited'}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Minimum Due Policy</p>
            <p className="text-lg font-semibold text-gray-900">{tenant?.minimum_due_policy}</p>
          </div>
        </div>
      </Card>
    </div>
  );
};
