import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { AlertCircle, CheckCircle2, Shield, Users } from 'lucide-react';

const ROLE_OPTIONS = ['ADMIN', 'STAFF', 'AUDITOR'];

export default function StaffAccounts() {
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [form, setForm] = useState({
    username: '',
    password: '',
    first_name: '',
    last_name: '',
    email: '',
    role: 'STAFF',
  });

  const fetchProfiles = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await axios.get('/api/user-profiles/');
      setProfiles(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load staff accounts. Admin login required.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfiles();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      await axios.post('/api/user-profiles/create_account/', form);
      setSuccess('Account created successfully.');
      setForm({
        username: '',
        password: '',
        first_name: '',
        last_name: '',
        email: '',
        role: 'STAFF',
      });
      fetchProfiles();
    } catch (err) {
      const data = err.response?.data;
      if (typeof data === 'object' && data !== null) {
        const first = data.error || Object.values(data)[0];
        setError(Array.isArray(first) ? first[0] : String(first));
      } else {
        setError('Failed to create account.');
      }
    }
  };

  const changeRole = async (profileId, role) => {
    setError('');
    setSuccess('');
    try {
      await axios.patch(`/api/user-profiles/${profileId}/`, { role });
      setSuccess('Role updated.');
      setProfiles((prev) => prev.map((p) => (p.id === profileId ? { ...p, role } : p)));
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to update role.');
    }
  };

  const inputClass = 'w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-white outline-none focus:border-blue-500/40';

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Shield className="text-blue-400" size={26} />
        <h1 className="text-3xl font-black text-white tracking-tight">Staff Account Management</h1>
      </div>

      {error && (
        <div className="p-3 rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 flex items-center gap-2">
          <AlertCircle size={16} /> {error}
        </div>
      )}

      {success && (
        <div className="p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 flex items-center gap-2">
          <CheckCircle2 size={16} /> {success}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 bg-white/[0.02] border border-white/10 rounded-2xl p-5">
          <h2 className="text-white font-bold mb-4 flex items-center gap-2"><Users size={18} /> Create Account</h2>
          <form onSubmit={handleCreate} className="space-y-3">
            <input className={inputClass} placeholder="Username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required />
            <input className={inputClass} placeholder="Password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
            <input className={inputClass} placeholder="First Name" value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
            <input className={inputClass} placeholder="Last Name" value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
            <input className={inputClass} placeholder="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <select className={inputClass} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              {ROLE_OPTIONS.map((role) => (
                <option key={role} value={role} className="bg-gray-900">{role}</option>
              ))}
            </select>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold transition">Create</button>
          </form>
        </div>

        <div className="lg:col-span-2 bg-white/[0.02] border border-white/10 rounded-2xl p-5">
          <h2 className="text-white font-bold mb-4">Existing Profiles</h2>
          {loading ? (
            <p className="text-gray-400">Loading...</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="text-gray-500 border-b border-white/10">
                    <th className="py-2 pr-3">Username</th>
                    <th className="py-2 pr-3">Name</th>
                    <th className="py-2 pr-3">Email</th>
                    <th className="py-2 pr-3">Role</th>
                  </tr>
                </thead>
                <tbody>
                  {profiles.map((p) => (
                    <tr key={p.id} className="border-b border-white/5">
                      <td className="py-2 pr-3 text-white">{p.username}</td>
                      <td className="py-2 pr-3 text-gray-300">{[p.first_name, p.last_name].filter(Boolean).join(' ') || '-'}</td>
                      <td className="py-2 pr-3 text-gray-400">{p.email || '-'}</td>
                      <td className="py-2 pr-3">
                        <select
                          className="bg-black/40 border border-white/10 rounded-lg px-2 py-1 text-white"
                          value={p.role}
                          onChange={(e) => changeRole(p.id, e.target.value)}
                        >
                          {ROLE_OPTIONS.map((role) => (
                            <option key={role} value={role} className="bg-gray-900">{role}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                  {profiles.length === 0 && (
                    <tr>
                      <td colSpan="4" className="py-4 text-gray-500">No profiles found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
