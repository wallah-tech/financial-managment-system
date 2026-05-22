import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import {
  MemberFinancialSummary,
  LoanRegisterEntry,
  ShareOwnershipEntry,
  OutstandingDuesEntry,
  Member,
} from '../types';
import { FileText, Download, RefreshCw, TrendingUp, Users, AlertTriangle, DollarSign, Filter } from 'lucide-react';

// ─── helpers ────────────────────────────────────────────────────────────────
const fmt = (n: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);

const fmtNum = (n: number) =>
  new Intl.NumberFormat('en-US').format(n);

const today = () => new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

// ─── Status badges ───────────────────────────────────────────────────────────
const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const colors: Record<string, string> = {
    active: 'bg-emerald-100 text-emerald-800',
    approved: 'bg-blue-100 text-blue-800',
    completed: 'bg-gray-100 text-gray-700',
    defaulted: 'bg-red-100 text-red-800',
    pending: 'bg-yellow-100 text-yellow-800',
    inactive: 'bg-gray-100 text-gray-500',
    suspended: 'bg-orange-100 text-orange-800',
    LOW: 'bg-emerald-100 text-emerald-800',
    MEDIUM: 'bg-yellow-100 text-yellow-800',
    HIGH: 'bg-red-100 text-red-800',
  };
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${colors[status] ?? 'bg-gray-100 text-gray-600'}`}>
      {status}
    </span>
  );
};

// ─── REPORT TYPE DEFINITIONS ─────────────────────────────────────────────────
type ReportType = 'member_summary' | 'loan_register' | 'share_ownership' | 'outstanding_dues';

const REPORT_OPTIONS: { value: ReportType; label: string; icon: React.FC<any> }[] = [
  { value: 'member_summary', label: 'Member Financial Summary', icon: Users },
  { value: 'loan_register', label: 'Loan Register', icon: DollarSign },
  { value: 'share_ownership', label: 'Share Ownership Report', icon: TrendingUp },
  { value: 'outstanding_dues', label: 'Outstanding Dues Report', icon: AlertTriangle },
];

// ─── EXPORT UTILITIES ─────────────────────────────────────────────────────────
function exportToExcel(headers: string[], rows: (string | number)[][], filename: string) {
  import('xlsx').then(XLSX => {
    const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Report');
    XLSX.writeFile(wb, `${filename}.xlsx`);
  });
}

function exportToPDF(
  title: string,
  headers: string[],
  rows: (string | number)[][],
  filename: string,
  tenantName: string,
) {
  import('jspdf').then(({ jsPDF }) => {
    import('jspdf-autotable').then((module) => {
      const autoTable = module.default || module;
      const doc = new jsPDF({ orientation: 'landscape' });

      // Header band
      doc.setFillColor(15, 23, 42);
      doc.rect(0, 0, doc.internal.pageSize.getWidth(), 22, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text(title, 14, 12);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.text(`Group: ${tenantName}   |   Generated: ${today()}`, 14, 19);

      // Table
      (autoTable as any)(doc, {
        head: [headers],
        body: rows,
        startY: 27,
        styles: { fontSize: 8, cellPadding: 3 },
        headStyles: { fillColor: [30, 64, 175], textColor: 255, fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [241, 245, 249] },
        margin: { left: 14, right: 14 },
      });

      // Footer
      const pageCount = doc.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(120);
        doc.text(
          `Page ${i} of ${pageCount}  |  Tendy Financial Management System`,
          14,
          doc.internal.pageSize.getHeight() - 8,
        );
      }

      doc.save(`${filename}.pdf`);
    });
  });
}

// ─── MAIN COMPONENT ──────────────────────────────────────────────────────────
export const Reports: React.FC = () => {
  const { tenant } = useAuth();
  const [reportType, setReportType] = useState<ReportType>('member_summary');
  const [memberFilter, setMemberFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Data states
  const [memberSummaries, setMemberSummaries] = useState<MemberFinancialSummary[]>([]);
  const [loanRegister, setLoanRegister] = useState<LoanRegisterEntry[]>([]);
  const [shareOwnership, setShareOwnership] = useState<ShareOwnershipEntry[]>([]);
  const [outstandingDues, setOutstandingDues] = useState<OutstandingDuesEntry[]>([]);
  const [members, setMembers] = useState<Member[]>([]);

  const tenantId = tenant?.id;
  const tenantName = tenant?.name ?? 'All Groups';

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [summaries, loans, shares, dues, membersData] = await Promise.all([
        api.dashboard.getMemberSummaries(tenantId),
        api.reports.getLoanRegister(tenantId),
        api.reports.getShareOwnership(tenantId),
        api.reports.getOutstandingDues(tenantId),
        api.members.getAll(tenantId),
      ]);
      setMemberSummaries(summaries);
      setLoanRegister(loans);
      setShareOwnership(shares);
      setOutstandingDues(dues);
      setMembers(membersData);
    } catch (e: any) {
      setError(e.message ?? 'Failed to load report data');
    } finally {
      setIsLoading(false);
    }
  }, [tenantId]);

  useEffect(() => { loadData(); }, [loadData]);

  // ── Filtered datasets ──
  const filteredSummaries = memberSummaries.filter(s =>
    (!memberFilter || s.member_id === memberFilter) &&
    (!statusFilter || s.risk_level === statusFilter)
  );

  const filteredLoans = loanRegister.filter(l =>
    (!memberFilter || l.member_id === memberFilter) &&
    (!statusFilter || l.status === statusFilter)
  );

  const filteredShares = shareOwnership.filter(s =>
    !memberFilter || s.member_id === memberFilter
  );

  const filteredDues = outstandingDues.filter(d =>
    (!memberFilter || d.member_id === memberFilter) &&
    (!statusFilter || d.status === statusFilter)
  );

  // ── Export handlers ──
  const currentLabel = REPORT_OPTIONS.find(r => r.value === reportType)?.label ?? 'Report';
  const fileBase = `${currentLabel.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}`;

  const getExportData = (): { headers: string[]; rows: (string | number)[][] } => {
    switch (reportType) {
      case 'member_summary':
        return {
          headers: ['#', 'Member', 'Member No.', 'Total Shares (USD)', 'Total Paid (USD)', 'Total Borrowed (USD)', 'Outstanding (USD)', 'Subscription Due (USD)', 'Grocery Due (USD)', 'Min Due (USD)', 'Total Due (USD)', 'Risk'],
          rows: filteredSummaries.map((s, i) => [
            i + 1, s.member_name, s.member_number ?? '', s.total_shares, s.total_paid,
            s.total_borrowed, s.outstanding_balance, s.subscription_due,
            s.grocery_due, s.minimum_due, s.total_due, s.risk_level,
          ]),
        };
      case 'loan_register':
        return {
          headers: ['#', 'Member', 'Member No.', 'Principal (USD)', 'Interest Rate (%)', 'Interest (USD)', 'Total Repayable (USD)', 'Total Repaid (USD)', 'Outstanding (USD)', 'Issue Date', 'Due Date', 'Status'],
          rows: filteredLoans.map((l, i) => [
            i + 1, l.member_name, l.member_number, l.principal_amount, l.interest_rate,
            l.interest_amount, l.total_repayable, l.total_repaid, l.outstanding_balance,
            l.issue_date, l.due_date, l.status,
          ]),
        };
      case 'share_ownership':
        return {
          headers: ['#', 'Member', 'Member No.', 'Total Shares', 'Total Paid (USD)', 'Balance CF (USD)', 'Interest on Balance (USD)', 'Transactions'],
          rows: filteredShares.map((s, i) => [
            i + 1, s.member_name, s.member_number, s.total_shares, s.total_amount_paid,
            s.total_balance_cf, s.total_interest_on_balance, s.transaction_count,
          ]),
        };
      case 'outstanding_dues':
        return {
          headers: ['#', 'Member', 'Member No.', 'Subscription Due (USD)', 'Grocery Due (USD)', 'Loan Outstanding (USD)', 'Total Due (USD)', 'Status'],
          rows: filteredDues.map((d, i) => [
            i + 1, d.member_name, d.member_number, d.subscription_balance,
            d.grocery_balance, d.loan_outstanding, d.total_due, d.status,
          ]),
        };
    }
  };

  const handleExportExcel = () => {
    const { headers, rows } = getExportData();
    exportToExcel(headers, rows, fileBase);
  };

  const handleExportPDF = () => {
    const { headers, rows } = getExportData();
    exportToPDF(currentLabel, headers, rows, fileBase, tenantName);
  };

  // ── Summary stats per report ──
  const summaryStats = () => {
    switch (reportType) {
      case 'member_summary':
        return [
          { label: 'Total Members', value: fmtNum(filteredSummaries.length), color: 'text-blue-600' },
          { label: 'Total Capital', value: fmt(filteredSummaries.reduce((a, s) => a + s.total_paid, 0)), color: 'text-emerald-600' },
          { label: 'Total Outstanding', value: fmt(filteredSummaries.reduce((a, s) => a + s.outstanding_balance, 0)), color: 'text-red-600' },
          { label: 'High Risk Members', value: fmtNum(filteredSummaries.filter(s => s.risk_level === 'HIGH').length), color: 'text-orange-600' },
        ];
      case 'loan_register':
        return [
          { label: 'Total Loans', value: fmtNum(filteredLoans.length), color: 'text-blue-600' },
          { label: 'Total Principal', value: fmt(filteredLoans.reduce((a, l) => a + l.principal_amount, 0)), color: 'text-indigo-600' },
          { label: 'Total Repaid', value: fmt(filteredLoans.reduce((a, l) => a + l.total_repaid, 0)), color: 'text-emerald-600' },
          { label: 'Total Outstanding', value: fmt(filteredLoans.reduce((a, l) => a + l.outstanding_balance, 0)), color: 'text-red-600' },
        ];
      case 'share_ownership':
        return [
          { label: 'Members with Shares', value: fmtNum(filteredShares.length), color: 'text-blue-600' },
          { label: 'Total Shares', value: fmtNum(filteredShares.reduce((a, s) => a + s.total_shares, 0)), color: 'text-indigo-600' },
          { label: 'Total Invested', value: fmt(filteredShares.reduce((a, s) => a + s.total_amount_paid, 0)), color: 'text-emerald-600' },
          { label: 'Total Balance CF', value: fmt(filteredShares.reduce((a, s) => a + s.total_balance_cf, 0)), color: 'text-orange-600' },
        ];
      case 'outstanding_dues':
        return [
          { label: 'Members with Dues', value: fmtNum(filteredDues.length), color: 'text-blue-600' },
          { label: 'Subscription Dues', value: fmt(filteredDues.reduce((a, d) => a + d.subscription_balance, 0)), color: 'text-orange-600' },
          { label: 'Grocery Dues', value: fmt(filteredDues.reduce((a, d) => a + d.grocery_balance, 0)), color: 'text-yellow-600' },
          { label: 'Loan Outstanding', value: fmt(filteredDues.reduce((a, d) => a + d.loan_outstanding, 0)), color: 'text-red-600' },
        ];
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 space-y-4">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-gray-500 font-medium">Loading reports…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-64 space-y-4">
        <AlertTriangle className="w-12 h-12 text-red-500" />
        <p className="text-red-600 font-semibold">{error}</p>
        <button onClick={loadData} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition">
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Financial Reports</h1>
          <p className="text-gray-500 mt-1 text-sm">
            {tenantName} &nbsp;·&nbsp; Generated {today()}
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={loadData}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-sm font-medium transition shadow-sm"
          >
            <RefreshCw size={16} /> Refresh
          </button>
          <button
            onClick={handleExportExcel}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-emerald-500 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-sm font-medium transition shadow-sm"
          >
            <Download size={16} /> Export Excel
          </button>
          <button
            onClick={handleExportPDF}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium transition shadow-sm"
          >
            <FileText size={16} /> Export PDF
          </button>
        </div>
      </div>

      {/* ── Report Type Tabs ── */}
      <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-0">
        {REPORT_OPTIONS.map(opt => {
          const Icon = opt.icon;
          const active = reportType === opt.value;
          return (
            <button
              key={opt.value}
              onClick={() => { setReportType(opt.value); setMemberFilter(''); setStatusFilter(''); }}
              className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-all ${
                active
                  ? 'border-blue-600 text-blue-700 bg-blue-50'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              <Icon size={15} />
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* ── Filters ── */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
        <div className="flex items-center gap-2 mb-3 text-gray-600">
          <Filter size={15} />
          <span className="text-sm font-semibold">Filters</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Filter by Member</label>
            <select
              value={memberFilter}
              onChange={e => setMemberFilter(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Members</option>
              {members.map(m => (
                <option key={m.id} value={m.id}>{m.full_name} ({m.member_number})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">
              {reportType === 'member_summary' ? 'Filter by Risk Level' :
               reportType === 'loan_register' ? 'Filter by Loan Status' :
               reportType === 'outstanding_dues' ? 'Filter by Member Status' : 'Filter'}
            </label>
            {reportType === 'share_ownership' ? (
              <div className="h-9 flex items-center text-xs text-gray-400 italic">No status filter for this report</div>
            ) : (
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All</option>
                {reportType === 'member_summary' && ['LOW', 'MEDIUM', 'HIGH'].map(v => <option key={v} value={v}>{v} Risk</option>)}
                {reportType === 'loan_register' && ['pending', 'approved', 'active', 'completed', 'defaulted'].map(v => <option key={v} value={v}>{v.charAt(0).toUpperCase() + v.slice(1)}</option>)}
                {reportType === 'outstanding_dues' && ['active', 'inactive', 'suspended'].map(v => <option key={v} value={v}>{v.charAt(0).toUpperCase() + v.slice(1)}</option>)}
              </select>
            )}
          </div>
        </div>
      </div>

      {/* ── Summary Cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {summaryStats().map((stat, i) => (
          <div key={i} className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">{stat.label}</p>
            <p className={`text-xl font-bold mt-1 ${stat.color}`}>{stat.value}</p>
          </div>
        ))}
      </div>

      {/* ── Tables ── */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="font-semibold text-gray-800">{currentLabel}</h2>
          <span className="text-xs text-gray-400 font-medium">
            {reportType === 'member_summary' && `${filteredSummaries.length} records`}
            {reportType === 'loan_register' && `${filteredLoans.length} records`}
            {reportType === 'share_ownership' && `${filteredShares.length} records`}
            {reportType === 'outstanding_dues' && `${filteredDues.length} records`}
          </span>
        </div>
        <div className="overflow-x-auto">

          {/* Member Summary Table */}
          {reportType === 'member_summary' && (
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                <tr>
                  {['#', 'Member', 'Member No.', 'Total Shares', 'Total Paid', 'Total Borrowed', 'Outstanding', 'Sub Due', 'Grocery Due', 'Min Due', 'Total Due', 'Risk'].map(h => (
                    <th key={h} className="px-4 py-3 text-left font-semibold whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredSummaries.length === 0 ? (
                  <tr><td colSpan={12} className="px-4 py-10 text-center text-gray-400">No data available</td></tr>
                ) : filteredSummaries.map((s, i) => (
                  <tr key={s.member_id} className="hover:bg-blue-50 transition-colors">
                    <td className="px-4 py-3 text-gray-400">{i + 1}</td>
                    <td className="px-4 py-3 font-medium text-gray-900 whitespace-nowrap">{s.member_name}</td>
                    <td className="px-4 py-3 text-gray-500">{s.member_number ?? '—'}</td>
                    <td className="px-4 py-3">{fmtNum(s.total_shares)}</td>
                    <td className="px-4 py-3 text-emerald-700 font-medium">{fmt(s.total_paid)}</td>
                    <td className="px-4 py-3">{fmt(s.total_borrowed)}</td>
                    <td className="px-4 py-3 text-red-600 font-medium">{fmt(s.outstanding_balance)}</td>
                    <td className="px-4 py-3">{fmt(s.subscription_due)}</td>
                    <td className="px-4 py-3">{fmt(s.grocery_due)}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="font-semibold text-gray-900">{fmt(s.minimum_due)}</div>
                      {s.minimum_due > 0 && (
                        <div className="text-[10px] text-gray-500 mt-0.5 leading-tight space-y-0.5">
                          {s.expected_subscription_due ? <div>Sub: {fmt(s.expected_subscription_due)}</div> : null}
                          {s.required_principal_due ? <div>Prin: {fmt(s.required_principal_due)}</div> : null}
                          {s.required_interest_due ? <div>Int: {fmt(s.required_interest_due)}</div> : null}
                          {s.penalty_due ? <div className="text-red-500 font-semibold flex items-center gap-0.5">Pen: {fmt(s.penalty_due)}</div> : null}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 font-semibold">{fmt(s.total_due)}</td>
                    <td className="px-4 py-3"><StatusBadge status={s.risk_level} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {/* Loan Register Table */}
          {reportType === 'loan_register' && (
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                <tr>
                  {['#', 'Member', 'Member No.', 'Principal', 'Rate', 'Interest', 'Total Repayable', 'Repaid', 'Outstanding', 'Issue Date', 'Due Date', 'Status'].map(h => (
                    <th key={h} className="px-4 py-3 text-left font-semibold whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredLoans.length === 0 ? (
                  <tr><td colSpan={12} className="px-4 py-10 text-center text-gray-400">No loan records found</td></tr>
                ) : filteredLoans.map((l, i) => (
                  <tr key={l.loan_id} className="hover:bg-blue-50 transition-colors">
                    <td className="px-4 py-3 text-gray-400">{i + 1}</td>
                    <td className="px-4 py-3 font-medium text-gray-900 whitespace-nowrap">{l.member_name}</td>
                    <td className="px-4 py-3 text-gray-500">{l.member_number}</td>
                    <td className="px-4 py-3 font-semibold">{fmt(l.principal_amount)}</td>
                    <td className="px-4 py-3">{l.interest_rate}%</td>
                    <td className="px-4 py-3">{fmt(l.interest_amount)}</td>
                    <td className="px-4 py-3">{fmt(l.total_repayable)}</td>
                    <td className="px-4 py-3 text-emerald-700 font-medium">{fmt(l.total_repaid)}</td>
                    <td className="px-4 py-3 text-red-600 font-medium">{fmt(l.outstanding_balance)}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{l.issue_date}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{l.due_date}</td>
                    <td className="px-4 py-3"><StatusBadge status={l.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {/* Share Ownership Table */}
          {reportType === 'share_ownership' && (
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                <tr>
                  {['#', 'Member', 'Member No.', 'Total Shares', 'Total Invested', 'Balance CF', 'Interest on Balance', 'Transactions'].map(h => (
                    <th key={h} className="px-4 py-3 text-left font-semibold whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredShares.length === 0 ? (
                  <tr><td colSpan={8} className="px-4 py-10 text-center text-gray-400">No share records found</td></tr>
                ) : filteredShares.map((s, i) => (
                  <tr key={s.member_id} className="hover:bg-blue-50 transition-colors">
                    <td className="px-4 py-3 text-gray-400">{i + 1}</td>
                    <td className="px-4 py-3 font-medium text-gray-900 whitespace-nowrap">{s.member_name}</td>
                    <td className="px-4 py-3 text-gray-500">{s.member_number}</td>
                    <td className="px-4 py-3 font-bold text-indigo-700">{fmtNum(s.total_shares)}</td>
                    <td className="px-4 py-3 text-emerald-700 font-medium">{fmt(s.total_amount_paid)}</td>
                    <td className="px-4 py-3">{fmt(s.total_balance_cf)}</td>
                    <td className="px-4 py-3">{fmt(s.total_interest_on_balance)}</td>
                    <td className="px-4 py-3">
                      <span className="bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full text-xs font-semibold">
                        {s.transaction_count}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {/* Outstanding Dues Table */}
          {reportType === 'outstanding_dues' && (
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                <tr>
                  {['#', 'Member', 'Member No.', 'Subscription Due', 'Grocery Due', 'Loan Outstanding', 'Total Due', 'Status'].map(h => (
                    <th key={h} className="px-4 py-3 text-left font-semibold whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredDues.length === 0 ? (
                  <tr><td colSpan={8} className="px-4 py-10 text-center text-gray-400">No outstanding dues found 🎉</td></tr>
                ) : filteredDues.map((d, i) => (
                  <tr key={d.member_id} className="hover:bg-red-50 transition-colors">
                    <td className="px-4 py-3 text-gray-400">{i + 1}</td>
                    <td className="px-4 py-3 font-medium text-gray-900 whitespace-nowrap">{d.member_name}</td>
                    <td className="px-4 py-3 text-gray-500">{d.member_number}</td>
                    <td className="px-4 py-3 text-orange-600 font-medium">{fmt(d.subscription_balance)}</td>
                    <td className="px-4 py-3 text-yellow-600 font-medium">{fmt(d.grocery_balance)}</td>
                    <td className="px-4 py-3 text-red-600 font-medium">{fmt(d.loan_outstanding)}</td>
                    <td className="px-4 py-3 font-bold text-red-700 text-base">{fmt(d.total_due)}</td>
                    <td className="px-4 py-3"><StatusBadge status={d.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

        </div>
      </div>
    </div>
  );
};
