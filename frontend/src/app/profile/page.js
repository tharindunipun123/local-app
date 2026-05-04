'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import toast from 'react-hot-toast';
import { FiUser, FiMail, FiPhone, FiShield, FiEdit2 } from 'react-icons/fi';

export default function ProfilePage() {
  const { user, fetchUser } = useAuth();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ full_name: '', phone: '' });

  useEffect(() => {
    if (!user) { router.push('/login'); return; }
    setForm({ full_name: user.full_name || '', phone: user.phone || '' });
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSave = async () => {
    try {
      await api.patch('/users/me', form);
      toast.success('Profile updated');
      setEditing(false);
      fetchUser();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed');
    }
  };

  if (!user) return null;

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-3xl font-bold text-foreground mb-6">My Profile</h1>
      <div className="bg-card-bg rounded-2xl border border-border p-6 sm:p-8">
        <div className="flex items-center gap-4 mb-8 pb-6 border-b border-border">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-white text-2xl font-bold">
            {user.full_name?.[0]?.toUpperCase() || 'U'}
          </div>
          <div>
            <h2 className="text-xl font-bold text-foreground">{user.full_name}</h2>
            <span className="inline-block px-2 py-0.5 text-xs rounded-full bg-primary/10 text-primary capitalize">{user.role}</span>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-3 p-3 bg-background rounded-xl">
            <FiMail className="text-muted" size={18} />
            <div><p className="text-xs text-muted">Email</p><p className="text-sm font-medium">{user.email}</p></div>
          </div>
          <div className="flex items-center gap-3 p-3 bg-background rounded-xl">
            <FiPhone className="text-muted" size={18} />
            <div className="flex-1">
              <p className="text-xs text-muted">Phone</p>
              {editing ? <input value={form.phone} onChange={(e) => setForm(p => ({...p, phone: e.target.value}))} className="text-sm font-medium bg-transparent border-b border-primary focus:outline-none w-full" /> : <p className="text-sm font-medium">{user.phone || 'Not set'}</p>}
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 bg-background rounded-xl">
            <FiUser className="text-muted" size={18} />
            <div className="flex-1">
              <p className="text-xs text-muted">Full Name</p>
              {editing ? <input value={form.full_name} onChange={(e) => setForm(p => ({...p, full_name: e.target.value}))} className="text-sm font-medium bg-transparent border-b border-primary focus:outline-none w-full" /> : <p className="text-sm font-medium">{user.full_name}</p>}
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 bg-background rounded-xl">
            <FiShield className="text-muted" size={18} />
            <div>
              <p className="text-xs text-muted">KYC Status</p>
              <span className={`text-sm font-medium ${user.kyc_status === 'approved' ? 'text-success' : user.kyc_status === 'pending' ? 'text-warning' : 'text-danger'}`}>{user.kyc_status || 'Not Submitted'}</span>
            </div>
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          {editing ? (
            <>
              <button onClick={() => setEditing(false)} className="flex-1 py-2.5 border border-border rounded-xl font-medium">Cancel</button>
              <button onClick={handleSave} className="flex-1 py-2.5 bg-primary text-white rounded-xl font-medium">Save</button>
            </>
          ) : (
            <>
              <button onClick={() => setEditing(true)} className="flex-1 py-2.5 border border-border rounded-xl font-medium flex items-center justify-center gap-2"><FiEdit2 size={14} /> Edit Profile</button>
              {user.kyc_status !== 'approved' && <button onClick={() => router.push('/kyc')} className="flex-1 py-2.5 bg-primary text-white rounded-xl font-medium">Complete KYC</button>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
