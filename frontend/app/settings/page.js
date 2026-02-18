"use client";

import { useState, useEffect } from 'react';
import { fetchWithAuth } from '@/lib/auth';
import { useRouter } from 'next/navigation';

export default function SettingsPage() {
    const router = useRouter();
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState(false);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(null);

    const [formData, setFormData] = useState({
        username: '',
        full_name: '',
        password: '',
        confirm_password: ''
    });

    useEffect(() => {
        const loadUser = async () => {
            try {
                const res = await fetchWithAuth('http://localhost:8000/auth/me');
                if (res.ok) {
                    const data = await res.json();
                    setUser(data);
                    setFormData(prev => ({
                        ...prev,
                        username: data.username,
                        full_name: data.full_name
                    }));
                }
            } catch (err) {
                console.error("Failed to load user info", err);
            } finally {
                setLoading(false);
            }
        };
        loadUser();
    }, []);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        setSuccess(null);

        if (formData.password && formData.password !== formData.confirm_password) {
            setError("Passwords do not match");
            return;
        }

        setUpdating(true);
        try {
            const updatePayload = {
                username: formData.username,
                full_name: formData.full_name
            };
            if (formData.password) {
                updatePayload.password = formData.password;
            }

            const res = await fetchWithAuth('http://localhost:8000/auth/me', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(updatePayload)
            });

            if (res.ok) {
                setSuccess("Profile updated successfully!");
                // If username changed, we might need a logout or token refresh
                if (user.username !== formData.username) {
                    setSuccess("Username updated! Please log in again.");
                    setTimeout(() => {
                        localStorage.removeItem('token');
                        router.push('/login');
                    }, 2000);
                }
                setFormData(prev => ({ ...prev, password: '', confirm_password: '' }));
            } else {
                const data = await res.json();
                setError(data.detail || "Update failed");
            }
        } catch (err) {
            setError("Connection error");
        } finally {
            setUpdating(false);
        }
    };

    if (loading) return <div className="p-8">Loading settings...</div>;

    return (
        <div className="settings-container">
            <header className="page-header">
                <div>
                    <h1 className="gradient-text">Account Settings</h1>
                    <p className="subtitle">Manage your profile and security credentials</p>
                </div>
            </header>

            <div className="settings-grid">
                <div className="glass settings-card">
                    <h3>Profile Information</h3>
                    <form onSubmit={handleSubmit} className="settings-form">
                        <div className="form-group">
                            <label>Username</label>
                            <input
                                name="username"
                                type="text"
                                value={formData.username}
                                onChange={handleChange}
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label>Full Name</label>
                            <input
                                name="full_name"
                                type="text"
                                value={formData.full_name}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <hr className="divider" />

                        <h3>Change Password</h3>
                        <p className="hint">Leave blank to keep current password</p>

                        <div className="form-group">
                            <label>New Password</label>
                            <input
                                name="password"
                                type="password"
                                value={formData.password}
                                onChange={handleChange}
                            />
                        </div>
                        <div className="form-group">
                            <label>Confirm New Password</label>
                            <input
                                name="confirm_password"
                                type="password"
                                value={formData.confirm_password}
                                onChange={handleChange}
                            />
                        </div>

                        {error && <div className="error-box">{error}</div>}
                        {success && <div className="success-box">{success}</div>}

                        <button type="submit" className="save-btn" disabled={updating}>
                            {updating ? 'Saving...' : 'Save Changes'}
                        </button>
                    </form>
                </div>

                <div className="glass info-card">
                    <h3>Security Notice</h3>
                    <ul className="security-list">
                        <li>Username changes will require a new login.</li>
                        <li>Use a strong password with at least 8 characters.</li>
                        <li>Session tokens expire after 8 hours of inactivity.</li>
                    </ul>
                </div>
            </div>

            <style jsx>{`
                .settings-container { animation: slideUp 0.6s cubic-bezier(0.16, 1, 0.3, 1); max-width: 1000px; }
                .settings-grid { display: grid; grid-template-columns: 2fr 1fr; gap: 2rem; margin-top: 2rem; }
                .settings-card, .info-card { padding: 2rem; }
                h3 { margin-bottom: 1.5rem; color: #fff; }
                .settings-form { display: flex; flex-direction: column; gap: 1.25rem; }
                .form-group { display: flex; flex-direction: column; gap: 0.5rem; }
                .form-group label { font-size: 0.75rem; color: #94a3b8; text-transform: uppercase; font-weight: 600; }
                .form-group input { background: rgba(255, 255, 255, 0.05); border: 1px solid var(--border); padding: 0.75rem; border-radius: 8px; color: #fff; outline: none; }
                .form-group input:focus { border-color: var(--accent); }
                .divider { border: 0; border-top: 1px solid var(--border); margin: 1rem 0; }
                .hint { font-size: 0.875rem; color: #64748b; margin-top: -1rem; margin-bottom: 1rem; }
                .save-btn { background: var(--accent); color: white; border: none; padding: 1rem; border-radius: 12px; font-weight: 700; cursor: pointer; transition: transform 0.2s; margin-top: 1rem; }
                .save-btn:hover { transform: translateY(-2px); filter: brightness(1.1); }
                .save-btn:disabled { opacity: 0.5; cursor: not-allowed; }
                .error-box { background: rgba(239, 68, 68, 0.1); border: 1px solid #ef4444; color: #ef4444; padding: 1rem; border-radius: 8px; }
                .success-box { background: rgba(34, 197, 94, 0.1); border: 1px solid #22c55e; color: #22c55e; padding: 1rem; border-radius: 8px; }
                .security-list { color: #94a3b8; font-size: 0.9rem; padding-left: 1.2rem; }
                .security-list li { margin-bottom: 0.75rem; }
            `}</style>
        </div>
    );
}
