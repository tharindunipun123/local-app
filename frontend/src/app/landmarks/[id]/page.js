'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import toast from 'react-hot-toast';
import { FiMapPin, FiStar, FiClock, FiArrowLeft, FiCalendar, FiGlobe, FiPhone } from 'react-icons/fi';

export default function LandmarkDetailPage({ params }) {
  const { id } = use(params);
  const { user } = useAuth();
  const router = useRouter();
  const [landmark, setLandmark] = useState(null);
  const [nearbyEvents, setNearbyEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reviewForm, setReviewForm] = useState({ rating: 5, content: '' });

  const fetchLandmark = async () => {
    try {
      const [lmRes, evtRes] = await Promise.all([
        api.get(`/landmarks/${id}`),
        api.get(`/landmarks/${id}/events`).catch(() => ({ data: { data: [] } })),
      ]);
      setLandmark(lmRes.data.data);
      setNearbyEvents(evtRes.data.data || []);
    } catch {
      router.push('/landmarks');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLandmark();
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleReview = async (e) => {
    e.preventDefault();
    if (!user) return router.push('/login');
    try {
      await api.post(`/landmarks/${id}/review`, reviewForm);
      toast.success('Review submitted!');
      fetchLandmark();
      setReviewForm({ rating: 5, content: '' });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to submit review');
    }
  };

  if (loading) return <div className="max-w-4xl mx-auto px-4 py-8"><div className="h-64 skeleton rounded-2xl mb-6" /></div>;
  if (!landmark) return null;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <Link href="/landmarks" className="inline-flex items-center gap-2 text-muted hover:text-foreground mb-6 text-sm">
        <FiArrowLeft size={16} /> Back to Landmarks
      </Link>

      <div className="relative h-64 sm:h-80 rounded-2xl overflow-hidden bg-gradient-to-br from-emerald-100 to-blue-100 mb-8">
        {landmark.images?.[0] ? (
          <img src={landmark.images[0]} alt={landmark.name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center"><FiMapPin className="text-emerald-300" size={80} /></div>
        )}
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <div className="flex items-center gap-2 mb-2">
            <span className={`px-3 py-1 rounded-lg text-sm font-semibold ${landmark.type === 'landmark' ? 'bg-blue-100 text-blue-700' : 'bg-emerald-100 text-emerald-700'}`}>{landmark.type}</span>
            <span className="px-3 py-1 rounded-lg text-sm font-semibold bg-gray-100 text-gray-700">{landmark.category}</span>
          </div>
          <h1 className="text-3xl font-bold text-foreground mb-2">{landmark.name}</h1>
          <div className="flex items-center gap-4 mb-4">
            <div className="flex items-center gap-1"><FiStar className="text-amber-500" /><span className="font-semibold">{landmark.average_rating?.toFixed(1) || 'N/A'}</span><span className="text-muted text-sm">({landmark.review_count || 0} reviews)</span></div>
            <span className="text-muted text-sm"><FiMapPin className="inline" size={14} /> {landmark.district}</span>
          </div>
          <p className="text-muted leading-relaxed mb-6">{landmark.description || 'A beautiful location in Sri Lanka.'}</p>

          {/* Attractions */}
          {landmark.attractions?.length > 0 && (
            <div className="mb-8">
              <h2 className="text-xl font-bold mb-4">Attractions</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                {landmark.attractions.map(a => (
                  <Link key={a._id} href={`/landmarks/${a._id}`} className="bg-card-bg rounded-xl border border-border p-4 hover:shadow-md transition-all">
                    <h3 className="font-semibold text-foreground">{a.name}</h3>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded">{a.category}</span>
                      <span className="text-xs text-muted flex items-center gap-1"><FiStar size={10} className="text-amber-500" /> {a.average_rating?.toFixed(1) || 'N/A'}</span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Nearby Events */}
          {nearbyEvents.length > 0 && (
            <div className="mb-8">
              <h2 className="text-xl font-bold mb-4">Nearby Events</h2>
              <div className="space-y-3">
                {nearbyEvents.map(evt => (
                  <Link key={evt._id} href={`/events/${evt._id}`} className="flex items-center gap-4 bg-card-bg rounded-xl border border-border p-4 hover:shadow-md transition-all">
                    <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0"><FiCalendar className="text-primary" /></div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-foreground truncate">{evt.title}</h3>
                      <p className="text-xs text-muted">{evt.location_label}</p>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${evt.event_type === 'free' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                      {evt.event_type === 'free' ? 'Free' : `Rs. ${evt.ticket_price}`}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Review Form */}
          {user && (
            <div className="bg-card-bg rounded-2xl border border-border p-6">
              <h2 className="text-lg font-bold mb-4">Leave a Review</h2>
              <form onSubmit={handleReview} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1.5">Rating</label>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map(star => (
                      <button key={star} type="button" onClick={() => setReviewForm(prev => ({ ...prev, rating: star }))}>
                        <FiStar size={24} className={star <= reviewForm.rating ? 'text-amber-500 fill-amber-500' : 'text-gray-300'} />
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">Review</label>
                  <textarea value={reviewForm.content} onChange={(e) => setReviewForm(prev => ({ ...prev, content: e.target.value }))} maxLength={500} rows={3} className="w-full px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none" placeholder="Share your experience..." />
                </div>
                <button type="submit" className="px-6 py-2.5 bg-primary text-white rounded-xl hover:bg-primary-dark font-medium">Submit Review</button>
              </form>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <div className="bg-card-bg rounded-2xl border border-border p-6">
            <h3 className="font-semibold mb-4">Details</h3>
            <div className="space-y-3">
              {landmark.opening_hours && <div className="flex items-start gap-3"><FiClock className="text-primary mt-0.5 shrink-0" size={16} /><div><p className="text-xs text-muted">Opening Hours</p><p className="text-sm font-medium">{landmark.opening_hours}</p></div></div>}
              {landmark.entrance_fee && <div className="flex items-start gap-3"><FiStar className="text-primary mt-0.5 shrink-0" size={16} /><div><p className="text-xs text-muted">Entrance Fee</p><p className="text-sm font-medium">{landmark.entrance_fee}</p></div></div>}
              {landmark.website && <div className="flex items-start gap-3"><FiGlobe className="text-primary mt-0.5 shrink-0" size={16} /><div><p className="text-xs text-muted">Website</p><a href={landmark.website} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline">{landmark.website}</a></div></div>}
              {landmark.contact_info && <div className="flex items-start gap-3"><FiPhone className="text-primary mt-0.5 shrink-0" size={16} /><div><p className="text-xs text-muted">Contact</p><p className="text-sm font-medium">{landmark.contact_info}</p></div></div>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
