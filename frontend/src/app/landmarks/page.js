'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import api from '@/lib/api';
import { FiMapPin, FiSearch, FiStar, FiChevronRight } from 'react-icons/fi';

const districts = ['All', 'Colombo', 'Gampaha', 'Kandy', 'Galle', 'Matara', 'Jaffna', 'Trincomalee', 'Anuradhapura', 'Polonnaruwa', 'Sigiriya', 'Nuwara Eliya', 'Badulla', 'Ratnapura', 'Kurunegala', 'Hambantota'];
const categories = ['all', 'historical', 'religious', 'natural', 'beach', 'wildlife', 'urban', 'cultural', 'adventure', 'other'];

export default function LandmarksPage() {
  const [landmarks, setLandmarks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [district, setDistrict] = useState('');
  const [category, setCategory] = useState('all');

  const fetchLandmarks = async () => {
    setLoading(true);
    try {
      const params = { limit: 50 };
      if (type) params.type = type;
      if (district && district !== 'All') params.district = district;
      if (category !== 'all') params.category = category;
      if (search) params.search = search;
      const res = await api.get('/landmarks', { params });
      setLandmarks(res.data.data || []);
    } catch {
      setLandmarks([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLandmarks();
  }, [type, district, category]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground">Explore Sri Lanka</h1>
        <p className="text-muted mt-1">Discover landmarks and attractions across the island</p>
      </div>

      <div className="bg-card-bg rounded-2xl border border-border p-4 mb-6">
        <div className="flex gap-3 mb-4">
          <div className="relative flex-1">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={18} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && fetchLandmarks()} className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-background placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary/50" placeholder="Search landmarks..." />
          </div>
          <select value={type} onChange={(e) => setType(e.target.value)} className="px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50">
            <option value="">All Types</option>
            <option value="landmark">Landmarks</option>
            <option value="attraction">Attractions</option>
          </select>
          <select value={district} onChange={(e) => setDistrict(e.target.value)} className="px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 hidden sm:block">
            {districts.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {categories.map(cat => (
            <button key={cat} onClick={() => setCategory(cat)} className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap ${category === cat ? 'bg-primary text-white' : 'bg-background border border-border text-muted hover:text-foreground'}`}>
              {cat === 'all' ? 'All' : cat.charAt(0).toUpperCase() + cat.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => <div key={i} className="h-64 skeleton rounded-2xl" />)}
        </div>
      ) : landmarks.length === 0 ? (
        <div className="text-center py-20">
          <FiMapPin className="mx-auto mb-4 text-muted" size={48} />
          <h3 className="text-lg font-semibold">No landmarks found</h3>
          <p className="text-muted mt-1">Try adjusting your search or filters</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {landmarks.map(lm => (
            <Link key={lm._id} href={`/landmarks/${lm._id}`} className="group bg-card-bg rounded-2xl border border-border overflow-hidden hover:shadow-xl hover:border-primary/30 transition-all">
              <div className="relative h-48 bg-gradient-to-br from-emerald-100 to-blue-100 flex items-center justify-center">
                {lm.images?.[0] ? (
                  <img src={lm.images[0]} alt={lm.name} className="w-full h-full object-cover" />
                ) : (
                  <FiMapPin className="text-emerald-300" size={48} />
                )}
                <div className="absolute top-3 left-3 flex gap-2">
                  <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${lm.type === 'landmark' ? 'bg-blue-100 text-blue-700' : 'bg-emerald-100 text-emerald-700'}`}>
                    {lm.type}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-white/80 text-gray-700">{lm.district}</span>
                </div>
              </div>
              <div className="p-5">
                <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors">{lm.name}</h3>
                <p className="text-sm text-muted mt-1 line-clamp-2">{lm.description || 'Explore this beautiful location'}</p>
                <div className="flex items-center justify-between mt-3">
                  <div className="flex items-center gap-1">
                    <FiStar className="text-amber-500" size={14} />
                    <span className="text-sm font-medium">{lm.average_rating?.toFixed(1) || 'N/A'}</span>
                    <span className="text-xs text-muted">({lm.review_count || 0})</span>
                  </div>
                  <span className="text-xs text-primary font-medium flex items-center gap-1">View <FiChevronRight size={12} /></span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
