"use client";

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { isAuthenticated, logout } from '@/lib/auth';
import ThemeToggle from '@/components/ThemeToggle';

export default function ClientLayout({ children }) {
    const pathname = usePathname();
    const router = useRouter();
    const [isAuth, setIsAuth] = useState(false);
    const [checking, setChecking] = useState(true);

    useEffect(() => {
        const authStatus = isAuthenticated();
        setIsAuth(authStatus);

        if (!authStatus && pathname !== '/login') {
            router.push('/login');
        }
        setChecking(false);
    }, [pathname, router]);

    // While checking auth, render children inside a plain wrapper (no sidebar)
    if (checking) {
        return <div>{children}</div>;
    }

    if (!isAuth && pathname === '/login') {
        return <>{children}</>;
    }

    return (
        <div className="layout-container">
            <Sidebar />
            <main className="main-content">
                {children}
            </main>
        </div>
    );
}

function Sidebar() {
    const pathname = usePathname();

    return (
        <aside className="sidebar">
            <div className="logo">
                <Link href="/">
                    <img src="/logo.svg" alt="Treasurery System Logo" className="logo-img" />
                </Link>
            </div>
            <nav>
                <ul>
                    <Link href="/"><li className={pathname === '/' ? 'active' : ''}>Dashboard</li></Link>
                    <Link href="/analytics"><li className={pathname === '/analytics' ? 'active' : ''}>Analytics</li></Link>
                    <Link href="/borrowing"><li className={pathname === '/borrowing' ? 'active' : ''}>Borrowing</li></Link>
                    <Link href="/settings"><li className={pathname === '/settings' ? 'active' : ''}>Settings</li></Link>
                </ul>
            </nav>
            <div className="sidebar-footer">
                <div className="footer-actions">
                    <ThemeToggle />
                    <button onClick={logout} className="logout-btn">
                        <span>Sign Out</span>
                    </button>
                </div>
            </div>
            <style jsx>{`
        .logo-img {
          width: 100%;
          max-height: 120px;
          object-fit: contain;
          margin-bottom: 2rem;
          filter: drop-shadow(0 0 10px rgba(212, 175, 55, 0.2));
          transition: all 0.3s ease;
        }
        .logo-img:hover {
          transform: scale(1.05);
          filter: drop-shadow(0 0 15px rgba(212, 175, 55, 0.4));
        }
        .sidebar-footer {
          margin-top: auto;
          padding-top: 2rem;
        }
        .footer-actions {
          display: flex;
          gap: 0.5rem;
        }
        .logout-btn {
          flex: 1;
          background: rgba(239, 68, 68, 0.1);
          color: #ef4444;
          border: 1px solid rgba(239, 68, 68, 0.2);
          padding: 0.75rem;
          border-radius: 12px;
          font-weight: 600;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.5rem;
        }
        .logout-btn:hover {
          background: rgba(239, 68, 68, 0.2);
        }
      `}</style>
        </aside>
    );
}
