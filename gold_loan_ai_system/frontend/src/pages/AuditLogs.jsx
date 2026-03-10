import React, { useEffect, useState } from 'react';
import { AlertCircle, FileSearch, RefreshCw } from 'lucide-react';

export default function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchLogs = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/audit-logs/');
      if (!res.ok) throw new Error(`Failed to fetch logs (${res.status})`);
      const data = await res.json();
      setLogs(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e.message || 'Failed to load logs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
          <FileSearch className="text-indigo-400" size={28} /> Audit Logs
        </h1>
        <button onClick={fetchLogs} className="px-4 py-2 rounded-xl border border-white/10 text-gray-300 hover:bg-white/5 flex items-center gap-2">
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 flex items-center gap-2">
          <AlertCircle size={16} /> {error}
        </div>
      )}

      <div className="bg-white/[0.02] border border-white/10 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-gray-500 border-b border-white/10">
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Model</th>
                <th className="px-4 py-3">Object ID</th>
                <th className="px-4 py-3">Changes</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td className="px-4 py-6 text-gray-400" colSpan="6">Loading...</td></tr>
              ) : logs.length === 0 ? (
                <tr><td className="px-4 py-6 text-gray-500" colSpan="6">No logs found.</td></tr>
              ) : (
                logs.map((l) => (
                  <tr key={l.id} className="border-b border-white/5 align-top">
                    <td className="px-4 py-3 text-gray-300 whitespace-nowrap">{new Date(l.timestamp).toLocaleString()}</td>
                    <td className="px-4 py-3 text-white">{l.user || '-'}</td>
                    <td className="px-4 py-3 text-emerald-300">{l.action}</td>
                    <td className="px-4 py-3 text-gray-300">{l.model_name}</td>
                    <td className="px-4 py-3 text-gray-300">{l.object_id}</td>
                    <td className="px-4 py-3 text-gray-400 text-xs max-w-[420px] break-words">{l.changes}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
