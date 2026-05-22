import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Building2, ArrowLeft, KeyRound, CheckCircle, Mail } from 'lucide-react';
import { api } from '../services/api';

export const Login: React.FC = () => {
  const { login } = useAuth();
  
  // Screen modes: 'login' | 'forgot' | 'reset' | 'send_credentials'
  const [mode, setMode] = useState<'login' | 'forgot' | 'reset' | 'send_credentials'>('login');
  
  // Login form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // Forgot password form state
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState(false);
  
  // Reset password form state
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetParams, setResetParams] = useState<{ uidb64: string; token: string } | null>(null);
  const [resetSuccess, setResetSuccess] = useState(false);

  // Send credentials form state
  const [credentialsEmail, setCredentialsEmail] = useState('');
  const [credentialsSuccess, setCredentialsSuccess] = useState(false);
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Check for reset password query params on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const action = params.get('action');
    const uidb64 = params.get('uidb64');
    const token = params.get('token');
    
    if (action === 'reset-password' && uidb64 && token) {
      setMode('reset');
      setResetParams({ uidb64, token });
    }
  }, []);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setIsLoading(true);

    try {
      await login(email, password);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Invalid email or password');
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      await api.auth.requestPasswordReset(forgotEmail);
      setForgotSuccess(true);
      setForgotEmail('');
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to request password reset');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (!resetParams) {
      setError('Invalid reset parameters. Please request a new link.');
      return;
    }

    setIsLoading(true);

    try {
      await api.auth.confirmPasswordReset({
        uidb64: resetParams.uidb64,
        token: resetParams.token,
        password: newPassword
      });
      setResetSuccess(true);
      setNewPassword('');
      setConfirmPassword('');
      // Clean query params from URL bar
      window.history.replaceState({}, document.title, window.location.pathname);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to reset password. The link may have expired.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      await api.auth.sendCredentials(credentialsEmail);
      setCredentialsSuccess(true);
      setCredentialsEmail('');
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to request login credentials');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center px-4 relative overflow-hidden">
      {/* Decorative gradient glowing spots */}
      <div className="absolute top-[-20%] left-[-20%] w-[60%] h-[60%] rounded-full bg-blue-400/10 blur-[120px]" />
      <div className="absolute bottom-[-20%] right-[-20%] w-[60%] h-[60%] rounded-full bg-indigo-400/10 blur-[120px]" />

      <div className="max-w-md w-full relative z-10 animate-fade-in">
        <div className="bg-white/95 backdrop-blur-md border border-white rounded-2xl shadow-xl p-8">
          
          {/* Logo / Header */}
          <div className="text-center mb-8">
            <div className="flex justify-center mb-4">
              <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/20">
                <Building2 size={32} className="text-white" />
              </div>
            </div>
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Tendy's Financial</h1>
            <p className="text-gray-600 mt-1 text-sm font-medium">Management System</p>
          </div>

          {/* Alert messages */}
          {error && (
            <div className="p-3 mb-6 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600 text-center font-medium">{error}</p>
            </div>
          )}
          
          {successMsg && (
            <div className="p-3 mb-6 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-sm text-green-600 text-center font-medium">{successMsg}</p>
            </div>
          )}

          {/* 1. Login Screen */}
          {mode === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-5">
              <Input
                label="Username or Email"
                type="text"
                placeholder="admin"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              <div>
                <Input
                  label="Password"
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <div className="flex justify-between items-center mt-3">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setError('');
                      setForgotSuccess(false);
                    }}
                    className="text-xs font-semibold text-blue-600 hover:text-blue-700 transition-colors"
                  >
                    Forgot Password?
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('send_credentials');
                      setError('');
                      setCredentialsSuccess(false);
                    }}
                    className="text-xs font-semibold text-blue-600 hover:text-blue-700 transition-colors"
                  >
                    Request Credentials?
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                variant="primary"
                className="w-full bg-blue-600 hover:bg-blue-700 text-white shadow-md transition-all duration-200"
                disabled={isLoading}
              >
                {isLoading ? 'Signing in...' : 'Sign In'}
              </Button>
            </form>
          )}

          {/* 2. Forgot Password Screen */}
          {mode === 'forgot' && (
            <div className="space-y-6">
              {!forgotSuccess ? (
                <form onSubmit={handleForgotSubmit} className="space-y-5">
                  <div className="text-center">
                    <h2 className="text-lg font-semibold text-gray-900">Reset Password</h2>
                    <p className="text-xs text-gray-500 mt-1">
                      Enter your email address and we'll send you a secure link to reset your password.
                    </p>
                  </div>

                  <Input
                    label="Email Address"
                    type="email"
                    placeholder="Enter your registered email"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    required
                  />

                  <Button
                    type="submit"
                    variant="primary"
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white shadow-md"
                    disabled={isLoading}
                  >
                    {isLoading ? 'Sending Link...' : 'Send Reset Link'}
                  </Button>

                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setError('');
                    }}
                    className="w-full flex items-center justify-center space-x-2 text-sm text-gray-500 hover:text-gray-800 transition-colors pt-2"
                  >
                    <ArrowLeft size={16} />
                    <span>Back to Sign In</span>
                  </button>
                </form>
              ) : (
                <div className="text-center space-y-4 py-4">
                  <div className="flex justify-center text-green-600">
                    <Mail size={48} className="animate-bounce" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900">Check Your Email</h3>
                  <p className="text-sm text-gray-600">
                    If an account is registered with that email, you will receive a secure password reset link shortly. Please check your inbox.
                  </p>
                  <Button
                    onClick={() => {
                      setMode('login');
                      setForgotSuccess(false);
                      setError('');
                    }}
                    className="w-full bg-gray-100 hover:bg-gray-200 text-gray-800 mt-4"
                  >
                    Return to Sign In
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* 3. Reset Password Confirm Screen */}
          {mode === 'reset' && (
            <div className="space-y-6">
              {!resetSuccess ? (
                <form onSubmit={handleResetSubmit} className="space-y-5">
                  <div className="text-center">
                    <h2 className="text-lg font-semibold text-gray-900">Set New Password</h2>
                    <p className="text-xs text-gray-500 mt-1">
                      Enter your new secure password below to update your login credentials.
                    </p>
                  </div>

                  <Input
                    label="New Password"
                    type="password"
                    placeholder="Enter new password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                  />

                  <Input
                    label="Confirm New Password"
                    type="password"
                    placeholder="Confirm new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />

                  <Button
                    type="submit"
                    variant="primary"
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white shadow-md"
                    disabled={isLoading}
                  >
                    {isLoading ? 'Updating Password...' : 'Reset Password'}
                  </Button>

                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setError('');
                      window.history.replaceState({}, document.title, window.location.pathname);
                    }}
                    className="w-full flex items-center justify-center space-x-2 text-sm text-gray-500 hover:text-gray-800 transition-colors pt-2"
                  >
                    <ArrowLeft size={16} />
                    <span>Back to Sign In</span>
                  </button>
                </form>
              ) : (
                <div className="text-center space-y-4 py-4">
                  <div className="flex justify-center text-green-600">
                    <CheckCircle size={48} className="animate-bounce" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900">Password Updated</h3>
                  <p className="text-sm text-gray-600">
                    Your password has been successfully reset. You can now log in using your new credentials.
                  </p>
                  <Button
                    onClick={() => {
                      setMode('login');
                      setResetSuccess(false);
                      setError('');
                    }}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white mt-4"
                  >
                    Sign In Now
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* 4. Send Credentials Screen */}
          {mode === 'send_credentials' && (
            <div className="space-y-6">
              {!credentialsSuccess ? (
                <form onSubmit={handleSendCredentialsSubmit} className="space-y-5">
                  <div className="text-center">
                    <h2 className="text-lg font-semibold text-gray-900">Request Credentials</h2>
                    <p className="text-xs text-gray-500 mt-1">
                      Enter your email address and we will generate a temporary secure password and send your credentials to your email.
                    </p>
                  </div>

                  <Input
                    label="Email Address"
                    type="email"
                    placeholder="Enter your registered email"
                    value={credentialsEmail}
                    onChange={(e) => setCredentialsEmail(e.target.value)}
                    required
                  />

                  <Button
                    type="submit"
                    variant="primary"
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white shadow-md"
                    disabled={isLoading}
                  >
                    {isLoading ? 'Sending Credentials...' : 'Send Login Credentials'}
                  </Button>

                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setError('');
                    }}
                    className="w-full flex items-center justify-center space-x-2 text-sm text-gray-500 hover:text-gray-800 transition-colors pt-2"
                  >
                    <ArrowLeft size={16} />
                    <span>Back to Sign In</span>
                  </button>
                </form>
              ) : (
                <div className="text-center space-y-4 py-4">
                  <div className="flex justify-center text-green-600">
                    <CheckCircle size={48} className="animate-bounce" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900">Credentials Sent</h3>
                  <p className="text-sm text-gray-600">
                    A temporary password has been successfully generated and emailed to your address. Please use it to sign in.
                  </p>
                  <Button
                    onClick={() => {
                      setMode('login');
                      setCredentialsSuccess(false);
                      setError('');
                    }}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white mt-4"
                  >
                    Return to Sign In
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Seeded Credentials Info Block */}
          {mode === 'login' && (
            <div className="mt-8 p-4 bg-slate-50 border border-slate-200 rounded-xl">
              <div className="flex items-center space-x-2 text-xs font-semibold text-gray-700 mb-2">
                <KeyRound size={14} className="text-blue-600" />
                <span>Seeded Accounts:</span>
              </div>
              <div className="space-y-1.5 text-xs text-gray-600">
                <div>
                  <span className="font-semibold text-gray-800">Super Admin:</span> superadmin@tendyfin.com / Admin@1234
                </div>
                <div>
                  <span className="font-semibold text-gray-800">Tenant Admin:</span> admin@wov.com / Admin@1234
                </div>

              </div>
            </div>
          )}
        </div>

        <p className="text-center text-xs text-gray-500 mt-6 tracking-wide font-medium">
          Multi-tenant Financial Management Platform
        </p>
      </div>
    </div>
  );
};
