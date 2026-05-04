'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import toast from 'react-hot-toast';
import { FiCalendar, FiMapPin, FiClock, FiUsers, FiArrowLeft, FiShare2, FiTag, FiExternalLink } from 'react-icons/fi';
import { format } from 'date-fns';

export default function EventDetailPage({ params }) {
  const { id } = use(params);
  const { user } = useAuth();
  const router = useRouter();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [attending, setAttending] = useState(false);

  const fetchEvent = async () => {
    try {
      const res = await api.get(`/events/${id}`);
      setEvent(res.data.data);
      if (user && res.data.data.attendees?.includes(user.id)) setAttending(true);
    } catch {
      toast.error('Event not found');
      router.push('/events');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvent();
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleAttend = async () => {
    if (!user) return router.push('/login');
    try {
      await api.post(`/events/${id}/attend`);
      setAttending(true);
      setEvent(prev => ({ ...prev, attendee_count: (prev.attendee_count || 0) + 1 }));
      toast.success('RSVP successful!');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to RSVP');
    }
  };

  if (loading) return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="h-64 skeleton rounded-2xl mb-6" />
      <div className="space-y-3">
        <div className="h-8 skeleton rounded w-3/4" />
        <div className="h-4 skeleton rounded w-1/2" />
      </div>
    </div>
  );

  if (!event) return null;

  const categoryColors = { musical: 'bg-purple-100 text-purple-700', dansal: 'bg-yellow-100 text-yellow-700', shramadana: 'bg-green-100 text-green-700', cultural: 'bg-blue-100 text-blue-700', sports: 'bg-red-100 text-red-700', meetup: 'bg-indigo-100 text-indigo-700', matrimonial: 'bg-pink-100 text-pink-700', religious: 'bg-amber-100 text-amber-700', other: 'bg-gray-100 text-gray-700' };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <Link href="/events" className="inline-flex items-center gap-2 text-muted hover:text-foreground mb-6 text-sm">
        <FiArrowLeft size={16} /> Back to Events
      </Link>

      {/* Event Image */}
      <div className="relative h-64 sm:h-80 rounded-2xl overflow-hidden bg-gradient-to-br from-primary/20 to-secondary/20 mb-8">
        {event.images?.[0] ? (
          <img src={event.images[0]} alt={event.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <FiCalendar className="text-primary/30" size={80} />
          </div>
        )}
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2">
          <div className="flex flex-wrap gap-2 mb-3">
            <span className={`px-3 py-1 rounded-lg text-sm font-semibold ${categoryColors[event.category] || categoryColors.other}`}>
              {event.category}
            </span>
            <span className={`px-3 py-1 rounded-lg text-sm font-semibold ${event.event_type === 'free' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
              {event.event_type === 'free' ? 'Free Event' : event.event_type === 'paid_inapp' ? `Rs. ${event.ticket_price}` : 'External Ticketing'}
            </span>
          </div>
          <h1 className="text-3xl font-bold text-foreground mb-4">{event.title}</h1>
          <div className="prose prose-sm max-w-none text-muted mb-6 whitespace-pre-wrap">{event.description}</div>

          {event.tags?.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-6">
              {event.tags.map(tag => (
                <span key={tag} className="inline-flex items-center gap-1 px-3 py-1 bg-primary/5 text-primary rounded-full text-xs font-medium">
                  <FiTag size={12} /> {tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <div className="bg-card-bg rounded-2xl border border-border p-6">
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <FiClock className="text-primary mt-0.5 shrink-0" size={18} />
                <div>
                  <p className="font-medium text-foreground text-sm">Date & Time</p>
                  <p className="text-sm text-muted">{format(new Date(event.start_datetime), 'EEEE, MMMM d, yyyy')}</p>
                  <p className="text-sm text-muted">{format(new Date(event.start_datetime), 'h:mm a')} - {format(new Date(event.end_datetime), 'h:mm a')}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <FiMapPin className="text-primary mt-0.5 shrink-0" size={18} />
                <div>
                  <p className="font-medium text-foreground text-sm">Location</p>
                  <p className="text-sm text-muted">{event.location_label}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <FiUsers className="text-primary mt-0.5 shrink-0" size={18} />
                <div>
                  <p className="font-medium text-foreground text-sm">Attendees</p>
                  <p className="text-sm text-muted">{event.attendee_count || 0} {event.max_attendees ? `/ ${event.max_attendees}` : ''} attending</p>
                </div>
              </div>
              {event.created_by && (
                <div className="flex items-center gap-3 pt-3 border-t border-border">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-white text-sm font-semibold">
                    {event.created_by.full_name?.[0]?.toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">{event.created_by.full_name}</p>
                    <p className="text-xs text-muted">Organizer</p>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6 space-y-2">
              {event.event_type === 'paid_external' && event.external_link ? (
                <a href={event.external_link} target="_blank" rel="noopener noreferrer" className="w-full flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-primary to-secondary text-white font-semibold rounded-xl hover:opacity-90 shadow-md">
                  Get Tickets <FiExternalLink size={16} />
                </a>
              ) : !attending ? (
                <button onClick={handleAttend} className="w-full py-3 bg-gradient-to-r from-primary to-secondary text-white font-semibold rounded-xl hover:opacity-90 shadow-md">
                  {event.event_type === 'paid_inapp' ? `Buy Ticket - Rs. ${event.ticket_price}` : 'RSVP - Free'}
                </button>
              ) : (
                <div className="w-full py-3 bg-success/10 text-success font-semibold rounded-xl text-center">You&apos;re Attending!</div>
              )}
              <button className="w-full flex items-center justify-center gap-2 py-2.5 border border-border rounded-xl text-sm font-medium text-muted hover:text-foreground hover:bg-primary/5">
                <FiShare2 size={14} /> Share Event
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
