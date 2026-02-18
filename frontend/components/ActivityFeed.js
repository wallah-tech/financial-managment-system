export default function ActivityFeed({ logs }) {
    const getActionIcon = (type) => {
        switch (type) {
            case 'LOAN': return '💎';
            case 'PAYMENT': return '💸';
            case 'CREATE': return '👤';
            case 'UPDATE': return '✏️';
            case 'DELETE': return '🗑️';
            default: return '🔔';
        }
    };

    const formatTimestamp = (ts) => {
        const date = new Date(parseFloat(ts) * 1000);
        return date.toLocaleString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    return (
        <div className="glass activity-card">
            <h3>System Audit Stream</h3>
            <div className="feed">
                {logs.length === 0 && <p className="empty">No recent activity</p>}
                {logs.map((log) => (
                    <div key={log.id} className="feed-item">
                        <div className="item-icon">{getActionIcon(log.action_type)}</div>
                        <div className="item-body">
                            <p className="item-desc">
                                <span className="name">{log.member_name}</span> {log.description}
                                {log.amount > 0 && <span className="amount"> (${parseFloat(log.amount).toLocaleString()})</span>}
                            </p>
                            <span className="item-time">{formatTimestamp(log.timestamp)}</span>
                        </div>
                    </div>
                ))}
            </div>

            <style jsx>{`
        .activity-card { padding: 1.5rem; height: 100%; overflow: hidden; display: flex; flex-direction: column; }
        h3 { color: #94a3b8; font-size: 0.875rem; text-transform: uppercase; margin-bottom: 1.5rem; }
        .feed { overflow-y: auto; flex: 1; padding-right: 0.5rem; }
        .feed-item { display: flex; gap: 1rem; margin-bottom: 1.25rem; align-items: flex-start; }
        .item-icon { 
          font-size: 1.25rem; 
          background: rgba(255, 255, 255, 0.03); 
          width: 40px; height: 40px; 
          display: flex; align-items: center; justify-content: center; 
          border-radius: 10px; border: 1px solid var(--border);
        }
        .item-body { flex: 1; }
        .item-desc { font-size: 0.875rem; color: #f1f5f9; line-height: 1.4; }
        .name { font-weight: 700; color: var(--accent); }
        .amount { color: var(--success); font-weight: 600; }
        .item-time { font-size: 0.75rem; color: #64748b; margin-top: 0.25rem; display: block; }
        .empty { text-align: center; color: #64748b; font-size: 0.875rem; margin-top: 2rem; }
      `}</style>
        </div>
    );
}
