export default function Skeleton({ width = '100%', height = '1rem', borderRadius = '4px' }) {
    return (
        <div className="skeleton" style={{ width, height, borderRadius }}>
            <style jsx>{`
        .skeleton {
          background: linear-gradient(90deg, 
            rgba(255, 255, 255, 0.03) 25%, 
            rgba(255, 255, 255, 0.08) 50%, 
            rgba(255, 255, 255, 0.03) 75%
          );
          background-size: 200% 100%;
          animation: shimmy 1.5s infinite linear;
        }
        @keyframes shimmy {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
      `}</style>
        </div>
    );
}
