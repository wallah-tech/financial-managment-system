import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Card, StatCard } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { api } from '../services/api';
import { MemberFinancialSummary } from '../types';
import { Shield, AlertTriangle, TrendingUp, Users, ChevronDown, ChevronUp } from 'lucide-react';

export const Risk: React.FC = () => {
  const { tenant } = useAuth();
  const [summaries, setSummaries] = useState<MemberFinancialSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedMember, setExpandedMember] = useState<string | null>(null);
  const [filterRisk, setFilterRisk] = useState<'ALL' | 'LOW' | 'MEDIUM' | 'HIGH'>('ALL');

  useEffect(() => {
    loadData();
  }, [tenant]);

  const loadData = async () => {
    if (!tenant) { /* allowed for super_admin */ }
    setIsLoading(true);
    try {
      const data = await api.dashboard.getMemberSummaries(tenant?.id);
      setSummaries(data);
    } catch (error) {
      console.error('Error loading risk data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
  };

  const getRiskBadge = (level: 'LOW' | 'MEDIUM' | 'HIGH') => {
    const variants: Record<string, 'success' | 'warning' | 'danger'> = {
      LOW: 'success',
      MEDIUM: 'warning',
      HIGH: 'danger',
    };
    return <Badge variant={variants[level]}>{level}</Badge>;
  };

  const getRiskColor = (level: 'LOW' | 'MEDIUM' | 'HIGH') => {
    switch (level) {
      case 'HIGH': return 'text-red-600';
      case 'MEDIUM': return 'text-yellow-600';
      case 'LOW': return 'text-green-600';
    }
  };

  const getRiskBgColor = (level: 'LOW' | 'MEDIUM' | 'HIGH') => {
    switch (level) {
      case 'HIGH': return 'bg-red-50 border-red-200';
      case 'MEDIUM': return 'bg-yellow-50 border-yellow-200';
      case 'LOW': return 'bg-green-50 border-green-200';
    }
  };

  const getRiskBarWidth = (ratio: number) => {
    const maxRatio = 10;
    const pct = Math.min((ratio / maxRatio) * 100, 100);
    return `${pct}%`;
  };

  const filteredSummaries = filterRisk === 'ALL'
    ? summaries
    : summaries.filter(s => s.risk_level === filterRisk);

  const highRisk = summaries.filter(s => s.risk_level === 'HIGH');
  const mediumRisk = summaries.filter(s => s.risk_level === 'MEDIUM');
  const lowRisk = summaries.filter(s => s.risk_level === 'LOW');
  const avgRiskRatio = summaries.length > 0
    ? summaries.reduce((sum, s) => sum + s.risk_ratio, 0) / summaries.length
    : 0;

  if (isLoading) {
    return <div className="flex items-center justify-center h-64 text-gray-500">Loading risk data...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Risk Assessment</h1>
        <p className="text-gray-600 mt-1">Monitor member financial risk levels and exposure</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatCard
          title="High Risk Members"
          value={highRisk.length}
          icon={<AlertTriangle size={24} />}
          className="border-l-4 border-red-500"
        />
        <StatCard
          title="Medium Risk Members"
          value={mediumRisk.length}
          icon={<Shield size={24} />}
          className="border-l-4 border-yellow-500"
        />
        <StatCard
          title="Low Risk Members"
          value={lowRisk.length}
          icon={<Users size={24} />}
          className="border-l-4 border-green-500"
        />
        <StatCard
          title="Avg Risk Ratio"
          value={avgRiskRatio.toFixed(2)}
          icon={<TrendingUp size={24} />}
          className="border-l-4 border-blue-500"
        />
      </div>

      {highRisk.length > 0 && (
        <Card>
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
              <AlertTriangle size={20} className="text-red-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-red-800">High Risk Alert</h3>
              <p className="text-sm text-red-600">
                {highRisk.length} member{highRisk.length > 1 ? 's' : ''} with debt-to-payment ratio above 2.0
              </p>
            </div>
          </div>
          <div className="space-y-3">
            {highRisk.map(member => (
              <div key={member.member_id} className="flex items-center justify-between p-3 bg-red-50 rounded-lg border border-red-200">
                <div>
                  <p className="font-medium text-gray-900">{member.member_name}</p>
                  <p className="text-sm text-red-600">Outstanding: {formatCurrency(member.outstanding_balance)}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-600">Risk Ratio</p>
                  <p className="font-bold text-red-600 text-lg">{member.risk_ratio.toFixed(2)}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card>
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-gray-900">Risk Overview by Member</h3>
          <div className="flex space-x-2">
            {(['ALL', 'HIGH', 'MEDIUM', 'LOW'] as const).map(level => (
              <button
                key={level}
                onClick={() => setFilterRisk(level)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  filterRisk === level
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {level}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {filteredSummaries.map(member => (
            <div
              key={member.member_id}
              className={`rounded-lg border p-4 transition-all ${getRiskBgColor(member.risk_level)}`}
            >
              <div
                className="flex items-center justify-between cursor-pointer"
                onClick={() => setExpandedMember(expandedMember === member.member_id ? null : member.member_id)}
              >
                <div className="flex items-center space-x-4">
                  <div>
                    <p className="font-semibold text-gray-900">{member.member_name}</p>
                    <div className="flex items-center space-x-2 mt-1">
                      {getRiskBadge(member.risk_level)}
                      <span className="text-xs text-gray-500">Ratio: {member.risk_ratio === 999 ? 'N/A' : member.risk_ratio.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-6">
                  <div className="text-right hidden md:block">
                    <p className="text-xs text-gray-500">Outstanding</p>
                    <p className={`font-semibold ${getRiskColor(member.risk_level)}`}>
                      {formatCurrency(member.outstanding_balance)}
                    </p>
                  </div>
                  <div className="w-32 hidden lg:block">
                    <div className="flex justify-between text-xs text-gray-500 mb-1">
                      <span>Risk</span>
                      <span>{member.risk_ratio === 999 ? '100%' : `${Math.min(member.risk_ratio * 10, 100).toFixed(0)}%`}</span>
                    </div>
                    <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          member.risk_level === 'HIGH' ? 'bg-red-500' :
                          member.risk_level === 'MEDIUM' ? 'bg-yellow-500' : 'bg-green-500'
                        }`}
                        style={{ width: member.risk_ratio === 999 ? '100%' : getRiskBarWidth(member.risk_ratio) }}
                      />
                    </div>
                  </div>
                  {expandedMember === member.member_id
                    ? <ChevronUp size={18} className="text-gray-500" />
                    : <ChevronDown size={18} className="text-gray-500" />
                  }
                </div>
              </div>

              {expandedMember === member.member_id && (
                <div className="mt-4 pt-4 border-t border-gray-200 grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <p className="text-xs text-gray-500">Total Shares</p>
                    <p className="font-semibold text-gray-900">{member.total_shares}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Total Paid</p>
                    <p className="font-semibold text-gray-900">{formatCurrency(member.total_paid)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Total Borrowed</p>
                    <p className="font-semibold text-gray-900">{formatCurrency(member.total_borrowed)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Total Interest</p>
                    <p className="font-semibold text-gray-900">{formatCurrency(member.total_interest)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Subscription Due</p>
                    <p className="font-semibold text-gray-900">{formatCurrency(member.subscription_due)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Grocery Due</p>
                    <p className="font-semibold text-gray-900">{formatCurrency(member.grocery_due)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Total Due</p>
                    <p className="font-semibold text-red-600">{formatCurrency(member.total_due)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Minimum Due</p>
                    <p className="font-semibold text-orange-600">{formatCurrency(member.minimum_due)}</p>
                  </div>

                  {/* Next Month Payment Breakdown Section */}
                  <div className="col-span-2 md:col-span-4 mt-4 p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                      <TrendingUp size={14} className="text-blue-600" /> Next Month Payment Breakdown
                    </h4>
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4 pt-1">
                      <div className="bg-white p-2.5 rounded-lg border border-slate-100 shadow-sm">
                        <p className="text-[10px] text-slate-400 font-semibold uppercase">Expected Subscription</p>
                        <p className="text-sm font-bold text-slate-800 mt-1">{formatCurrency(member.expected_subscription_due || 0)}</p>
                      </div>
                      <div className="bg-white p-2.5 rounded-lg border border-slate-100 shadow-sm">
                        <p className="text-[10px] text-slate-400 font-semibold uppercase">Required Loan Principal</p>
                        <p className="text-sm font-bold text-slate-800 mt-1">{formatCurrency(member.required_principal_due || 0)}</p>
                      </div>
                      <div className="bg-white p-2.5 rounded-lg border border-slate-100 shadow-sm">
                        <p className="text-[10px] text-slate-400 font-semibold uppercase">Current Loan Interest</p>
                        <p className="text-sm font-bold text-slate-800 mt-1">{formatCurrency(member.required_interest_due || 0)}</p>
                      </div>
                      <div className={`p-2.5 rounded-lg border shadow-sm ${member.penalty_due && member.penalty_due > 0 ? 'bg-red-50 border-red-200' : 'bg-white border-slate-100'}`}>
                        <p className="text-[10px] font-semibold uppercase text-slate-400 flex items-center gap-1">
                          Outstanding Penalties
                          {member.penalty_due && member.penalty_due > 0 ? <AlertTriangle size={10} className="text-red-500 animate-bounce" /> : null}
                        </p>
                        <p className={`text-sm font-bold mt-1 ${member.penalty_due && member.penalty_due > 0 ? 'text-red-600' : 'text-slate-800'}`}>
                          {formatCurrency(member.penalty_due || 0)}
                        </p>
                      </div>
                      <div className="bg-blue-50/50 p-2.5 rounded-lg border border-blue-100 shadow-sm">
                        <p className="text-[10px] text-blue-500 font-bold uppercase">Total Minimum Due</p>
                        <p className="text-sm font-bold text-blue-700 mt-1">{formatCurrency(member.minimum_due)}</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}

          {filteredSummaries.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              No members found for the selected risk level.
            </div>
          )}
        </div>
      </Card>

      <Card title="Risk Distribution Summary">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {([
            { level: 'HIGH' as const, count: highRisk.length, exposure: highRisk.reduce((s, m) => s + m.outstanding_balance, 0), color: 'red' },
            { level: 'MEDIUM' as const, count: mediumRisk.length, exposure: mediumRisk.reduce((s, m) => s + m.outstanding_balance, 0), color: 'yellow' },
            { level: 'LOW' as const, count: lowRisk.length, exposure: lowRisk.reduce((s, m) => s + m.outstanding_balance, 0), color: 'green' },
          ]).map(({ level, count, exposure, color }) => (
            <div key={level} className={`p-4 rounded-lg bg-${color}-50 border border-${color}-200`}>
              <div className="flex items-center justify-between mb-3">
                <span className={`font-bold text-${color}-800 text-lg`}>{level} RISK</span>
                <Badge variant={level === 'HIGH' ? 'danger' : level === 'MEDIUM' ? 'warning' : 'success'}>
                  {count} members
                </Badge>
              </div>
              <p className="text-sm text-gray-600">Total Exposure</p>
              <p className={`text-xl font-bold text-${color}-700`}>{formatCurrency(exposure)}</p>
              <p className="text-xs text-gray-500 mt-1">
                {summaries.length > 0 ? `${((count / summaries.length) * 100).toFixed(0)}% of total members` : '0%'}
              </p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};
