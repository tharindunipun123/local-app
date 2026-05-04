'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { FiArrowLeft, FiHeart } from 'react-icons/fi';
import Link from 'next/link';

export default function MatrimonialProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    gender: 'male', date_of_birth: '', religion: 'buddhist', ethnicity: 'sinhalese',
    district: '', city: '', education: 'bachelors', occupation: '', height_cm: '',
    income_range: 'not_specified', about_me: '', hobbies: '', family_details: '', expectations: '',
  });

  const handleChange = (e) => setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = { ...form, height_cm: form.height_cm ? parseInt(form.height_cm) : undefined, hobbies: form.hobbies ? form.hobbies.split(',').map(h => h.trim()) : [] };
      await api.post('/matrimonial/profile', data);
      toast.success('Matrimonial profile created!');
      router.push('/matrimonial');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create profile');
    } finally { setLoading(false); }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      <Link href="/matrimonial" className="inline-flex items-center gap-2 text-muted hover:text-foreground mb-6 text-sm"><FiArrowLeft size={16} /> Back</Link>
      <div className="bg-card-bg rounded-2xl border border-border p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-pink-500 to-rose-500 flex items-center justify-center"><FiHeart className="text-white" size={20} /></div>
          <div><h1 className="text-xl font-bold">Create Matrimonial Profile</h1><p className="text-sm text-muted">Photos will be reviewed by admin</p></div>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div><label className="block text-sm font-medium mb-1.5">Gender</label><select name="gender" value={form.gender} onChange={handleChange} className="w-full px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"><option value="male">Male</option><option value="female">Female</option></select></div>
            <div><label className="block text-sm font-medium mb-1.5">Date of Birth</label><input name="date_of_birth" type="date" value={form.date_of_birth} onChange={handleChange} required className="w-full px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50" /></div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="block text-sm font-medium mb-1.5">Religion</label><select name="religion" value={form.religion} onChange={handleChange} className="w-full px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"><option value="buddhist">Buddhist</option><option value="hindu">Hindu</option><option value="muslim">Muslim</option><option value="christian">Christian</option><option value="other">Other</option></select></div>
            <div><label className="block text-sm font-medium mb-1.5">Ethnicity</label><select name="ethnicity" value={form.ethnicity} onChange={handleChange} className="w-full px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"><option value="sinhalese">Sinhalese</option><option value="tamil">Tamil</option><option value="muslim">Muslim</option><option value="burgher">Burgher</option><option value="malay">Malay</option><option value="other">Other</option></select></div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="block text-sm font-medium mb-1.5">District</label><input name="district" value={form.district} onChange={handleChange} required className="w-full px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50" placeholder="e.g., Colombo" /></div>
            <div><label className="block text-sm font-medium mb-1.5">City</label><input name="city" value={form.city} onChange={handleChange} className="w-full px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50" /></div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div><label className="block text-sm font-medium mb-1.5">Education</label><select name="education" value={form.education} onChange={handleChange} className="w-full px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"><option value="olevel">O-Level</option><option value="alevel">A-Level</option><option value="diploma">Diploma</option><option value="bachelors">Bachelors</option><option value="masters">Masters</option><option value="phd">PhD</option><option value="professional">Professional</option><option value="other">Other</option></select></div>
            <div><label className="block text-sm font-medium mb-1.5">Occupation</label><input name="occupation" value={form.occupation} onChange={handleChange} className="w-full px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50" /></div>
            <div><label className="block text-sm font-medium mb-1.5">Height (cm)</label><input name="height_cm" type="number" value={form.height_cm} onChange={handleChange} className="w-full px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50" /></div>
          </div>
          <div><label className="block text-sm font-medium mb-1.5">About Me</label><textarea name="about_me" value={form.about_me} onChange={handleChange} maxLength={500} rows={3} className="w-full px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none" placeholder="Tell about yourself..." /></div>
          <div><label className="block text-sm font-medium mb-1.5">Expectations</label><textarea name="expectations" value={form.expectations} onChange={handleChange} maxLength={500} rows={3} className="w-full px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none" placeholder="What are you looking for..." /></div>
          <button type="submit" disabled={loading} className="w-full py-3 bg-gradient-to-r from-pink-500 to-rose-500 text-white font-semibold rounded-xl hover:opacity-90 shadow-lg disabled:opacity-50">{loading ? 'Creating...' : 'Create Profile'}</button>
        </form>
      </div>
    </div>
  );
}
