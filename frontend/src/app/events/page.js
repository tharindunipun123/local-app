'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { FiCalendar, FiMapPin, FiClock, FiUsers, FiSearch, FiFilter, FiPlus, FiTag } from 'react-icons/fi';
import { format } from 'date-fns';

const categories = ['all', 'musical', 'dansal', 'shramadana', 'cultural', 'sports', 'meetup', 'matrimonial', 'religious', 'other'];
const categoryColors = { musical: 'bg-purple-100 text-purple-700', dansal: 'bg-yellow-100 text-yellow-700', shramadana: 'bg-green-100 text-green-700', cultural: 'bg-blue-100 text-blue-700', sports: 'bg-red-100 text-red-700', meetup: 'bg-indigo-100 text-indigo-700', matrimonial: 'bg-pink-100 text-pink-700', religious: 'bg-amber-100 text-amber-700', other: 'bg-gray-100 text-gray-700' };

export default function EventsPage() {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const params = { page, limit: 12 };
      if (category !== 'all') params.category = category;
      if (search) params.search = search;
      const res = await api.get('/events', { params });
      setEvents(res.data.data);
      setPagination(res.data.pagination);
    } catch {
      setEvents([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, [category, page]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    fetchEvents();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Events</h1>
          <p className="text-muted mt-1">Discover events happening across Sri Lanka</p>
        </div>
        {user && (
          <Link href="/events/create" className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-primary to-secondary text-white font-medium rounded-xl hover:opacity-90 shadow-md">
            <FiPlus size={16} /> Create Event
          </Link>
        )}
      </div>

      {/* Search & Filters */}
      <div className="bg-card-bg rounded-2xl border border-border p-4 mb-6">
        <form onSubmit={handleSearch} className="flex gap-3 mb-4">
          <div className="relative flex-1">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={18} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-background text-foreground placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary/50" placeholder="Search events..." />
          </div>
          <button type="submit" className="px-6 py-2.5 bg-primary text-white rounded-xl hover:bg-primary-dark font-medium">Search</button>
        </form>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {categories.map(cat => (
            <button key={cat} onClick={() => { setCategory(cat); setPage(1); }} className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-all ${category === cat ? 'bg-primary text-white shadow-md' : 'bg-background border border-border text-muted hover:text-foreground'}`}>
              {cat === 'all' ? 'All Events' : cat.charAt(0).toUpperCase() + cat.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Events Grid */}
      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-card-bg rounded-2xl border border-border overflow-hidden">
              <div className="h-48 skeleton" />
              <div className="p-5 space-y-3">
                <div className="h-4 skeleton rounded w-3/4" />
                <div className="h-3 skeleton rounded w-1/2" />
                <div className="h-3 skeleton rounded w-2/3" />
              </div>
            </div>
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="text-center py-20">
          <FiCalendar className="mx-auto mb-4 text-muted" size={48} />
          <h3 className="text-lg font-semibold text-foreground">No events found</h3>
          <p className="text-muted mt-1">Try adjusting your search or filters</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {events.map(event => (
            <Link key={event._id} href={`/events/${event._id}`} className="group bg-card-bg rounded-2xl border border-border overflow-hidden hover:shadow-xl hover:border-primary/30 transition-all duration-300">
              <div className="relative h-48 bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center">
                {event.images?.[0] ? (
                  <img src={event.images[0]} alt={event.title} className="w-full h-full object-cover" />
                ) : (
                  <FiCalendar className="text-primary/40" size={48} />
                )}
                <div className="absolute top-3 left-3 flex gap-2">
                  <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${categoryColors[event.category] || categoryColors.other}`}>
                    {event.category}
                  </span>
                  {event.event_type !== 'free' && (
                    <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-100 text-amber-700">
                      {event.event_type === 'paid_inapp' ? `Rs. ${event.ticket_price}` : 'External'}
                    </span>
                  )}
                  {event.event_type === 'free' && (
                    <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-green-100 text-green-700">Free</span>
                  )}
                </div>
              </div>
              <div className="p-5">
                <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors line-clamp-1">{event.title}</h3>
                <p className="text-sm text-muted mt-1 line-clamp-2">{event.description}</p>
                <div className="mt-3 space-y-1.5">
                  <div className="flex items-center gap-2 text-sm text-muted">
                    <FiClock size={14} />
                    {format(new Date(event.start_datetime), 'MMM d, yyyy h:mm a')}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted">
                    <FiMapPin size={14} />
                    <span className="line-clamp-1">{event.location_label}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted">
                    <FiUsers size={14} />
                    {event.attendee_count || 0} attending
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination && pagination.total_pages > 1 && (
        <div className="flex justify-center gap-2 mt-8">
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="px-4 py-2 rounded-lg border border-border text-sm font-medium disabled:opacity-50 hover:bg-primary/5">Previous</button>
          <span className="px-4 py-2 text-sm text-muted">Page {page} of {pagination.total_pages}</span>
          <button onClick={() => setPage(p => p + 1)} disabled={page >= pagination.total_pages} className="px-4 py-2 rounded-lg border border-border text-sm font-medium disabled:opacity-50 hover:bg-primary/5">Next</button>
        </div>
      )}
    </div>
  );
}
