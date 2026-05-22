import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { AuditLog } from '../types';
import { Shield, Search, Clock, User, FileText } from 'lucide-react';

const ACTION_COLORS: Record<string, string> = {
  CREATE: 'bg-emerald-100 text-emerald-800 border border-emerald-200',
  UPDATE: 'bg-blue-100 text-blue-800 border border-blue-200',
  DELETE: 'bg-red-100 text-red-800 border border-red-200',
  LOGIN: 'bg-purple-100 text-purple-800 border border-purple-200',
};

export const Audit: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [filtered, setFiltered] = useState<AuditLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [entityFilter, setEntityFilter] = useState('');

  useEffect(() => {
    loadLogs();
  }, []);

  useEffect(() => {
    let result = logs;
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (l) =>
          l.entity_name.toLowerCase().includes(q) ||
          l.action_type.toLowerCase().includes(q) ||
          (l.actor_user_id || '').toLowerCase().includes(q)
      );
    }
    if (actionFilter) result = result.filter((l) => l.action_type === actionFilter);
    if (entityFilter) result = result.filter((l) => l.entity_name === entityFilter);
    setFiltered(result);
  }, [logs, search, actionFilter, entityFilter]);

  const loadLogs = async () => {
    setIsLoading(true);
    try {
      const data = await api.auditLogs.getAll();
      setLogs(data);
      setFiltered(data);
    } catch (err) {
      console.error('Failed to load audit logs', err);
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dt: string) =>
    new Intl.DateTimeFormat('en-KE', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(dt));

  const entities = [...new Set(logs.map((l) => l.entity_name))];
  const actions = ['CREATE', 'UPDATE', 'DELETE', 'LOGIN'];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Audit Logs
          </h1>
          <p className="text-gray-600 mt-1">Full system activity trail</p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-gray-200 text-gray-700 shadow-sm">
          <Shield size={16} className="text-blue-600" />
          <span className="text-sm font-medium">{filtered.length} records</span>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search logs..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500"
          />
        </div>
        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500"
        >
          <option value="">All Actions</option>
          {actions.map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
        <select
          value={entityFilter}
          onChange={(e) => setEntityFilter(e.target.value)}
          className="px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500"
        >
          <option value="">All Entities</option>
          {entities.map((e) => (
            <option key={e} value={e}>{e}</option>
          ))}
        </select>
      </div>

      {/* Log Table */}
      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
        {isLoading ? (
          <div className="flex items-center justify-center h-48 text-gray-500">
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
              Loading audit logs...
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-gray-500">
            <Shield size={40} className="mb-3 opacity-30 text-gray-400" />
            <p>No audit records found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  {['Time', 'Action', 'Entity', 'Actor', 'IP Address'].map((h) => (
                    <th key={h} className="px-5 py-3.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filtered.map((log, idx) => (
                  <tr
                    key={log.id}
                    className="hover:bg-blue-50/50 transition-colors"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2 text-sm text-gray-900">
                        <Clock size={13} className="text-gray-400" />
                        {formatDate(log.action_time)}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={`inline-flex px-2.5 py-1 rounded-lg text-xs font-semibold ${ACTION_COLORS[log.action_type] || 'bg-gray-100 text-gray-800'}`}>
                        {log.action_type}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2 text-sm text-gray-900">
                        <FileText size={13} className="text-gray-400" />
                        <span className="font-medium">{log.entity_name}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2 text-sm text-gray-900">
                        <User size={13} className="text-gray-400" />
                        {log.actor_user_id || '—'}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-sm text-gray-500 font-mono text-xs">
                      {log.ip_address || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
