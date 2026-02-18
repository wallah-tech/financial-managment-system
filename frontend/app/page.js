"use client";

import { useState, useEffect } from 'react';
import SummaryCard from '@/components/SummaryCard';
import MemberTable from '@/components/MemberTable';
import AddMemberModal from '@/components/AddMemberModal';
import EditMemberModal from '@/components/EditMemberModal';
import LoanPaymentModal from '@/components/LoanPaymentModal';
import ActivityFeed from '@/components/ActivityFeed';
import Skeleton from '@/components/Skeleton';
import { fetchMembers, downloadExcelReport, downloadCsvReport } from '@/lib/api';
import { fetchWithAuth } from '@/lib/auth';

export default function Dashboard() {
  const [members, setMembers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);
  const [exportingExcel, setExportingExcel] = useState(false);
  const [exportingCsv, setExportingCsv] = useState(false);
  const [exportError, setExportError] = useState(null);

  const [kpis, setKpis] = useState({
    totalCapital: 0,
    totalBorrowed: 0,
    totalInterest: 0,
    avgRisk: 0,
    totalShares: 0,
    targetValue: 0,
    totalDue: 0
  });

  const loadData = async () => {
    try {
      const data = await fetchMembers();
      setMembers(data);

      const resAudit = await fetchWithAuth('http://localhost:8000/audit/');
      const auditLogs = await resAudit.json();
      setLogs(auditLogs);

      const resSettings = await fetchWithAuth('http://localhost:8000/settings/');
      const settings = await resSettings.json();
      const nextMonthPrice = parseFloat(settings.find(s => s.key === 'NEXT_MONTH_SHARE_PRICE')?.value || '100');

      const capital = data.reduce((acc, m) => acc + parseFloat(m.paid_amount), 0);
      const borrowed = data.reduce((acc, m) => acc + parseFloat(m.borrowed_amount), 0);
      const interest = data.reduce((acc, m) => acc + parseFloat(m.loan_interest), 0);
      const totalDue = data.reduce((acc, m) => acc + parseFloat(m.total_due), 0);
      const totalShares = data.reduce((acc, m) => acc + (m.shares || 0), 0);
      const avgRisk = data.length > 0 ? data.reduce((acc, m) => acc + m.risk_score, 0) / data.length : 0;

      setKpis({
        totalCapital: capital,
        totalBorrowed: borrowed,
        totalInterest: interest,
        avgRisk: avgRisk,
        totalShares: totalShares,
        targetValue: totalShares * nextMonthPrice,
        totalDue: totalDue
      });
    } catch (err) {
      console.error("Dashboard data load error:", err);
    } finally {
      setLoading(false);
    }
  };


  useEffect(() => {
    loadData();
  }, []);

  const handleEdit = (member) => {
    if (member) {
      setSelectedMember(member);
      setIsEditModalOpen(true);
    } else {
      setIsAddModalOpen(true);
    }
  };

  const handleTransaction = (member) => {
    setSelectedMember(member);
    setIsTxModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this member?")) {
      try {
        const BASE_URL = 'http://localhost:8000';
        await fetchWithAuth(`${BASE_URL}/members/${id}`, { method: 'DELETE' });
        loadData();
      } catch (err) {
        alert("Failed to delete member");
      }
    }
  };

  const handleExcelExport = async () => {
    setExportingExcel(true);
    setExportError(null);
    try {
      await downloadExcelReport();
    } catch (err) {
      setExportError('Excel export failed. Please try again.');
    } finally {
      setExportingExcel(false);
    }
  };

  const handleCsvExport = async () => {
    setExportingCsv(true);
    setExportError(null);
    try {
      await downloadCsvReport();
    } catch (err) {
      setExportError('CSV export failed. Please try again.');
    } finally {
      setExportingCsv(false);
    }
  };

  if (loading) {
    return (
      <div className="dashboard loading-state">
        <header className="dashboard-header">
          <div className="header-left">
            <Skeleton width="300px" height="40px" />
            <div style={{ marginTop: '0.5rem' }}><Skeleton width="450px" height="20px" /></div>
          </div>
          <Skeleton width="180px" height="45px" borderRadius="12px" />
        </header>
        <div className="kpi-grid">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="glass" style={{ flex: 1, height: '140px', padding: '1.5rem' }}>
              <Skeleton height="100%" />
            </div>
          ))}
        </div>
        <div className="bottom-grid" style={{ marginTop: '2rem' }}>
          <div className="glass" style={{ padding: '1.5rem', minHeight: '400px' }}>
            <Skeleton height="100%" />
          </div>
          <div className="glass" style={{ padding: '1.5rem', minHeight: '400px' }}>
            <Skeleton height="100%" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div className="header-left">
          <h1 className="gradient-text">Executive Dashboard</h1>
          <p className="subtitle">Real-time Financial Overview &amp; Risk Assessment</p>
        </div>
        <div className="header-actions">
          {exportError && <span className="export-error">{exportError}</span>}
          <button className="export-btn csv-btn" onClick={handleCsvExport} disabled={exportingCsv}>
            {exportingCsv ? '⏳ Exporting...' : '📄 Export CSV'}
          </button>
          <button className="export-btn excel-btn" onClick={handleExcelExport} disabled={exportingExcel}>
            {exportingExcel ? '⏳ Exporting...' : '📊 Export Excel'}
          </button>
          <button className="primary-btn" onClick={() => setIsAddModalOpen(true)}>
            New Member Request
          </button>
        </div>
      </header>

      <div className="kpi-grid">
        <SummaryCard
          title="Total Capital Pool"
          value={`$${kpis.totalCapital.toLocaleString()}`}
          detail="Total shares paid"
          trend={12.5}
          icon="🏦"
        />
        <SummaryCard
          title="Outstanding Debt"
          value={`$${kpis.totalDue.toLocaleString()}`}
          detail="Total principal + interest"
          trend={-2.4}
          icon="💸"
        />
        <SummaryCard
          title="Target Share Value"
          value={`$${kpis.targetValue.toLocaleString()}`}
          detail={`${kpis.totalShares} Shares @ Next Month Price`}
          trend={8.1}
          icon="🎯"
        />
        <SummaryCard
          title="Equity Deficit"
          value={`$${(kpis.targetValue - kpis.totalDue).toLocaleString()}`}
          detail="Target Value - Total Due"
          trend={kpis.targetValue > kpis.totalDue ? -1.2 : 1.2}
          icon="📉"
        />
        <SummaryCard
          title="System Risk"
          value={(kpis.avgRisk).toFixed(2)}
          detail="Weighted average"
          trend={0.5}
          icon="⚠️"
        />
      </div>


      <div className="bottom-grid">
        <div className="table-area">
          <MemberTable
            members={members}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onTransaction={handleTransaction}
          />
        </div>
        <div className="activity-area">
          <ActivityFeed logs={logs} />
        </div>
      </div>

      <AddMemberModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSuccess={loadData}
      />

      <EditMemberModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSuccess={loadData}
        member={selectedMember}
      />

      <LoanPaymentModal
        isOpen={isTxModalOpen}
        onClose={() => setIsTxModalOpen(false)}
        onSuccess={loadData}
        member={selectedMember}
      />

      <style jsx>{`
        .dashboard-header {
          margin-bottom: 2.5rem;
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
        }
        .header-actions {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          flex-wrap: wrap;
        }
        .export-btn {
          padding: 0.65rem 1.1rem;
          border-radius: 10px;
          font-weight: 600;
          font-size: 0.85rem;
          cursor: pointer;
          border: 1px solid;
          transition: all 0.2s;
        }
        .excel-btn {
          background: rgba(34, 197, 94, 0.1);
          color: #22c55e;
          border-color: rgba(34, 197, 94, 0.3);
        }
        .excel-btn:hover:not(:disabled) {
          background: rgba(34, 197, 94, 0.2);
        }
        .csv-btn {
          background: rgba(99, 102, 241, 0.1);
          color: #818cf8;
          border-color: rgba(99, 102, 241, 0.3);
        }
        .csv-btn:hover:not(:disabled) {
          background: rgba(99, 102, 241, 0.2);
        }
        .export-btn:disabled { opacity: 0.6; cursor: not-allowed; }
        .export-error { color: #f87171; font-size: 0.8rem; }
        .subtitle {
          color: #94a3b8;
          font-size: 0.875rem;
          margin-top: 0.5rem;
        }
        .primary-btn {
          background: var(--accent);
          color: white;
          border: none;
          padding: 0.75rem 1.5rem;
          border-radius: 12px;
          font-weight: 600;
          box-shadow: 0 4px 14px var(--accent-glow);
        }
        .kpi-grid {
          display: flex;
          gap: 1.5rem;
          flex-wrap: wrap;
          margin-bottom: 2rem;
        }
        .bottom-grid {
          display: grid;
          grid-template-columns: 2fr 1fr;
          gap: 1.5rem;
          min-height: 500px;
        }
      `}</style>
    </div>
  );
}
