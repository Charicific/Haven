import { useState, useEffect } from 'react';
import { Shield, LogOut, Users, Building2, BarChart3, Check, X, ChevronDown, ChevronUp, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const StatCard = ({ label, value, color }: { label: string; value: number; color: string }) => (
  <div className={`bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col gap-1`}>
    <p className="text-slate-500 text-xs font-medium uppercase tracking-wider">{label}</p>
    <p className={`text-3xl font-bold ${color}`}>{value}</p>
  </div>
);

const AdminHub = () => {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<'hospitals' | 'stats' | 'users'>('hospitals');

  // Hospitals queue
  const [hospitals, setHospitals] = useState<any[]>([]);
  const [hospitalsLoading, setHospitalsLoading] = useState(true);
  const [expandedHospital, setExpandedHospital] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectingId, setRejectingId] = useState<string | null>(null);

  // Stats
  const [stats, setStats] = useState<any>(null);

  // Users
  const [users, setUsers] = useState<any[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [usersLoading, setUsersLoading] = useState(false);

  const fetchHospitals = async () => {
    setHospitalsLoading(true);
    try {
      const res = await api.get('/admin/hospitals?status=pending');
      setHospitals(res.data.data || []);
    } catch { } finally { setHospitalsLoading(false); }
  };

  const fetchStats = async () => {
    try { const res = await api.get('/admin/stats'); setStats(res.data.data); } catch { }
  };

  const fetchUsers = async (q: string) => {
    setUsersLoading(true);
    try { const res = await api.get(`/admin/users?search=${q}`); setUsers(res.data.data || []); } catch { }
    finally { setUsersLoading(false); }
  };

  useEffect(() => { fetchHospitals(); fetchStats(); }, []);
  useEffect(() => { if (activeTab === 'users') fetchUsers(userSearch); }, [activeTab]);

  const handleApprove = async (id: string) => {
    setActionLoading(id);
    try { await api.post(`/admin/hospitals/${id}/approve`); setHospitals(h => h.filter(x => x.id !== id)); }
    catch { } finally { setActionLoading(null); }
  };

  const handleReject = async (id: string) => {
    setActionLoading(id);
    try {
      await api.post(`/admin/hospitals/${id}/reject`, { reason: rejectReason });
      setHospitals(h => h.filter(x => x.id !== id));
      setRejectingId(null);
      setRejectReason('');
    } catch { } finally { setActionLoading(null); }
  };

  const tabs = [
    { key: 'hospitals', label: 'Hospital Queue', icon: Building2 },
    { key: 'stats', label: 'System Stats', icon: BarChart3 },
    { key: 'users', label: 'Users', icon: Users },
  ];

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Nav */}
      <header className="h-14 flex items-center justify-between px-5 border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-10">
        <div className="flex items-center gap-2.5">
          <Shield className="w-5 h-5 text-violet-400" />
          <span className="text-white font-bold text-sm tracking-tight">Haven</span>
          <span className="text-violet-400 text-xs font-medium ml-1 bg-violet-500/10 px-2 py-0.5 rounded-full">ADMIN</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-slate-400 text-sm hidden sm:block">{user?.email}</span>
          <button onClick={logout} className="flex items-center gap-1.5 text-slate-500 hover:text-white text-xs transition px-2 py-1.5 hover:bg-slate-800 rounded-lg">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      <div className="max-w-5xl mx-auto p-5 md:p-8">
        {/* Tab bar */}
        <div className="flex gap-1 mb-6 bg-slate-900 border border-slate-800 rounded-xl p-1">
          {tabs.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setActiveTab(key as any)}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition ${activeTab === key ? 'bg-slate-800 text-white' : 'text-slate-500 hover:text-slate-300'}`}
            >
              <Icon className="w-4 h-4" /><span className="hidden sm:block">{label}</span>
            </button>
          ))}
        </div>

        {/* HOSPITAL QUEUE */}
        {activeTab === 'hospitals' && (
          <div>
            <h2 className="text-lg font-semibold text-white mb-4">Pending Hospital Applications</h2>
            {hospitalsLoading ? (
              <div className="flex items-center justify-center py-12"><Loader2 className="w-7 h-7 text-violet-400 animate-spin" /></div>
            ) : hospitals.length === 0 ? (
              <div className="text-center py-12 text-slate-500">
                <Check className="w-10 h-10 mx-auto mb-3 text-green-500 opacity-50" />
                No pending applications!
              </div>
            ) : (
              <div className="space-y-3">
                {hospitals.map(h => (
                  <div key={h.id} className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
                    {/* Summary row */}
                    <div className="flex items-center justify-between px-5 py-4">
                      <div>
                        <p className="text-white font-semibold">{h.name}</p>
                        <p className="text-slate-500 text-xs mt-0.5">{h.district}, {h.state} · {h.contact_email}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleApprove(h.id)}
                          disabled={actionLoading === h.id}
                          className="flex items-center gap-1.5 bg-green-600 hover:bg-green-500 disabled:opacity-60 text-white text-xs font-semibold px-3 py-2 rounded-lg transition"
                        >
                          {actionLoading === h.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />} Approve
                        </button>
                        <button
                          onClick={() => setRejectingId(rejectingId === h.id ? null : h.id)}
                          className="flex items-center gap-1.5 bg-slate-800 hover:bg-red-900/30 border border-slate-700 hover:border-red-500/50 text-slate-400 hover:text-red-400 text-xs font-semibold px-3 py-2 rounded-lg transition"
                        >
                          <X className="w-3 h-3" /> Reject
                        </button>
                        <button onClick={() => setExpandedHospital(expandedHospital === h.id ? null : h.id)} className="text-slate-500 hover:text-white transition ml-1">
                          {expandedHospital === h.id ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {/* Reject reason */}
                    {rejectingId === h.id && (
                      <div className="px-5 pb-4 border-t border-slate-800 pt-4 bg-slate-950">
                        <textarea value={rejectReason} onChange={e => setRejectReason(e.target.value)} placeholder="State reason for rejection..." className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg px-4 py-3 text-sm resize-none h-20 focus:outline-none focus:border-red-500 transition" />
                        <button onClick={() => handleReject(h.id)} disabled={!rejectReason || actionLoading === h.id} className="mt-2 bg-red-600 hover:bg-red-500 disabled:opacity-60 text-white text-xs font-semibold px-4 py-2 rounded-lg transition flex items-center gap-1.5">
                          {actionLoading === h.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <X className="w-3 h-3" />} Confirm Rejection
                        </button>
                      </div>
                    )}

                    {/* Expanded details */}
                    {expandedHospital === h.id && (
                      <div className="px-5 pb-5 border-t border-slate-800 pt-4 grid grid-cols-2 gap-3 text-sm">
                        {[['Admin Name', h.admin_name], ['Phone', h.contact_phone], ['License No.', h.license_number], ['Pincode', h.pincode], ['Coordinates', `${h.lat?.toFixed(4)}, ${h.lng?.toFixed(4)}`], ['Applied', new Date(h.created_at).toLocaleDateString()]].map(([label, val]) => (
                          <div key={label}>
                            <p className="text-slate-500 text-xs">{label}</p>
                            <p className="text-white font-medium">{val}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* STATS */}
        {activeTab === 'stats' && (
          <div>
            <h2 className="text-lg font-semibold text-white mb-4">System Overview</h2>
            {stats ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <StatCard label="Incidents Today" value={stats.incidents_today} color="text-red-400" />
                <StatCard label="Active Incidents" value={stats.active_incidents} color="text-orange-400" />
                <StatCard label="Hospitals" value={stats.hospitals_registered} color="text-blue-400" />
                <StatCard label="App Users" value={stats.users_registered} color="text-green-400" />
              </div>
            ) : (
              <div className="flex items-center justify-center py-12"><Loader2 className="w-7 h-7 text-violet-400 animate-spin" /></div>
            )}
          </div>
        )}

        {/* USERS */}
        {activeTab === 'users' && (
          <div>
            <h2 className="text-lg font-semibold text-white mb-4">User Management</h2>
            <div className="relative mb-4">
              <input
                id="admin-user-search"
                type="text"
                value={userSearch}
                onChange={e => { setUserSearch(e.target.value); fetchUsers(e.target.value); }}
                placeholder="Search by name..."
                className="w-full bg-slate-900 border border-slate-800 text-white placeholder-slate-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-violet-500 transition"
              />
            </div>
            {usersLoading ? (
              <div className="flex items-center justify-center py-12"><Loader2 className="w-7 h-7 text-violet-400 animate-spin" /></div>
            ) : (
              <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-slate-800/50">
                    <tr>
                      {['Name', 'Email', 'Phone', 'Registered'].map(h => <th key={h} className="text-left px-5 py-3 text-slate-400 font-medium text-xs uppercase tracking-wider">{h}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u, i) => (
                      <tr key={u.id} className={`border-t border-slate-800 hover:bg-slate-800/30 transition ${i % 2 === 0 ? '' : 'bg-slate-900/30'}`}>
                        <td className="px-5 py-3.5 text-white font-medium">{u.full_name}</td>
                        <td className="px-5 py-3.5 text-slate-400">{u.email}</td>
                        <td className="px-5 py-3.5 text-slate-400">{u.phone_number || '—'}</td>
                        <td className="px-5 py-3.5 text-slate-500 text-xs">{new Date(u.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                    {users.length === 0 && <tr><td colSpan={4} className="px-5 py-10 text-center text-slate-600">No users found.</td></tr>}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminHub;
