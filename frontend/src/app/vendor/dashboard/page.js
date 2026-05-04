'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import toast from 'react-hot-toast';
import { FiShoppingBag, FiStar, FiUsers, FiCreditCard, FiPlus, FiGift } from 'react-icons/fi';

export default function VendorDashboardPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [vendor, setVendor] = useState(null);
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showProgramModal, setShowProgramModal] = useState(false);
  const [showGrantModal, setShowGrantModal] = useState(false);
  const [programForm, setProgramForm] = useState({ program_name: '', description: '', earn_rule_spend_amount: 100, earn_rule_points: 1 });
  const [grantForm, setGrantForm] = useState({ program_id: '', user_email: '', points: '' });

  const fetchData = async () => {
    try {
      const [vendorRes, progRes] = await Promise.all([
        api.get('/vendors/me'),
        api.get('/vendors/loyalty-programs'),
      ]);
      setVendor(vendorRes.data.data);
      setPrograms(progRes.data.data || []);
    } catch (e) {
      console.error(e);
    } finally { setLoading(false); }
  };

  useEffect(() => {
    if (!user || user.role !== 'vendor') { router.push('/'); return; }
    fetchData();
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  const createProgram = async (e) => {
    e.preventDefault();
    try {
      await api.post('/vendors/loyalty-programs', {
        program_name: programForm.program_name,
        description: programForm.description,
        earn_rule: { spend_amount: parseFloat(programForm.earn_rule_spend_amount), points: parseInt(programForm.earn_rule_points) },
      });
      toast.success('Loyalty program created!');
      setShowProgramModal(false);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed');
    }
  };

  const grantPoints = async (e) => {
    e.preventDefault();
    try {
      await api.post('/vendors/grant-points', {
        program_id: grantForm.program_id,
        user_identifier: grantForm.user_email,
        points: parseInt(grantForm.points),
      });
      toast.success('Points granted!');
      setShowGrantModal(false);
      setGrantForm({ program_id: '', user_email: '', points: '' });
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed');
    }
  };

  if (loading) return <div className="max-w-5xl mx-auto px-4 py-8"><div className="h-48 skeleton rounded-2xl" /></div>;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Vendor Dashboard</h1>
          <p className="text-muted mt-1">{vendor?.business_name}</p>
        </div>
        <span className={`px-3 py-1 rounded-full text-sm font-semibold ${vendor?.status === 'approved' ? 'bg-success/10 text-success' : 'bg-warning/10 text-warning'}`}>{vendor?.status}</span>
      </div>

      {/* Stats */}
      <div className="grid sm:grid-cols-3 gap-4 mb-8">
        <div className="bg-card-bg rounded-2xl border border-border p-6">
          <div className="flex items-center gap-3"><div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center"><FiCreditCard className="text-primary" /></div><div><p className="text-2xl font-bold">{vendor?.wallet ? `Rs. ${vendor.wallet.cash_balance?.toLocaleString()}` : '0'}</p><p className="text-sm text-muted">Cash Balance</p></div></div>
        </div>
        <div className="bg-card-bg rounded-2xl border border-border p-6">
          <div className="flex items-center gap-3"><div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center"><FiStar className="text-amber-600" /></div><div><p className="text-2xl font-bold">{programs.length}</p><p className="text-sm text-muted">Loyalty Programs</p></div></div>
        </div>
        <div className="bg-card-bg rounded-2xl border border-border p-6">
          <div className="flex items-center gap-3"><div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center"><FiUsers className="text-emerald-600" /></div><div><p className="text-2xl font-bold">{vendor?.category}</p><p className="text-sm text-muted">Category</p></div></div>
        </div>
      </div>

      {/* Loyalty Programs */}
      <div className="bg-card-bg rounded-2xl border border-border">
        <div className="p-6 border-b border-border flex items-center justify-between">
          <h2 className="text-lg font-bold">Loyalty Programs</h2>
          <div className="flex gap-2">
            <button onClick={() => setShowGrantModal(true)} className="px-4 py-2 bg-amber-500 text-white rounded-xl text-sm font-medium hover:opacity-90"><FiGift className="inline mr-1" /> Grant Points</button>
            <button onClick={() => setShowProgramModal(true)} className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary-dark"><FiPlus className="inline mr-1" /> New Program</button>
          </div>
        </div>
        {programs.length === 0 ? (
          <div className="p-8 text-center text-muted">No loyalty programs yet</div>
        ) : (
          <div className="divide-y divide-border">
            {programs.map(prog => (
              <div key={prog._id} className="p-4 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-foreground">{prog.program_name}</p>
                  <p className="text-sm text-muted">Spend Rs. {prog.earn_rule?.spend_amount} = {prog.earn_rule?.points} pts</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium">{prog.points_pool || 0} pts pool</p>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${prog.is_active ? 'bg-success/10 text-success' : 'bg-gray-100 text-gray-500'}`}>{prog.is_active ? 'Active' : 'Inactive'}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Program Modal */}
      {showProgramModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-card-bg rounded-2xl border border-border p-6 w-full max-w-md">
            <h3 className="text-lg font-bold mb-4">Create Loyalty Program</h3>
            <form onSubmit={createProgram} className="space-y-4">
              <div><label className="block text-sm font-medium mb-1.5">Program Name</label><input value={programForm.program_name} onChange={(e) => setProgramForm(p => ({...p, program_name: e.target.value}))} required className="w-full px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50" /></div>
              <div><label className="block text-sm font-medium mb-1.5">Description</label><input value={programForm.description} onChange={(e) => setProgramForm(p => ({...p, description: e.target.value}))} className="w-full px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50" /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="block text-sm font-medium mb-1.5">Spend Amount (LKR)</label><input type="number" value={programForm.earn_rule_spend_amount} onChange={(e) => setProgramForm(p => ({...p, earn_rule_spend_amount: e.target.value}))} className="w-full px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50" /></div>
                <div><label className="block text-sm font-medium mb-1.5">Points Earned</label><input type="number" value={programForm.earn_rule_points} onChange={(e) => setProgramForm(p => ({...p, earn_rule_points: e.target.value}))} className="w-full px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50" /></div>
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowProgramModal(false)} className="flex-1 py-2.5 border border-border rounded-xl font-medium">Cancel</button>
                <button type="submit" className="flex-1 py-2.5 bg-primary text-white rounded-xl font-medium">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Grant Points Modal */}
      {showGrantModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-card-bg rounded-2xl border border-border p-6 w-full max-w-md">
            <h3 className="text-lg font-bold mb-4">Grant Loyalty Points</h3>
            <form onSubmit={grantPoints} className="space-y-4">
              <div><label className="block text-sm font-medium mb-1.5">Program</label><select value={grantForm.program_id} onChange={(e) => setGrantForm(p => ({...p, program_id: e.target.value}))} required className="w-full px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"><option value="">Select program</option>{programs.map(p => <option key={p._id} value={p._id}>{p.program_name}</option>)}</select></div>
              <div><label className="block text-sm font-medium mb-1.5">User Email</label><input value={grantForm.user_email} onChange={(e) => setGrantForm(p => ({...p, user_email: e.target.value}))} required className="w-full px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50" placeholder="user@email.com" /></div>
              <div><label className="block text-sm font-medium mb-1.5">Points</label><input type="number" min={1} value={grantForm.points} onChange={(e) => setGrantForm(p => ({...p, points: e.target.value}))} required className="w-full px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50" /></div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowGrantModal(false)} className="flex-1 py-2.5 border border-border rounded-xl font-medium">Cancel</button>
                <button type="submit" className="flex-1 py-2.5 bg-amber-500 text-white rounded-xl font-medium">Grant Points</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
