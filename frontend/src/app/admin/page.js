'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import toast from 'react-hot-toast';
import { FiUsers, FiCalendar, FiShield, FiShoppingBag, FiDollarSign, FiGift, FiCheck, FiX, FiClock, FiTrendingUp, FiAlertCircle, FiMessageSquare } from 'react-icons/fi';

export default function AdminPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState('dashboard');
  const [dashboard, setDashboard] = useState(null);
  const [pendingEvents, setPendingEvents] = useState([]);
  const [kycQueue, setKycQueue] = useState([]);
  const [pendingVendors, setPendingVendors] = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboard = async () => {
    try { const res = await api.get('/admin/dashboard'); setDashboard(res.data.data); } catch { /* ignore */ }
    finally { setLoading(false); }
  };

  const fetchPendingEvents = async () => { try { const res = await api.get('/admin/events/pending'); setPendingEvents(res.data.data || []); } catch {} };
  const fetchKycQueue = async () => { try { const res = await api.get('/admin/kyc/queue'); setKycQueue(res.data.data || []); } catch {} };
  const fetchPendingVendors = async () => { try { const res = await api.get('/admin/vendors/pending'); setPendingVendors(res.data.data || []); } catch {} };
  const fetchWithdrawals = async () => { try { const res = await api.get('/admin/withdrawals'); setWithdrawals(res.data.data || []); } catch {} };
  const fetchUsers = async () => { try { const res = await api.get('/admin/users'); setUsers(res.data.data || []); } catch {} };

  useEffect(() => {
    if (!user || user.role !== 'admin') { router.push('/'); return; }
    fetchDashboard();
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (tab === 'events') fetchPendingEvents();
    else if (tab === 'kyc') fetchKycQueue();
    else if (tab === 'vendors') fetchPendingVendors();
    else if (tab === 'withdrawals') fetchWithdrawals();
    else if (tab === 'users') fetchUsers();
  }, [tab]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleEventStatus = async (id, status, reason = '') => {
    try { await api.patch(`/admin/events/${id}/status`, { status, reason }); toast.success(`Event ${status}`); fetchPendingEvents(); fetchDashboard(); } catch (e) { toast.error('Failed'); }
  };

  const handleKycStatus = async (id, status, reason = '') => {
    try { await api.patch(`/admin/kyc/${id}`, { status, reason }); toast.success(`KYC ${status}`); fetchKycQueue(); fetchDashboard(); } catch (e) { toast.error('Failed'); }
  };

  const handleVendorStatus = async (id, status) => {
    try { await api.patch(`/admin/vendors/${id}/status`, { status }); toast.success(`Vendor ${status}`); fetchPendingVendors(); fetchDashboard(); } catch (e) { toast.error('Failed'); }
  };

  const handleWithdrawal = async (id, action) => {
    try { await api.patch(`/admin/withdrawals/${id}`, { action }); toast.success(`Withdrawal ${action}d`); fetchWithdrawals(); fetchDashboard(); } catch (e) { toast.error('Failed'); }
  };

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: FiTrendingUp },
    { id: 'events', label: 'Events', icon: FiCalendar, badge: dashboard?.pending_approvals?.events },
    { id: 'kyc', label: 'KYC', icon: FiShield, badge: dashboard?.pending_approvals?.kyc },
    { id: 'vendors', label: 'Vendors', icon: FiShoppingBag, badge: dashboard?.pending_approvals?.vendors },
    { id: 'withdrawals', label: 'Withdrawals', icon: FiDollarSign, badge: dashboard?.pending_approvals?.withdrawals },
    { id: 'users', label: 'Users', icon: FiUsers },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold text-foreground mb-6">Admin Panel</h1>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto mb-6 pb-1">
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${tab === t.id ? 'bg-primary text-white shadow-md' : 'bg-card-bg border border-border text-muted hover:text-foreground'}`}>
            <t.icon size={16} /> {t.label}
            {t.badge > 0 && <span className="w-5 h-5 rounded-full bg-danger text-white text-xs flex items-center justify-center">{t.badge}</span>}
          </button>
        ))}
      </div>

      {/* Dashboard Tab */}
      {tab === 'dashboard' && (
        <div>
          {loading ? <div className="grid sm:grid-cols-4 gap-4">{[...Array(8)].map((_, i) => <div key={i} className="h-24 skeleton rounded-2xl" />)}</div> : dashboard && (
            <>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                <div className="bg-card-bg rounded-2xl border border-border p-5"><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center"><FiUsers className="text-blue-600" /></div><div><p className="text-2xl font-bold">{dashboard.users?.total || 0}</p><p className="text-sm text-muted">Total Users</p></div></div></div>
                <div className="bg-card-bg rounded-2xl border border-border p-5"><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-xl bg-green-100 flex items-center justify-center"><FiCalendar className="text-green-600" /></div><div><p className="text-2xl font-bold">{dashboard.events?.active || 0}</p><p className="text-sm text-muted">Active Events</p></div></div></div>
                <div className="bg-card-bg rounded-2xl border border-border p-5"><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-xl bg-purple-100 flex items-center justify-center"><FiShoppingBag className="text-purple-600" /></div><div><p className="text-2xl font-bold">{dashboard.vendors?.active || 0}</p><p className="text-sm text-muted">Active Vendors</p></div></div></div>
                <div className="bg-card-bg rounded-2xl border border-border p-5"><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center"><FiAlertCircle className="text-amber-600" /></div><div><p className="text-2xl font-bold">{(dashboard.pending_approvals?.events || 0) + (dashboard.pending_approvals?.kyc || 0) + (dashboard.pending_approvals?.vendors || 0)}</p><p className="text-sm text-muted">Pending Approvals</p></div></div></div>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="bg-card-bg rounded-2xl border border-border p-6"><h3 className="font-semibold mb-3">Wallet Activity (7 days)</h3><div className="space-y-2"><div className="flex justify-between"><span className="text-muted text-sm">Deposits</span><span className="font-medium">Rs. {(dashboard.wallet_activity?.last_7_days?.deposits || 0).toLocaleString()}</span></div><div className="flex justify-between"><span className="text-muted text-sm">Transfers</span><span className="font-medium">Rs. {(dashboard.wallet_activity?.last_7_days?.transfers || 0).toLocaleString()}</span></div></div></div>
                <div className="bg-card-bg rounded-2xl border border-border p-6"><h3 className="font-semibold mb-3">Wallet Activity (30 days)</h3><div className="space-y-2"><div className="flex justify-between"><span className="text-muted text-sm">Deposits</span><span className="font-medium">Rs. {(dashboard.wallet_activity?.last_30_days?.deposits || 0).toLocaleString()}</span></div><div className="flex justify-between"><span className="text-muted text-sm">Transfers</span><span className="font-medium">Rs. {(dashboard.wallet_activity?.last_30_days?.transfers || 0).toLocaleString()}</span></div></div></div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Events Tab */}
      {tab === 'events' && (
        <div className="bg-card-bg rounded-2xl border border-border overflow-hidden">
          <div className="p-6 border-b border-border"><h2 className="font-bold text-lg">Pending Event Approvals</h2></div>
          {pendingEvents.length === 0 ? <div className="p-8 text-center text-muted">No pending events</div> : (
            <div className="divide-y divide-border">
              {pendingEvents.map(evt => (
                <div key={evt._id} className="p-4 flex items-start gap-4">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-foreground">{evt.title}</p>
                    <p className="text-sm text-muted mt-0.5 line-clamp-2">{evt.description}</p>
                    <p className="text-xs text-muted mt-1">By: {evt.created_by?.full_name} • {evt.category}</p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button onClick={() => handleEventStatus(evt._id, 'approved')} className="px-3 py-1.5 bg-success text-white rounded-lg text-sm font-medium hover:opacity-90 flex items-center gap-1"><FiCheck size={14} /> Approve</button>
                    <button onClick={() => { const r = prompt('Rejection reason?'); if (r) handleEventStatus(evt._id, 'rejected', r); }} className="px-3 py-1.5 bg-danger text-white rounded-lg text-sm font-medium hover:opacity-90 flex items-center gap-1"><FiX size={14} /> Reject</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* KYC Tab */}
      {tab === 'kyc' && (
        <div className="bg-card-bg rounded-2xl border border-border overflow-hidden">
          <div className="p-6 border-b border-border"><h2 className="font-bold text-lg">KYC Review Queue</h2></div>
          {kycQueue.length === 0 ? <div className="p-8 text-center text-muted">No pending KYC submissions</div> : (
            <div className="divide-y divide-border">
              {kycQueue.map(kyc => (
                <div key={kyc._id} className="p-4 flex items-start gap-4">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold">{kyc.user_id?.full_name}</p>
                    <p className="text-sm text-muted">{kyc.user_id?.email}</p>
                    <div className="flex gap-4 mt-2 text-xs text-muted">
                      <span>NIC: {kyc.nic_number}</span>
                      {kyc.bank_name && <span>Bank: {kyc.bank_name}</span>}
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button onClick={() => handleKycStatus(kyc._id, 'approved')} className="px-3 py-1.5 bg-success text-white rounded-lg text-sm font-medium hover:opacity-90"><FiCheck className="inline" size={14} /> Approve</button>
                    <button onClick={() => { const r = prompt('Rejection reason?'); if (r) handleKycStatus(kyc._id, 'rejected', r); }} className="px-3 py-1.5 bg-danger text-white rounded-lg text-sm font-medium hover:opacity-90"><FiX className="inline" size={14} /> Reject</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Vendors Tab */}
      {tab === 'vendors' && (
        <div className="bg-card-bg rounded-2xl border border-border overflow-hidden">
          <div className="p-6 border-b border-border"><h2 className="font-bold text-lg">Pending Vendor Approvals</h2></div>
          {pendingVendors.length === 0 ? <div className="p-8 text-center text-muted">No pending vendors</div> : (
            <div className="divide-y divide-border">
              {pendingVendors.map(v => (
                <div key={v._id} className="p-4 flex items-start gap-4">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold">{v.business_name}</p>
                    <p className="text-sm text-muted">{v.user_id?.full_name} • {v.category}</p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button onClick={() => handleVendorStatus(v._id, 'approved')} className="px-3 py-1.5 bg-success text-white rounded-lg text-sm font-medium"><FiCheck className="inline" size={14} /> Approve</button>
                    <button onClick={() => handleVendorStatus(v._id, 'rejected')} className="px-3 py-1.5 bg-danger text-white rounded-lg text-sm font-medium"><FiX className="inline" size={14} /> Reject</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Withdrawals Tab */}
      {tab === 'withdrawals' && (
        <div className="bg-card-bg rounded-2xl border border-border overflow-hidden">
          <div className="p-6 border-b border-border"><h2 className="font-bold text-lg">Pending Withdrawals</h2></div>
          {withdrawals.length === 0 ? <div className="p-8 text-center text-muted">No pending withdrawals</div> : (
            <div className="divide-y divide-border">
              {withdrawals.map(w => (
                <div key={w._id} className="p-4 flex items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold">{w.from_user?.full_name}</p>
                    <p className="text-sm font-medium text-primary">Rs. {w.amount?.toLocaleString()}</p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button onClick={() => handleWithdrawal(w._id, 'complete')} className="px-3 py-1.5 bg-success text-white rounded-lg text-sm font-medium"><FiCheck className="inline" size={14} /> Complete</button>
                    <button onClick={() => handleWithdrawal(w._id, 'reject')} className="px-3 py-1.5 bg-danger text-white rounded-lg text-sm font-medium"><FiX className="inline" size={14} /> Reject</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Users Tab */}
      {tab === 'users' && (
        <div className="bg-card-bg rounded-2xl border border-border overflow-hidden">
          <div className="p-6 border-b border-border"><h2 className="font-bold text-lg">User Management</h2></div>
          {users.length === 0 ? <div className="p-8 text-center text-muted">No users found</div> : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-border bg-background"><th className="text-left p-3 font-medium text-muted">Name</th><th className="text-left p-3 font-medium text-muted">Email</th><th className="text-left p-3 font-medium text-muted">Role</th><th className="text-left p-3 font-medium text-muted">KYC</th><th className="text-left p-3 font-medium text-muted">Status</th></tr></thead>
                <tbody className="divide-y divide-border">
                  {users.map(u => (
                    <tr key={u._id} className="hover:bg-primary/5">
                      <td className="p-3 font-medium">{u.full_name}</td>
                      <td className="p-3 text-muted">{u.email}</td>
                      <td className="p-3"><span className="px-2 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary capitalize">{u.role}</span></td>
                      <td className="p-3"><span className={`px-2 py-0.5 rounded-full text-xs font-medium ${u.kyc_status === 'approved' ? 'bg-success/10 text-success' : u.kyc_status === 'pending' ? 'bg-warning/10 text-warning' : 'bg-gray-100 text-gray-500'}`}>{u.kyc_status}</span></td>
                      <td className="p-3"><span className={`px-2 py-0.5 rounded-full text-xs font-medium ${u.is_active ? 'bg-success/10 text-success' : 'bg-danger/10 text-danger'}`}>{u.is_active ? 'Active' : 'Inactive'}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
