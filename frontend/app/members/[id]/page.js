"use client";

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { fetchMemberById } from '@/lib/api';
import { fetchWithAuth } from '@/lib/auth';
import Skeleton from '@/components/Skeleton';
import SummaryCard from '@/components/SummaryCard';
import EditMemberModal from '@/components/EditMemberModal';

export default function MemberProfilePage() {
    const { id } = useParams();
    const router = useRouter();
    const [member, setMember] = useState(null);
    const [audit, setAudit] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);

    const loadData = async () => {
        try {
            const memberData = await fetchMemberById(id);
            setMember(memberData);

            const auditRes = await fetchWithAuth(`http://localhost:8000/members/${id}/audit/`);
            const auditData = await auditRes.json();
            setAudit(auditData);
        } catch (err) {
            console.error("Failed to load member profile", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, [id]);

    if (loading) {
        return (
            <div className="profile-view">
                <Skeleton width="300px" height="40px" />
                <div style={{ marginTop: '2rem' }}>
                    <Skeleton height="300px" />
                </div>
            </div>
        );
    }

    if (!member) return <div>Member not found</div>;

    return (
        <div className="profile-view">
            <header className="page-header">
                <button onClick={() => router.back()} className="back-btn">← Back to Dashboard</button>
                <div className="header-content">
                    <h1 className="gradient-text">{member.name}</h1>
                    <p className="subtitle">Individual Financial Profile &amp; Audit Trail</p>
                </div>
                <div className="header-actions" style={{ marginLeft: 'auto', display: 'flex', gap: '1rem' }}>
                    <button onClick={() => setIsEditModalOpen(true)} className="edit-btn">
                        ✏️ Edit Profile
                    </button>
                    <button onClick={() => window.print()} className="print-btn">
                        🖨️ Print Report
                    </button>
                </div>
            </header>

            <div className="profile-grid">
                <div className="stats-panel">
                    <div className="kpi-row">
                        <SummaryCard
                            title="Total Due"
                            value={`$${parseFloat(member.total_due).toLocaleString()}`}
                            detail="Includes interest & dues"
                            trend={0}
                            icon="💰"
                        />
                        <SummaryCard
                            title="Risk Rating"
                            value={member.risk_score.toFixed(2)}
                            detail="Weighted score"
                            trend={0}
                            icon="⚠️"
                        />
                    </div>

                    <div className="glass detail-card">
                        <h3>Account Breakdown</h3>
                        <div className="detail-grid">
                            <div className="detail-item">
                                <label>Principal Borrowed</label>
                                <span>${parseFloat(member.borrowed_amount).toLocaleString()}</span>
                            </div>
                            <div className="detail-item">
                                <label>Interest Accrued</label>
                                <span>${parseFloat(member.loan_interest).toLocaleString()}</span>
                            </div>
                            <div className="detail-item">
                                <label>Shares Value</label>
                                <span>${parseFloat(member.paid_amount).toLocaleString()} ({member.shares} shares)</span>
                            </div>
                            <div className="detail-item">
                                <label>Subscription Dues</label>
                                <span>${parseFloat(member.subs_due).toLocaleString()}</span>
                            </div>
                            <div className="detail-item highlight">
                                <label>Next Repayment Due</label>
                                <span className="text-warning">${parseFloat(member.minimum_due).toLocaleString()}</span>
                            </div>
                        </div>
                    </div>

                    <div className="glass audit-panel">
                        <h3>Personal Transaction History</h3>
                        <div className="audit-list">
                            {audit.map(log => (
                                <div key={log.id} className="audit-item">
                                    <div className="audit-meta">
                                        <span className="action-tag">{log.action_type}</span>
                                        <span className="timestamp">{new Date(log.timestamp * 1000).toLocaleString()}</span>
                                    </div>
                                    <p className="audit-desc">{log.description}</p>
                                    {log.amount > 0 && <span className="audit-amount">${parseFloat(log.amount).toLocaleString()}</span>}
                                </div>
                            ))}
                            {audit.length === 0 && <p className="empty-msg">No transactions recorded for this member.</p>}
                        </div>
                    </div>
                </div>
            </div>

            <EditMemberModal
                isOpen={isEditModalOpen}
                onClose={() => setIsEditModalOpen(false)}
                onSuccess={loadData}
                member={member}
            />

            <style jsx global>{`
                .edit-btn {
                    background: rgba(245, 158, 11, 0.15);
                    color: #fbbf24;
                    border: 1px solid rgba(245, 158, 11, 0.35);
                    padding: 0.65rem 1.25rem;
                    border-radius: 10px;
                    font-weight: 600;
                    cursor: pointer;
                    transition: all 0.2s;
                    white-space: nowrap;
                }
                .edit-btn:hover { background: rgba(245, 158, 11, 0.25); }
                .profile-view { animation: slideUp 0.6s cubic-bezier(0.16, 1, 0.3, 1); max-width: 900px; margin: 0 auto; }
                .page-header { margin-bottom: 2.5rem; display: flex; align-items: center; gap: 2rem; }
                .back-btn { background: none; border: 1px solid var(--border); color: #94a3b8; padding: 0.5rem 1rem; border-radius: 8px; cursor: pointer; transition: all 0.2s; }
                .back-btn:hover { color: white; border-color: white; }
                .print-btn {
                    margin-left: auto;
                    background: rgba(99, 102, 241, 0.15);
                    color: #818cf8;
                    border: 1px solid rgba(99, 102, 241, 0.35);
                    padding: 0.65rem 1.25rem;
                    border-radius: 10px;
                    font-weight: 600;
                    cursor: pointer;
                    transition: all 0.2s;
                    white-space: nowrap;
                }
                .print-btn:hover { background: rgba(99, 102, 241, 0.25); }
                .profile-grid { display: flex; flex-direction: column; gap: 1.5rem; }
                .stats-panel { display: flex; flex-direction: column; gap: 1.5rem; }
                .kpi-row { display: flex; gap: 1rem; }
                .detail-card { padding: 1.5rem; }
                .detail-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; margin-top: 1.5rem; }
                .detail-item label { display: block; font-size: 0.75rem; color: #94a3b8; text-transform: uppercase; margin-bottom: 0.25rem; }
                .detail-item span { font-size: 1.125rem; font-weight: 600; color: #f1f5f9; }
                .detail-item.highlight { border-left: 2px solid var(--warning); padding-left: 0.75rem; }
                .text-warning { color: var(--warning) !important; }
                .audit-panel { padding: 1.5rem; display: flex; flex-direction: column; overflow: hidden; }
                .audit-list { margin-top: 1.5rem; display: flex; flex-direction: column; gap: 1rem; }

                .audit-item { padding: 1rem; background: rgba(255, 255, 255, 0.02); border-radius: 12px; border-left: 3px solid var(--accent); position: relative; }
                .audit-meta { display: flex; justify-content: space-between; margin-bottom: 0.5rem; font-size: 0.75rem; }
                .action-tag { font-weight: 700; color: var(--accent); text-transform: uppercase; }
                .timestamp { color: #475569; }
                .audit-desc { font-size: 0.875rem; color: #cbd5e1; }
                .audit-amount { position: absolute; right: 1rem; bottom: 1rem; font-weight: 700; color: var(--success); }
                .empty-msg { text-align: center; color: #64748b; padding: 3rem; }
                h3 { color: #94a3b8; font-size: 0.875rem; text-transform: uppercase; border-bottom: 1px solid var(--border); padding-bottom: 1rem; }

                /* ── Print Styles ─────────────────────────────────── */
                @media print {
                    /* Hide everything outside the profile view */
                    .sidebar, nav, .back-btn, .print-btn { display: none !important; }
                    .main-content { margin: 0 !important; padding: 0 !important; }
                    .layout-container { display: block !important; }

                    /* Reset colors for print */
                    body { background: white !important; color: black !important; }
                    .profile-view { animation: none !important; padding: 1cm; }
                    .glass { background: white !important; border: 1px solid #ddd !important; }

                    /* Print header */
                    .page-header { border-bottom: 2px solid #1e3a5f; margin-bottom: 1.5rem; padding-bottom: 1rem; }
                    .gradient-text { background: none !important; -webkit-text-fill-color: #1e3a5f !important; color: #1e3a5f !important; }
                    .subtitle { color: #555 !important; }

                    /* Detail items */
                    .detail-item label { color: #555 !important; }
                    .detail-item span { color: #000 !important; }
                    h3 { color: #1e3a5f !important; border-bottom-color: #ccc !important; }

                    /* Audit trail */
                    .audit-list { overflow: visible !important; max-height: none !important; }
                    .audit-item { border-left-color: #1e3a5f !important; background: #f9f9f9 !important; break-inside: avoid; }
                    .action-tag { color: #1e3a5f !important; }
                    .timestamp, .audit-desc { color: #333 !important; }
                    .audit-amount { color: #1a7a3e !important; }

                    /* Grid layout for print */
                    .profile-grid { display: grid; grid-template-columns: 1fr 1.5fr; gap: 1rem; }

                    /* Page meta */
                    @page { margin: 1.5cm; size: A4 portrait; }
                }
            `}</style>
        </div>
    );
}
