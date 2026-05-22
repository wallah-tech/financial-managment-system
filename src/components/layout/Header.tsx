import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { LogOut, ChevronDown, Building2 } from 'lucide-react';

export const Header: React.FC = () => {
  const { user, tenant, logout, switchTenant } = useAuth();
  const [showTenantMenu, setShowTenantMenu] = useState(false);
  const [tenants, setTenants] = useState<{ id: string; name: string; code: string }[]>([]);

  React.useEffect(() => {
    const fetchTenants = () => {
      if (user?.role === 'super_admin') {
        import('../../services/api').then(({ api }) => {
          api.tenants.getAll().then(setTenants).catch(console.error);
        });
      }
    };

    fetchTenants();

    window.addEventListener('tenants-changed', fetchTenants);
    return () => {
      window.removeEventListener('tenants-changed', fetchTenants);
    };
  }, [user]);

  const handleTenantSwitch = (tenantId: string) => {
    switchTenant(tenantId);
    setShowTenantMenu(false);
  };

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
      <div className="px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Building2 className="text-blue-600" size={32} />
            <div>
              <h1 className="text-xl font-bold text-gray-900">TENDY's</h1>
              <p className="text-sm text-gray-500">Fin Management System</p>
            </div>
          </div>

          <div className="flex items-center space-x-6">
            {user?.role === 'super_admin' && (
              <div className="relative">
                <button
                  onClick={() => setShowTenantMenu(!showTenantMenu)}
                  className="flex items-center space-x-2 px-4 py-2 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <span className="text-sm font-medium text-gray-700">{tenant?.name}</span>
                  <ChevronDown size={16} className="text-gray-500" />
                </button>

                {showTenantMenu && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-200 py-1">
                    {tenants.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => handleTenantSwitch(t.id)}
                        className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 ${
                          tenant?.id === t.id ? 'bg-blue-50 text-blue-600' : 'text-gray-700'
                        }`}
                      >
                        <div className="font-medium">{t.name}</div>
                        <div className="text-xs text-gray-500">{t.code}</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="text-right">
              <div className="text-sm font-medium text-gray-900">{user?.full_name}</div>
              <div className="text-xs text-gray-500">{user?.role.replace('_', ' ').toUpperCase()}</div>
            </div>

            <button
              onClick={logout}
              className="flex items-center space-x-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors"
            >
              <LogOut size={18} />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
