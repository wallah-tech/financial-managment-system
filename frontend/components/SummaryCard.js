export default function SummaryCard({ title, value, detail, trend, icon }) {
    const isPositive = trend > 0;

    return (
        <div className="glass card">
            <div className="card-header">
                <span className="card-title">{title}</span>
                <div className="card-icon">{icon}</div>
            </div>
            <div className="card-content">
                <h2 className="card-value">{value}</h2>
                <div className="card-footer">
                    <span className={`card-trend ${isPositive ? 'positive' : 'negative'}`}>
                        {isPositive ? '↑' : '↓'} {Math.abs(trend)}%
                    </span>
                    <span className="card-detail">{detail}</span>
                </div>
            </div>
        </div>
    );
}
