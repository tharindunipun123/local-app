'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import toast from 'react-hot-toast';
import { FiShield, FiCheckCircle, FiClock, FiXCircle, FiArrowLeft } from 'react-icons/fi';
import Link from 'next/link';

export default function KYCPage() {
  const { user, fetchUser } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [kycStatus, setKycStatus] = useState(null);
  const [form, setForm] = useState({ nic_number: '', full_legal_name: '', date_of_birth: '', phone_number: '', address: '', bank_name: '', bank_branch: '', bank_account_number: '' });

  const fetchKycStatus = async () => {
    try {
      const res = await api.get('/auth/kyc/status');
      setKycStatus(res.data.data);
    } catch { /* ignore */ }
  };

  useEffect(() => {
    if (!user) { router.push('/login'); return; }
    fetchKycStatus();
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleChange = (e) => setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/auth/kyc/submit', form);
      toast.success('KYC submitted for review!');
      fetchUser();
      fetchKycStatus();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Submission failed');
    } finally { setLoading(false); }
  };

  if (!user) return null;

  if (user.kyc_status === 'approved') {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <FiCheckCircle className="mx-auto mb-4 text-success" size={48} />
        <h1 className="text-2xl font-bold text-foreground mb-2">KYC Approved</h1>
        <p className="text-muted">Your identity has been verified. You have full access to financial features.</p>
        <Link href="/wallet" className="inline-block mt-6 px-6 py-2.5 bg-primary text-white rounded-xl font-medium">Go to Wallet</Link>
      </div>
    );
  }

  if (user.kyc_status === 'pending') {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <FiClock className="mx-auto mb-4 text-warning" size={48} />
        <h1 className="text-2xl font-bold text-foreground mb-2">KYC Under Review</h1>
        <p className="text-muted">Your KYC submission is being reviewed. This usually takes 1-2 business days.</p>
        <Link href="/" className="inline-block mt-6 px-6 py-2.5 bg-primary text-white rounded-xl font-medium">Go Home</Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
      <Link href="/profile" className="inline-flex items-center gap-2 text-muted hover:text-foreground mb-6 text-sm"><FiArrowLeft size={16} /> Back to Profile</Link>
      <div className="bg-card-bg rounded-2xl border border-border p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center"><FiShield className="text-white" size={20} /></div>
          <div><h1 className="text-xl font-bold">KYC Verification</h1><p className="text-sm text-muted">Required for wallet and financial features</p></div>
        </div>

        {user.kyc_status === 'rejected' && (
          <div className="bg-danger/10 border border-danger/30 rounded-xl p-4 mb-6">
            <p className="text-sm font-medium text-danger flex items-center gap-2"><FiXCircle /> Your previous submission was rejected</p>
            <p className="text-sm text-muted mt-1">{kycStatus?.rejection_reason || 'Please resubmit with correct information.'}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div><label className="block text-sm font-medium mb-1.5">Full Legal Name</label><input name="full_legal_name" value={form.full_legal_name} onChange={handleChange} required className="w-full px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50" placeholder="As per NIC" /></div>
          <div><label className="block text-sm font-medium mb-1.5">NIC Number</label><input name="nic_number" value={form.nic_number} onChange={handleChange} required className="w-full px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50" placeholder="e.g., 200012345678" /></div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="block text-sm font-medium mb-1.5">Date of Birth</label><input name="date_of_birth" type="date" value={form.date_of_birth} onChange={handleChange} required className="w-full px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50" /></div>
            <div><label className="block text-sm font-medium mb-1.5">Phone Number</label><input name="phone_number" value={form.phone_number} onChange={handleChange} required className="w-full px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50" placeholder="+94 7X XXX XXXX" /></div>
          </div>
          <div><label className="block text-sm font-medium mb-1.5">Address</label><textarea name="address" value={form.address} onChange={handleChange} required rows={2} className="w-full px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none" placeholder="Full address" /></div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="block text-sm font-medium mb-1.5">Bank Name</label><input name="bank_name" value={form.bank_name} onChange={handleChange} className="w-full px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50" placeholder="e.g., BOC" /></div>
            <div><label className="block text-sm font-medium mb-1.5">Branch</label><input name="bank_branch" value={form.bank_branch} onChange={handleChange} className="w-full px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50" /></div>
          </div>
          <div><label className="block text-sm font-medium mb-1.5">Bank Account Number</label><input name="bank_account_number" value={form.bank_account_number} onChange={handleChange} className="w-full px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50" /></div>
          <button type="submit" disabled={loading} className="w-full py-3 bg-gradient-to-r from-primary to-secondary text-white font-semibold rounded-xl hover:opacity-90 shadow-lg disabled:opacity-50">{loading ? 'Submitting...' : 'Submit KYC'}</button>
        </form>
      </div>
    </div>
  );
}
