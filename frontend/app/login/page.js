"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { login } from '@/lib/auth';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(username, password);
      router.push('/');
    } catch (err) {
      setError('Invalid username or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="glass login-card">
        <div className="login-header">
          <img src="/logo.svg" alt="Treasurery System Logo" className="login-logo-img" />
          <p>Enterprise Financial Management Login</p>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          {error && <div className="error-msg">{error}</div>}

          <div className="input-group">
            <label>Username</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              placeholder="e.g. admin"
            />
          </div>

          <div className="input-group">
            <label>Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="••••••••"
            />
          </div>

          <button type="submit" disabled={loading} className="login-btn">
            {loading ? 'Authenticating...' : 'Secure Access'}
          </button>
        </form>

        <div className="login-footer">
          <p>Protected by JWT Encryption & RBAC</p>
        </div>
      </div>

      <style jsx>{`
        .login-container {
          height: 100vh;
          width: 100vw;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #0f172a;
          position: fixed;
          top: 0;
          left: 0;
          z-index: 1000;
        }
        .login-card {
          width: 400px;
          padding: 3rem;
          text-align: center;
        }
        .login-header {
          margin-bottom: 2.5rem;
        }
        .login-logo-img {
          width: 100%;
          max-width: 280px;
          height: auto;
          margin-bottom: 2rem;
          filter: drop-shadow(0 0 15px rgba(212, 175, 55, 0.3));
        }
        .login-header p {
          color: #94a3b8;
          font-size: 0.875rem;
        }
        .login-form {
          text-align: left;
          display: flex;
          flex-direction: column;
          gap: 1.5rem;
        }
        .input-group label {
          display: block;
          color: #94a3b8;
          font-size: 0.75rem;
          text-transform: uppercase;
          font-weight: 600;
          margin-bottom: 0.5rem;
        }
        input {
          width: 100%;
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.1);
          color: white;
          padding: 0.75rem 1rem;
          border-radius: 12px;
          transition: all 0.2s;
        }
        input:focus {
          border-color: var(--accent);
          outline: none;
          background: rgba(255, 255, 255, 0.08);
        }
        .login-btn {
          background: var(--accent);
          color: white;
          border: none;
          padding: 0.875rem;
          border-radius: 12px;
          font-weight: 700;
          margin-top: 1rem;
          box-shadow: 0 4px 14px var(--accent-glow);
        }
        .error-msg {
          background: rgba(239, 68, 68, 0.1);
          color: #ef4444;
          padding: 0.75rem;
          border-radius: 8px;
          font-size: 0.875rem;
          text-align: center;
        }
        .login-footer {
          margin-top: 2rem;
          font-size: 0.75rem;
          color: #475569;
        }
      `}</style>
    </div>
  );
}
