export default function RiskDistribution({ distribution }) {
    const levels = Object.entries(distribution);
    const total = levels.reduce((acc, [_, count]) => acc + count, 0);

    const getColor = (level) => {
        switch (level) {
            case 'Low': return 'var(--success)';
            case 'Medium': return 'var(--warning)';
            case 'High': return '#f97316';
            case 'Critical': return 'var(--danger)';
            default: return '#94a3b8';
        }
    };

    return (
        <div className="glass distribution-card">
            <h3>System Risk Distribution</h3>
            <div className="bar-container">
                {levels.map(([level, count]) => (
                    <div
                        key={level}
                        className="risk-segment"
                        style={{
                            width: total > 0 ? `${(count / total) * 100}%` : '0%',
                            backgroundColor: getColor(level)
                        }}
                        title={`${level}: ${count} members`}
                    />
                ))}
            </div>
            <div className="legend">
                {levels.map(([level, count]) => (
                    <div key={level} className="legend-item">
                        <span className="dot" style={{ background: getColor(level) }}></span>
                        <span className="label">{level}</span>
                        <span className="count">{count}</span>
                    </div>
                ))}
            </div>

            <style jsx>{`
        .distribution-card {
          padding: 1.5rem;
          margin-top: 1.5rem;
        }
        h3 { margin-bottom: 1.5rem; color: #94a3b8; font-size: 0.875rem; text-transform: uppercase; }
        .bar-container {
          height: 12px;
          background: rgba(255, 255, 255, 0.05);
          border-radius: 6px;
          display: flex;
          overflow: hidden;
          margin-bottom: 1.5rem;
        }
        .risk-segment { height: 100%; transition: width 0.5s ease; }
        .legend { display: flex; justify-content: space-between; }
        .legend-item { display: flex; align-items: center; gap: 0.5rem; }
        .dot { width: 8px; height: 8px; border-radius: 50%; }
        .label { font-size: 0.75rem; color: #94a3b8; }
        .count { font-size: 0.75rem; font-weight: 600; }
      `}</style>
        </div>
    );
}
