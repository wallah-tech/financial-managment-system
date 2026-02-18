"use client";

import { useState, useEffect } from 'react';
import { fetchWithAuth, getToken } from '@/lib/auth';
import RiskDistribution from '@/components/RiskDistribution';
import SummaryCard from '@/components/SummaryCard';

export default function AnalyticsPage() {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchAnalytics = async () => {
            try {
                const res = await fetchWithAuth('http://localhost:8000/analytics/summary');
                const json = await res.json();
                setData(json);
            } catch (err) {
                console.error("Failed to fetch analytics", err);
            } finally {
                setLoading(false);
            }
        };
        fetchAnalytics();
    }, []);

    const handleExport = () => {
        const token = getToken();
        window.open(`http://localhost:8000/analytics/export/csv?token=${token}`, '_blank');
    };

    if (loading) return <div className="loading">Analyzing Data...</div>;

    return (
        <div className="analytics-view">
            <header className="page-header">
                <div>
                    <h1 className="gradient-text">Financial Analytics</h1>
                    <p className="subtitle">System-wide performance and risk metrics</p>
                </div>
                <button className="export-btn" onClick={handleExport}>
                    📥 Export Financial Report
                </button>
            </header>

            <div className="chart-grid">
                <div className="main-stats">
                    <div className="kpi-row">
                        <SummaryCard
                            title="Yield Performance"
                            value={`$${parseFloat(data.total_interest).toLocaleString()}`}
                            detail="Interest earnings"
                            trend={5.2}
                            icon="📈"
                        />
                        <SummaryCard
                            title="Capital Utilization"
                            value={`${((data.total_borrowed / data.total_capital) * 100).toFixed(1)}%`}
                            detail="Loan-to-Value ratio"
                            trend={-1.5}
                            icon="⚙️"
                        />
                    </div>
                    <RiskDistribution distribution={data.risk_distribution} />
                </div>

                <div className="glass summary-panel">
                    <h3>Health Indicators</h3>
                    <div className="health-stat">
                        <span>Liquidity Depth</span>
                        <div className="progress-bg"><div className="progress-fill" style={{ width: '75%' }}></div></div>
                    </div>
                    <div className="health-stat">
                        <span>Risk Vulnerability</span>
                        <div className="progress-bg"><div className="progress-fill warning" style={{ width: '30%' }}></div></div>
                    </div>
                    <div className="health-stat">
                        <span>Capital Growth</span>
                        <div className="progress-bg"><div className="progress-fill success" style={{ width: '85%' }}></div></div>
                    </div>
                </div>
            </div>

            <style jsx>{`
        .page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 2.5rem; }
        .export-btn { 
          background: rgba(255, 255, 255, 0.05); 
          color: white; 
          border: 1px solid var(--border); 
          padding: 0.75rem 1.5rem; 
          border-radius: 12px; 
          font-weight: 600; 
          transition: all 0.2s;
        }
        .export-btn:hover { background: var(--border); }
        .chart-grid { display: grid; grid-template-columns: 2fr 1fr; gap: 1.5rem; }
        .kpi-row { display: flex; gap: 1.5rem; margin-bottom: 1.5rem; }
        .summary-panel { padding: 1.5rem; }
        h3 { color: #94a3b8; font-size: 0.875rem; text-transform: uppercase; margin-bottom: 2rem; }
        .health-stat { margin-bottom: 1.5rem; }
        .health-stat span { display: block; font-size: 0.8125rem; color: #94a3b8; margin-bottom: 0.5rem; }
        .progress-bg { height: 6px; background: rgba(255, 255, 255, 0.05); border-radius: 3px; }
        .progress-fill { height: 100%; width: 0; background: var(--accent); border-radius: 3px; transition: width 1s ease; }
        .progress-fill.warning { background: var(--warning); }
        .progress-fill.success { background: var(--success); }
        .loading { display: flex; align-items: center; justify-content: center; height: 60vh; color: var(--accent); font-weight: 600; }
      `}</style>
        </div>
    );
}
