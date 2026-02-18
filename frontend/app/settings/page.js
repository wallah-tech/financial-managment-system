"use client";

import { useState, useEffect } from 'react';
import { fetchWithAuth } from '@/lib/auth';

export default function SettingsPage() {
    const [settings, setSettings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        fetchSettings();
    }, []);

    const fetchSettings = async () => {
        try {
            const res = await fetchWithAuth('http://localhost:8000/settings/');
            const data = await res.json();
            setSettings(data);
        } catch (err) {
            console.error("Failed to fetch settings", err);
        } finally {
            setLoading(false);
        }
    };

    const handleUpdate = async (key, newValue) => {
        setSaving(true);
        try {
            await fetchWithAuth(`http://localhost:8000/settings/${key}?value=${newValue}`, {
                method: 'PUT'
            });
            fetchSettings();
        } catch (err) {
            alert("Failed to update setting");
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <div className="loading">Initializing System Configuration...</div>;

    return (
        <div className="settings-view">
            <header className="page-header">
                <div>
                    <h1 className="gradient-text">System Configuration</h1>
                    <p className="subtitle">Manage financial parameters and global variables</p>
                </div>
            </header>

            <div className="settings-grid">
                <div className="glass settings-card">
                    <h3>Financial Variables</h3>
                    <p className="section-desc">These values directly impact system-wide interest and risk calculations.</p>

                    <div className="setting-list">
                        {settings.map((s) => (
                            <div key={s.key} className="setting-item">
                                <div className="setting-info">
                                    <label>{s.key.replace(/_/g, ' ')}</label>
                                    <span>{s.description}</span>
                                </div>
                                <div className="setting-action">
                                    <input
                                        type="text"
                                        defaultValue={s.value}
                                        onBlur={(e) => {
                                            if (e.target.value !== s.value) handleUpdate(s.key, e.target.value);
                                        }}
                                        disabled={saving}
                                    />
                                    <div className="unit">{s.key.includes('PERCENTAGE') ? '%' : ''}</div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="glass info-panel">
                    <h3>Information</h3>
                    <div className="info-blob">
                        <strong>Real-time Impact</strong>
                        <p>Changes to these parameters will immediately affect all future calculations. Existing member balances remain unchanged until their next transaction triggers a recalculation.</p>
                    </div>
                    <div className="info-blob">
                        <strong>Warning</strong>
                        <p>Ensure values are entered in the correct decimal format (e.g., 0.15 for 15%). Incorrect values may lead to unstable financial reporting.</p>
                    </div>
                </div>
            </div>

            <style jsx>{`
        .settings-view { animation: slideUp 0.6s cubic-bezier(0.16, 1, 0.3, 1); }
        .page-header { margin-bottom: 2.5rem; }
        .settings-grid { display: grid; grid-template-columns: 2fr 1fr; gap: 1.5rem; }
        .settings-card { padding: 2rem; }
        .info-panel { padding: 2rem; }
        h3 { color: var(--accent); font-size: 1.125rem; margin-bottom: 1rem; }
        .section-desc { color: #64748b; font-size: 0.875rem; margin-bottom: 2.5rem; }
        .setting-list { display: flex; flex-direction: column; gap: 2rem; }
        .setting-item { 
          display: flex; 
          justify-content: space-between; 
          align-items: center; 
          padding-bottom: 1.5rem; 
          border-bottom: 1px solid var(--border);
        }
        .setting-info { display: flex; flex-direction: column; gap: 0.25rem; }
        .setting-info label { font-weight: 600; text-transform: uppercase; font-size: 0.75rem; color: #94a3b8; }
        .setting-info span { font-size: 0.875rem; color: #f1f5f9; }
        .setting-action { display: flex; align-items: center; gap: 0.5rem; position: relative; }
        input { 
          background: rgba(255, 255, 255, 0.05); 
          border: 1px solid var(--border); 
          color: white; 
          padding: 0.5rem 1rem; 
          border-radius: 8px; 
          width: 100px; 
          text-align: right;
          font-family: monospace;
          font-weight: 700;
        }
        input:focus { border-color: var(--accent); outline: none; }
        .unit { color: #64748b; font-size: 0.875rem; width: 1.5rem; }
        .info-blob { margin-bottom: 2rem; }
        .info-blob strong { display: block; color: #94a3b8; font-size: 0.75rem; text-transform: uppercase; margin-bottom: 0.5rem; }
        .info-blob p { color: #64748b; font-size: 0.875rem; line-height: 1.6; }
        .loading { display: flex; align-items: center; justify-content: center; height: 60vh; color: var(--accent); font-weight: 600; }
      `}</style>
        </div>
    );
}
