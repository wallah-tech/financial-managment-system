"use client";

import { useState } from 'react';

export default function LoanPaymentModal({ isOpen, onClose, onSuccess, member }) {
    const [type, setType] = useState('loan'); // 'loan' or 'payment'
    const [amount, setAmount] = useState(0);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    if (!isOpen || !member) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        try {
            const BASE_URL = 'http://localhost:8000';
            const endpoint = type === 'loan' ? 'loans' : 'payments';
            const res = await fetch(`${BASE_URL}/members/${member.id}/${endpoint}?amount=${amount}`, {
                method: 'POST',
            });
            if (!res.ok) throw new Error(`Failed to record ${type}`);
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
                    <h2>Financial Transaction: {member.name}</h2>
                    <button onClick={onClose} className="close-btn">&times;</button>
                </header>

                <div className="type-selector">
                    <button
                        className={type === 'loan' ? 'active' : ''}
                        onClick={() => setType('loan')}
                    >
                        Issue Loan
                    </button>
                    <button
                        className={type === 'payment' ? 'active' : ''}
                        onClick={() => setType('payment')}
                    >
                        Record Payment
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="member-form">
                    <div className="form-group full">
                        <label>Amount ($)</label>
                        <div className="input-wrapper">
                            <input
                                type="number"
                                step="0.01"
                                required
                                value={amount}
                                onChange={e => setAmount(parseFloat(e.target.value) || 0)}
                                placeholder="0.00"
                                className={type === 'payment' && amount > 0 && amount < (member.minimum_due || 0) ? 'warning-input' : ''}
                            />
                            {type === 'payment' && member.minimum_due > 0 && (
                                <div className="min-due-hint">
                                    Min Due: <strong>${parseFloat(member.minimum_due).toLocaleString()}</strong>
                                </div>
                            )}
                        </div>
                    </div>

                    {type === 'payment' && amount > 0 && amount < (member.minimum_due || 0) && (
                        <div className="payment-warning">
                            ⚠️ This payment is less than the minimum due ($${parseFloat(member.minimum_due).toLocaleString()}).
                        </div>
                    )}

                    <p className="notice">
                        {type === 'loan'
                            ? "New loan amount will be added to current principal and accumulated borrowing."
                            : "Payment will be deducted from active principal. Interest and risk score will be updated."}
                        {type === 'payment' && (
                            <span className="rule-info">
                                <br />• Loan &lt; $500: Full principal due.
                                <br />• Loan ≥ $500: 1/3 principal due.
                            </span>
                        )}
                    </p>

                    {error && <p className="error-msg">{error}</p>}

                    <div className="modal-actions">
                        <button type="button" onClick={onClose} className="cancel-btn">Cancel</button>
                        <button type="submit" className="submit-btn" disabled={loading}>
                            {loading ? 'Processing...' : `Confirm ${type === 'loan' ? 'Loan' : 'Payment'}`}
                        </button>
                    </div>
                </form>

            </div>

            <style jsx>{`
        .modal-overlay {
          position: fixed; inset: 0;
          background: rgba(0, 0, 0, 0.6);
          backdrop-filter: blur(4px);
          display: flex; align-items: center; justify-content: center;
          z-index: 1000;
        }
        .modal-content { width: 100%; max-width: 500px; padding: 2rem; }
        .modal-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem; }
        .close-btn { font-size: 1.5rem; background: none; border: none; color: #94a3b8; }
        
        .type-selector {
          display: flex;
          background: rgba(255, 255, 255, 0.05);
          padding: 0.5rem;
          border-radius: 12px;
          margin-bottom: 2rem;
        }
        .type-selector button {
          flex: 1;
          padding: 0.75rem;
          border: none;
          background: none;
          color: #94a3b8;
          font-weight: 600;
          border-radius: 8px;
        }
        .type-selector button.active {
          background: var(--accent);
          color: white;
          box-shadow: 0 4px 12px var(--accent-glow);
        }

        .member-form { display: flex; flex-direction: column; gap: 1.5rem; }
        .form-group { display: flex; flex-direction: column; gap: 0.5rem; }
        .form-group label { font-size: 0.75rem; color: #94a3b8; text-transform: uppercase; font-weight: 600; }
        .input-wrapper { position: relative; display: flex; flex-direction: column; gap: 0.5rem; }
        .form-group input { background: rgba(255, 255, 255, 0.05); border: 1px solid var(--border); padding: 0.75rem; border-radius: 8px; color: #fff; outline: none; font-size: 1.25rem; width: 100%; transition: all 0.2s; }
        .form-group input:focus { border-color: var(--accent); }
        .form-group input.warning-input { border-color: var(--warning); box-shadow: 0 0 0 2px rgba(245, 158, 11, 0.1); }
        
        .min-due-hint { font-size: 0.8125rem; color: var(--warning); display: flex; gap: 0.5rem; }
        .payment-warning { background: rgba(245, 158, 11, 0.1); border: 1px solid rgba(245, 158, 11, 0.2); color: #f59e0b; padding: 0.75rem; border-radius: 8px; font-size: 0.8125rem; }
        
        .notice { font-size: 0.8125rem; color: #64748b; line-height: 1.5; }
        .rule-info { color: #475569; font-style: italic; }
        .modal-actions { display: flex; justify-content: flex-end; gap: 1rem; margin-top: 1rem; }
        .cancel-btn { background: none; border: none; color: #64748b; font-weight: 600; cursor: pointer; }
        .submit-btn { background: var(--accent); color: white; border: none; padding: 1rem 2rem; border-radius: 10px; font-weight: 700; cursor: pointer; transition: all 0.2s; }
        .submit-btn:hover { transform: translateY(-1px); box-shadow: 0 4px 12px var(--accent-glow); }
        .error-msg { color: var(--danger); font-size: 0.875rem; }

      `}</style>
        </div>
    );
}
