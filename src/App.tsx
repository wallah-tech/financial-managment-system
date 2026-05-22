import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Layout } from './components/layout/Layout';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Members } from './pages/Members';
import { Shares } from './pages/Shares';
import { Subscriptions } from './pages/Subscriptions';
import { Grocery } from './pages/Grocery';
import { Loans } from './pages/Loans';
import { Reports } from './pages/Reports';
import { Risk } from './pages/Risk';
import { Audit } from './pages/Audit';
import { Settings } from './pages/Settings';
import { Tenants } from './pages/Tenants';

const AppContent = () => {
  const { isAuthenticated, isLoading } = useAuth();
  const [activeView, setActiveView] = useState('dashboard');

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-900">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-purple-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-400 text-sm">Loading session...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Login />;
  }

  const renderPage = () => {
    switch (activeView) {
      case 'dashboard':     return <Dashboard />;
      case 'members':       return <Members />;
      case 'shares':        return <Shares />;
      case 'subscriptions': return <Subscriptions />;
      case 'grocery':       return <Grocery />;
      case 'loans':         return <Loans />;
      case 'reports':       return <Reports />;
      case 'risk':          return <Risk />;
      case 'audit':         return <Audit />;
      case 'tenants':       return <Tenants />;
      case 'settings':      return <Settings />;
      default:              return <Dashboard />;
    }
  };

  return (
    <Layout activeView={activeView} onViewChange={setActiveView}>
      {renderPage()}
    </Layout>
  );
};

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
