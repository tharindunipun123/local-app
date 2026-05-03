'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import toast from 'react-hot-toast';
import { FiUsers, FiSearch, FiHeart, FiMapPin, FiUser, FiLock } from 'react-icons/fi';

export default function MatrimonialPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ gender: '', religion: '', district: '', age_min: '', age_max: '' });

  const fetchProfiles = async () => {
    setLoading(true);
    try {
      const params = {};
      Object.entries(filters).forEach(([k, v]) => { if (v) params[k] = v; });
      const res = await api.get('/matrimonial/profiles', { params });
      setProfiles(res.data.data || []);
    } catch { setProfiles([]); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    if (!user) { router.push('/login'); return; }
    fetchProfiles();
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleUnlock = async (profileId) => {
    try {
      await api.post(`/matrimonial/unlock/${profileId}`);
      toast.success('Profile unlocked!');
      fetchProfiles();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to unlock');
    }
  };

  const calculateAge = (dob) => {
    const today = new Date();
    const birth = new Date(dob);
    let age = today.getFullYear() - birth.getFullYear();
    if (today.getMonth() < birth.getMonth() || (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate())) age--;
    return age;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-foreground flex items-center gap-2"><FiHeart className="text-pink-500" /> Matrimonial</h1>
          <p className="text-muted mt-1">Find your perfect match</p>
        </div>
        <button onClick={() => router.push('/matrimonial/profile')} className="px-5 py-2.5 bg-gradient-to-r from-pink-500 to-rose-500 text-white font-medium rounded-xl hover:opacity-90 shadow-md">
          My Profile
        </button>
      </div>

      {/* Filters */}
      <div className="bg-card-bg rounded-2xl border border-border p-4 mb-6">
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <select value={filters.gender} onChange={(e) => setFilters(prev => ({ ...prev, gender: e.target.value }))} className="px-3 py-2 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/50">
            <option value="">All Genders</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>
          <select value={filters.religion} onChange={(e) => setFilters(prev => ({ ...prev, religion: e.target.value }))} className="px-3 py-2 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/50">
            <option value="">All Religions</option>
            <option value="buddhist">Buddhist</option>
            <option value="hindu">Hindu</option>
            <option value="muslim">Muslim</option>
            <option value="christian">Christian</option>
            <option value="other">Other</option>
          </select>
          <input value={filters.district} onChange={(e) => setFilters(prev => ({ ...prev, district: e.target.value }))} placeholder="District" className="px-3 py-2 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
          <div className="flex gap-2">
            <input type="number" value={filters.age_min} onChange={(e) => setFilters(prev => ({ ...prev, age_min: e.target.value }))} placeholder="Min age" className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
            <input type="number" value={filters.age_max} onChange={(e) => setFilters(prev => ({ ...prev, age_max: e.target.value }))} placeholder="Max age" className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
          </div>
          <button onClick={fetchProfiles} className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary-dark">Search</button>
        </div>
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">{[...Array(8)].map((_, i) => <div key={i} className="h-64 skeleton rounded-2xl" />)}</div>
      ) : profiles.length === 0 ? (
        <div className="text-center py-20 bg-card-bg rounded-2xl border border-border">
          <FiUsers className="mx-auto mb-4 text-muted" size={48} />
          <h3 className="text-lg font-semibold">No profiles found</h3>
          <p className="text-muted mt-1">Try adjusting your filters</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {profiles.map(profile => (
            <div key={profile._id} className="bg-card-bg rounded-2xl border border-border overflow-hidden hover:shadow-xl transition-shadow">
              <div className="relative h-48 bg-gradient-to-br from-pink-100 to-rose-100 flex items-center justify-center">
                {profile.photos?.[0] ? (
                  <img src={profile.photos[0]} alt="" className="w-full h-full object-cover" />
                ) : (
                  <FiUser className="text-pink-300" size={48} />
                )}
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg text-xs font-semibold bg-white/90 text-foreground">
                  {profile.gender === 'male' ? 'Male' : 'Female'}
                </span>
              </div>
              <div className="p-4">
                <h3 className="font-semibold text-foreground">{profile.user_id?.full_name?.split(' ')[0] || 'Member'}</h3>
                <p className="text-sm text-muted mt-0.5">{calculateAge(profile.date_of_birth)} yrs, {profile.district}</p>
                <div className="flex flex-wrap gap-1 mt-2">
                  <span className="px-2 py-0.5 bg-primary/10 text-primary text-xs rounded-full">{profile.religion}</span>
                  {profile.occupation && <span className="px-2 py-0.5 bg-amber-100 text-amber-700 text-xs rounded-full">{profile.occupation}</span>}
                  {profile.education && <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs rounded-full">{profile.education}</span>}
                </div>
                <button onClick={() => handleUnlock(profile._id)} className="w-full mt-3 py-2 flex items-center justify-center gap-1 bg-gradient-to-r from-pink-500 to-rose-500 text-white rounded-xl text-sm font-medium hover:opacity-90">
                  <FiLock size={12} /> Unlock Profile (50 pts)
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
