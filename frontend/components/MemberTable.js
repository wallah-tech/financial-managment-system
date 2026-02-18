import Link from 'next/link';

export default function MemberTable({ members, onEdit, onDelete, onTransaction }) {
    const getRiskColor = (level) => {
        switch (level.toLowerCase()) {
            case 'low': return 'var(--success)';
            case 'medium': return 'var(--warning)';
            case 'high': return '#f97316'; // Orange
            case 'critical': return 'var(--danger)';
            default: return '#94a3b8';
        }
    };

    const totals = members.reduce((acc, m) => ({
        shares: acc.shares + (m.shares || 0),
        capital: acc.capital + parseFloat(m.paid_amount || 0),
        borrowed: acc.borrowed + parseFloat(m.borrowed_amount || 0),
        interest: acc.interest + parseFloat(m.loan_interest || 0),
        minDue: acc.minDue + parseFloat(m.minimum_due || 0),
        totalDue: acc.totalDue + parseFloat(m.total_due || 0),
    }), { shares: 0, capital: 0, borrowed: 0, interest: 0, minDue: 0, totalDue: 0 });

    return (
        <div className="glass table-container">
            <div className="table-header">
                <h3>Member Financial Profiles</h3>
                <button className="add-btn" onClick={() => onEdit(null)}>Add Member</button>
            </div>
            <table className="fm-table">
                <thead>
                    <tr>
                        <th>Name</th>
                        <th>Shares</th>
                        <th>Capital</th>
                        <th>Borrowed</th>
                        <th>Interest</th>
                        <th>Min Due</th>
                        <th>Total Due</th>
                        <th>Risk Score</th>
                        <th>Status</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {members.map((member) => (
                        <tr key={member.id}>
                            <td className="font-bold">
                                <Link href={`/members/${member.id}`} className="member-link">
                                    {member.name}
                                </Link>
                            </td>
                            <td>{member.shares}</td>
                            <td>${parseFloat(member.paid_amount).toLocaleString()}</td>
                            <td>${parseFloat(member.borrowed_amount).toLocaleString()}</td>
                            <td>${parseFloat(member.loan_interest).toLocaleString()}</td>
                            <td className="text-warning">${parseFloat(member.minimum_due).toLocaleString()}</td>
                            <td className="font-bold text-accent">${parseFloat(member.total_due).toLocaleString()}</td>
                            <td>
                                <div className="risk-meter" title={`Score: ${member.risk_score}`}>
                                    <div
                                        className="risk-bar"
                                        style={{
                                            width: `${Math.min(member.risk_score * 50, 100)}%`,
                                            backgroundColor: getRiskColor(getRiskLevel(member.risk_score))
                                        }}
                                    />
                                </div>
                            </td>
                            <td>
                                <span className="badge" style={{
                                    color: getRiskColor(getRiskLevel(member.risk_score)),
                                    background: `${getRiskColor(getRiskLevel(member.risk_score))}1A`
                                }}>
                                    {getRiskLevel(member.risk_score)}
                                </span>
                            </td>
                            <td className="actions-cell">
                                <button className="action-btn transaction" onClick={() => onTransaction(member)} title="Loan/Payment">💎</button>
                                <button className="action-btn edit" onClick={() => onEdit(member)} title="Edit Profile">✏️</button>
                                <button className="action-btn delete" onClick={() => onDelete(member.id)} title="Delete Member">🗑️</button>
                            </td>
                        </tr>
                    ))}
                </tbody>
                <tfoot>
                    <tr className="totals-row">
                        <td className="font-bold">TOTALS</td>
                        <td className="font-bold">{totals.shares}</td>
                        <td className="font-bold">${totals.capital.toLocaleString()}</td>
                        <td className="font-bold">${totals.borrowed.toLocaleString()}</td>
                        <td className="font-bold">${totals.interest.toLocaleString()}</td>
                        <td className="font-bold text-warning">${totals.minDue.toLocaleString()}</td>
                        <td className="font-bold text-accent">${totals.totalDue.toLocaleString()}</td>
                        <td colSpan="3"></td>
                    </tr>
                </tfoot>
            </table>

            <style jsx>{`
        .table-container { padding: 1.5rem; margin-top: 2rem; }
        .table-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; }
        .add-btn { background: var(--accent); color: #fff; border: none; padding: 0.5rem 1rem; border-radius: 8px; font-weight: 600; }
        .fm-table { width: 100%; border-collapse: collapse; text-align: left; }
        .fm-table th { color: #64748b; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; padding: 1rem; border-bottom: 1px solid var(--border); }
        .fm-table td { padding: 1rem; border-bottom: 1px solid var(--border); font-size: 0.875rem; }
        .fm-table tr:hover td { background: rgba(255, 255, 255, 0.02); }
        
        .totals-row { background: rgba(255, 255, 255, 0.03); }
        .totals-row td { border-top: 2px solid var(--border); border-bottom: none; padding: 1.25rem 1rem; }
        
        .badge { padding: 0.25rem 0.5rem; border-radius: 4px; font-size: 0.75rem; font-weight: 700; text-transform: uppercase; }
        .text-accent { color: var(--accent); }
        .text-warning { color: var(--warning); }
        .font-bold { font-weight: 700; }
        .risk-meter { width: 80px; height: 6px; background: rgba(255, 255, 255, 0.1); border-radius: 3px; overflow: hidden; }
        .risk-bar { height: 100%; transition: width 0.5s ease-out; }

        
        .member-link { color: inherit; text-decoration: none; transition: color 0.2s; }
        .member-link:hover { color: var(--accent); text-decoration: underline; }

        .actions-cell { display: flex; gap: 0.5rem; }
        .action-btn { background: rgba(255, 255, 255, 0.05); border: 1px solid var(--border); padding: 0.4rem; border-radius: 6px; cursor: pointer; transition: all 0.2s; font-size: 1rem; }
        .action-btn:hover { background: rgba(255, 255, 255, 0.1); transform: scale(1.1); }
        .action-btn.transaction:hover { border-color: var(--accent); }
        .action-btn.edit:hover { border-color: var(--warning); }
        .action-btn.delete:hover { border-color: var(--danger); }
      `}</style>
        </div>
    );
}

function getRiskLevel(ratio) {
    if (ratio <= 0.5) return 'Low';
    if (ratio <= 1.0) return 'Medium';
    if (ratio <= 1.5) return 'High';
    return 'Critical';
}
