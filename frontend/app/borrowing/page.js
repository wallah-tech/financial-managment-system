"use client";

import { useState, useEffect } from 'react';
import SummaryCard from '@/components/SummaryCard';
import { fetchMembers } from '@/lib/api';

export default function BorrowingPage() {
    const [members, setMembers] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const load = async () => {
            const data = await fetchMembers();
            setMembers(data);
            setLoading(false);
        };
        load();
    }, []);

    const activeLoans = members.filter(m => parseFloat(m.borrowed_amount) > 0);
    const totalDebt = activeLoans.reduce((acc, m) => acc + parseFloat(m.total_due), 0);
    const criticalMembers = activeLoans.filter(m => m.risk_score > 0.7).length;

    if (loading) return <div className="loading">Syncing Financial Ledger...</div>;

    return (
        <div className="borrowing-view">
            <header className="page-header">
                <div>
                    <h1 className="gradient-text">Loan Portfolio</h1>
                    <p className="subtitle">Comprehensive debt management and recovery tracking</p>
                </div>
            </header>

            <div className="glass rule-banner">
                <div className="rule-icon">💡</div>
                <div className="rule-content">
                    <h4>Minimum Due Policy</h4>
                    <p>
                        For loans <strong>below $500</strong>, the full principal + interest is due the following month.
                        For loans <strong>$500 and above</strong>, at least <strong>1/3 of the principal</strong> + interest is required.
                    </p>
                </div>
            </div>

            <div className="kpi-row">
                <SummaryCard
                    title="Portfolio Debt"
                    value={`$${totalDebt.toLocaleString()}`}
                    detail={`${activeLoans.length} active debtors`}
                    trend={1.2}
                    icon="💳"
                />
                <SummaryCard
                    title="Critical Exposures"
                    value={criticalMembers}
                    detail="High risk accounts"
                    trend={-5.0}
                    icon="🚨"
                />
            </div>

            <div className="glass table-card">
                <h3>Active Loan Ledger</h3>
                <table className="fm-table">
                    <thead>
                        <tr>
                            <th>Debtor</th>
                            <th>Principal</th>
                            <th>Interest</th>
                            <th>Total Due</th>
                            <th>Min Due</th>
                            <th>Risk</th>
                        </tr>
                    </thead>
                    <tbody>
                        {activeLoans.map(m => (
                            <tr key={m.id}>
                                <td className="font-bold">{m.name}</td>
                                <td className="text-accent">${parseFloat(m.borrowed_amount).toLocaleString()}</td>
                                <td>${parseFloat(m.loan_interest).toLocaleString()}</td>
                                <td className="font-bold">${parseFloat(m.total_due).toLocaleString()}</td>
                                <td className="text-warning">${parseFloat(m.minimum_due).toLocaleString()}</td>
                                <td>
                                    <div className="risk-meter">
                                        <div
                                            className="risk-bar"
                                            style={{
                                                width: `${Math.min(100, m.risk_score * 100)}%`,
                                                background: m.risk_score > 0.7 ? 'var(--danger)' : m.risk_score > 0.4 ? 'var(--warning)' : 'var(--success)'
                                            }}
                                        ></div>
                                    </div>
                                </td>
                            </tr>
                        ))}
                        {activeLoans.length === 0 && (
                            <tr>
                                <td colSpan="6" style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>
                                    No active loans found in the system.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            <style jsx>{`
        .borrowing-view { animation: slideUp 0.6s cubic-bezier(0.16, 1, 0.3, 1); }
        .page-header { margin-bottom: 2rem; }
        .rule-banner {
          display: flex; gap: 1rem; padding: 1.25rem; margin-bottom: 2rem;
          border-left: 4px solid var(--accent); background: rgba(99, 102, 241, 0.05);
        }
        .rule-icon { font-size: 1.5rem; }
        .rule-content h4 { font-size: 0.8125rem; color: var(--accent); text-transform: uppercase; margin-bottom: 0.25rem; }
        .rule-content p { font-size: 0.875rem; color: #94a3b8; margin: 0; line-height: 1.5; }
        .rule-content strong { color: #f1f5f9; }
        
        .kpi-row { display: flex; gap: 1.5rem; margin-bottom: 1.5rem; }
        .table-card { padding: 1.5rem; }
        h3 { color: #94a3b8; font-size: 0.875rem; text-transform: uppercase; margin-bottom: 2rem; }
        .loading { display: flex; align-items: center; justify-content: center; height: 60vh; color: var(--accent); font-weight: 600; }

      `}</style>
        </div>
    );
}
