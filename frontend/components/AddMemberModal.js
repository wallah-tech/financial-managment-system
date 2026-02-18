"use client";

import { useState } from 'react';

export default function AddMemberModal({ isOpen, onClose, onSuccess }) {
    const [formData, setFormData] = useState({
        name: '',
        shares: 0,
        paid_amount: 0,
        borrowed_amount: 0,
        subs_due: 0,
        grocery_shares: 0,
        grocery_due: 0
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    if (!isOpen) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        try {
            const { createMember } = await import('@/lib/api');
            await createMember(formData);
            onSuccess();
            onClose();
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="modal-overlay">
            <div className="glass modal-content">
                <header className="modal-header">
                    <h2>Add New Member</h2>
                    <button onClick={onClose} className="close-btn">&times;</button>
                </header>

                <form onSubmit={handleSubmit} className="member-form">
                    <div className="form-group full">
                        <label>Full Name</label>
                        <input
                            type="text"
                            required
                            value={formData.name}
                            onChange={e => setFormData({ ...formData, name: e.target.value })}
                            placeholder="Enter member name"
                        />
                    </div>

                    <div className="form-row">
                        <div className="form-group">
                            <label>Shares</label>
                            <input
                                type="number"
                                value={formData.shares}
                                onChange={e => setFormData({ ...formData, shares: parseInt(e.target.value) || 0 })}
                            />
                        </div>
                        <div className="form-group">
                            <label>Paid Capital ($)</label>
                            <input
                                type="number"
                                step="0.01"
                                value={formData.paid_amount}
                                onChange={e => setFormData({ ...formData, paid_amount: parseFloat(e.target.value) || 0 })}
                            />
                        </div>
                    </div>

                    <div className="form-row">
                        <div className="form-group">
                            <label>Borrowed Principal ($)</label>
                            <input
                                type="number"
                                step="0.01"
                                value={formData.borrowed_amount}
                                onChange={e => setFormData({ ...formData, borrowed_amount: parseFloat(e.target.value) || 0 })}
                            />
                        </div>
                        <div className="form-group">
                            <label>Subscriptions Due ($)</label>
                            <input
                                type="number"
                                step="0.01"
                                value={formData.subs_due}
                                onChange={e => setFormData({ ...formData, subs_due: parseFloat(e.target.value) || 0 })}
                            />
                        </div>
                    </div>

                    {error && <p className="error-msg">{error}</p>}

                    <div className="modal-actions">
                        <button type="button" onClick={onClose} className="cancel-btn">Cancel</button>
                        <button type="submit" className="submit-btn" disabled={loading}>
                            {loading ? 'Adding...' : 'Add Member'}
                        </button>
                    </div>
                </form>
            </div>

            <style jsx>{`
        .modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0, 0, 0, 0.6);
          backdrop-filter: blur(4px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
        }
        .modal-content {
          width: 100%;
          max-width: 500px;
          padding: 2rem;
        }
        .modal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 2rem;
        }
        .close-btn {
          font-size: 1.5rem;
          background: none;
          border: none;
          color: #94a3b8;
        }
        .member-form {
          display: flex;
          flex-direction: column;
          gap: 1.5rem;
        }
        .form-row {
          display: flex;
          gap: 1rem;
        }
        .form-group {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }
        .form-group label {
          font-size: 0.75rem;
          color: #94a3b8;
          text-transform: uppercase;
          font-weight: 600;
        }
        .form-group input {
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid var(--border);
          padding: 0.75rem;
          border-radius: 8px;
          color: #fff;
          outline: none;
        }
        .form-group input:focus {
          border-color: var(--accent);
          box-shadow: 0 0 0 2px var(--accent-glow);
        }
        .modal-actions {
          display: flex;
          justify-content: flex-end;
          gap: 1rem;
          margin-top: 1rem;
        }
        .cancel-btn {
          background: none;
          border: none;
          color: #64748b;
          font-weight: 600;
        }
        .submit-btn {
          background: var(--accent);
          color: white;
          border: none;
          padding: 0.75rem 1.5rem;
          border-radius: 8px;
          font-weight: 600;
        }
        .submit-btn:disabled {
          opacity: 0.5;
        }
        .error-msg {
          color: var(--danger);
          font-size: 0.875rem;
        }
      `}</style>
        </div>
    );
}
