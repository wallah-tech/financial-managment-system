import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { Settings as SettingsIcon, Save, Building2, Percent, CreditCard, AlertTriangle, Database, Shield, FileSpreadsheet } from 'lucide-react';

export const Settings: React.FC = () => {
  const { user, tenant, switchTenant } = useAuth();
  const [form, setForm] = useState({
    name: tenant?.name || '',
    interest_rate: tenant?.interest_rate?.toString() || '10',
    subscription_fee: tenant?.subscription_fee?.toString() || '0',
    max_shares: tenant?.max_shares?.toString() || '',
    minimum_due_policy: tenant?.minimum_due_policy || '',
    grocery_rules: tenant?.grocery_rules || '',
    loan_threshold: tenant?.loan_threshold?.toString() || '500',
    loan_penalty_rate: tenant?.loan_penalty_rate?.toString() || '5',
    min_due_fraction: tenant?.min_due_fraction?.toString() || '33.33',
  });
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setSaved(false);
  };

  const handleSave = async () => {
    if (!tenant) {
      setError('Please select an organization context first.');
      return;
    }
    setIsSaving(true);
    setError('');
    try {
      await api.tenants.update(tenant.id, {
        name: form.name,
        interest_rate: parseFloat(form.interest_rate),
        subscription_fee: parseFloat(form.subscription_fee),
        max_shares: form.max_shares ? parseInt(form.max_shares) : null,
        minimum_due_policy: form.minimum_due_policy,
        grocery_rules: form.grocery_rules,
        loan_threshold: parseFloat(form.loan_threshold),
        loan_penalty_rate: parseFloat(form.loan_penalty_rate),
        min_due_fraction: parseFloat(form.min_due_fraction),
      });
      await switchTenant(tenant.id);
      window.dispatchEvent(new CustomEvent('tenants-changed'));
      setSaved(true);
    } catch (err: any) {
      setError(err.message || 'Failed to save settings');
    } finally {
      setIsSaving(false);
    }
  };

  const [isDownloadingBackup, setIsDownloadingBackup] = useState(false);
  const [backupError, setBackupError] = useState('');
  const [backupSuccess, setBackupSuccess] = useState(false);

  const handleDownloadBackup = async () => {
    setIsDownloadingBackup(true);
    setBackupError('');
    setBackupSuccess(false);
    try {
      const accessToken = localStorage.getItem('access_token');
      const origin = window.location.origin;
      const isDev = origin.includes(':5173') || origin.includes(':5174') || origin.includes(':5175');
      const base = isDev ? 'http://localhost:8000' : origin;

      const response = await fetch(`${base}/api/auth/backup/download/`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });
      if (!response.ok) {
        let errMsg = 'Failed to generate database backup file.';
        try {
          const errData = await response.json();
          if (errData && errData.detail) {
            errMsg = errData.detail;
          }
        } catch (_) {
          // If response not JSON, check text
        }
        throw new Error(errMsg);
      }
      
      const contentType = response.headers.get('Content-Type') || '';
      const isJson = contentType.includes('application/json');
      const extension = isJson ? 'json' : 'sqlite3';

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tendy_fin_db_backup_${new Date().toISOString().slice(0, 10)}.${extension}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      setBackupSuccess(true);
    } catch (err: any) {
      setBackupError(err.message || 'Error downloading database backup');
    } finally {
      setIsDownloadingBackup(false);
    }
  };

  const [isDownloadingCSV, setIsDownloadingCSV] = useState(false);
  const [csvError, setCsvError] = useState('');
  const [csvSuccess, setCsvSuccess] = useState(false);

  const handleDownloadCSVBackup = async () => {
    setIsDownloadingCSV(true);
    setCsvError('');
    setCsvSuccess(false);
    try {
      const accessToken = localStorage.getItem('access_token');
      const origin = window.location.origin;
      const isDev = origin.includes(':5173') || origin.includes(':5174') || origin.includes(':5175');
      const base = isDev ? 'http://localhost:8000' : origin;

      const response = await fetch(`${base}/api/auth/backup/csv/`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });
      if (!response.ok) {
        let errMsg = 'Failed to generate CSV backup zip file.';
        try {
          const errData = await response.json();
          if (errData && errData.detail) {
            errMsg = errData.detail;
          }
        } catch (_) {
          // If response not JSON
        }
        throw new Error(errMsg);
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tendy_fin_csv_backup_${new Date().toISOString().slice(0, 10)}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      setCsvSuccess(true);
    } catch (err: any) {
      setCsvError(err.message || 'Error downloading CSV backup');
    } finally {
      setIsDownloadingCSV(false);
    }
  };

  const InputField = ({
    label, name, type = 'text', icon, placeholder,
  }: {
    label: string; name: string; type?: string; icon: React.ReactNode; placeholder?: string;
  }) => (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1.5">{label}</label>
      <div className="relative">
        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">{icon}</div>
        <input
          type={type}
          name={name}
          value={(form as any)[name]}
          onChange={handleChange}
          placeholder={placeholder}
          className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-300 rounded-xl text-gray-900 placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition"
        />
      </div>
    </div>
  );

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">
          Settings
        </h1>
        <p className="text-gray-600 mt-1">Configure your organization settings</p>
      </div>

      {/* Account Info */}
      <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
        <h2 className="text-base font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Building2 size={16} className="text-blue-600" /> Current User
        </h2>
        <div className="grid grid-cols-2 gap-4">
          {[
            { label: 'Name', value: user?.full_name },
            { label: 'Email', value: user?.email },
            { label: 'Role', value: user?.role?.replace('_', ' ').toUpperCase() },
            { label: 'Tenant', value: tenant?.name || 'N/A' },
          ].map(({ label, value }) => (
            <div key={label}>
              <p className="text-xs text-gray-400 mb-0.5">{label}</p>
              <p className="text-sm font-semibold text-gray-900">{value || '—'}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Tenant Config — Only for admins */}
      {(user?.role === 'super_admin' || user?.role === 'tenant_admin') && tenant && (
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
          <h2 className="text-base font-semibold text-gray-900 mb-5 flex items-center gap-2">
            <SettingsIcon size={16} className="text-blue-600" /> Organization Configuration
          </h2>

          <div className="space-y-4">
            <InputField label="Organization Name" name="name" icon={<Building2 size={15} />} />

            <div className="grid grid-cols-2 gap-4">
              <InputField
                label="Interest Rate (%)"
                name="interest_rate"
                type="number"
                icon={<Percent size={15} />}
                placeholder="10"
              />
              <InputField
                label="Subscription Fee (USD)"
                name="subscription_fee"
                type="number"
                icon={<CreditCard size={15} />}
                placeholder="100"
              />
            </div>

            <InputField
              label="Max Shares per Member (leave blank for unlimited)"
              name="max_shares"
              type="number"
              icon={<SettingsIcon size={15} />}
              placeholder="Unlimited"
            />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <InputField
                label="Loan Threshold (USD)"
                name="loan_threshold"
                type="number"
                icon={<CreditCard size={15} />}
                placeholder="500"
              />
              <InputField
                label="Penalty Rate (%)"
                name="loan_penalty_rate"
                type="number"
                icon={<Percent size={15} />}
                placeholder="5"
              />
              <InputField
                label="Min Due Fraction (%)"
                name="min_due_fraction"
                type="number"
                icon={<Percent size={15} />}
                placeholder="33.33"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Minimum Due Policy
              </label>
              <textarea
                name="minimum_due_policy"
                value={form.minimum_due_policy}
                onChange={handleChange}
                rows={2}
                className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-xl text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 resize-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Grocery Rules
              </label>
              <textarea
                name="grocery_rules"
                value={form.grocery_rules}
                onChange={handleChange}
                rows={2}
                className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-xl text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 resize-none"
              />
            </div>

            {error && (
              <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">
                <AlertTriangle size={15} />
                {error}
              </div>
            )}

            {saved && (
              <div className="text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2.5 font-medium">
                ✓ Settings saved successfully
              </div>
            )}

            <button
              onClick={handleSave}
              disabled={isSaving}
              className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-xl text-white text-sm font-semibold transition-all duration-200"
            >
              {isSaving ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Save size={15} />
              )}
              {isSaving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </div>
      )}

      {/* Backup & Data Management Section */}
      {(user?.role === 'super_admin' || user?.role === 'tenant_admin') && (
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
          <h2 className="text-base font-semibold text-gray-900 mb-3 flex items-center gap-2">
            <Shield size={16} className="text-emerald-600" /> Backup & Data Security
          </h2>
          <p className="text-sm text-gray-600 mb-4">
            Protect your organization's financial records by downloading a secure database backup. You can download either the raw database file (for system restoration) or an Excel-compatible ZIP containing separate spreadsheets for each table (for spreadsheet analysis).
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={handleDownloadBackup}
              disabled={isDownloadingBackup}
              className="flex items-center justify-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 rounded-xl text-white text-sm font-semibold transition-all duration-200 w-full sm:w-auto"
            >
              {isDownloadingBackup ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Database size={15} />
              )}
              {isDownloadingBackup ? 'Generating Backup...' : 'Download Database Backup'}
            </button>

            <button
              onClick={handleDownloadCSVBackup}
              disabled={isDownloadingCSV}
              className="flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-xl text-white text-sm font-semibold transition-all duration-200 w-full sm:w-auto"
            >
              {isDownloadingCSV ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <FileSpreadsheet size={15} />
              )}
              {isDownloadingCSV ? 'Generating CSVs...' : 'Download CSV Backup (Excel)'}
            </button>
          </div>
          {backupError && (
            <div className="mt-3 flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">
              <AlertTriangle size={15} />
              {backupError}
            </div>
          )}
          {backupSuccess && (
            <div className="mt-3 text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2.5 font-medium">
              ✓ Database backup downloaded successfully!
            </div>
          )}
          {csvError && (
            <div className="mt-3 flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">
              <AlertTriangle size={15} />
              {csvError}
            </div>
          )}
          {csvSuccess && (
            <div className="mt-3 text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2.5 font-medium">
              ✓ CSV spreadsheets backup downloaded successfully (Excel-compatible ZIP)!
            </div>
          )}
        </div>
      )}
    </div>
  );
};
