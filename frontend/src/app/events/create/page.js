'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { FiArrowLeft, FiCalendar } from 'react-icons/fi';

export default function CreateEventPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    title: '', description: '', category: 'cultural', event_type: 'free',
    location_label: '', start_datetime: '', end_datetime: '',
    ticket_price: '', external_link: '', max_attendees: '', tags: '', chat_enabled: false,
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = {
        ...form,
        tags: form.tags ? form.tags.split(',').map(t => t.trim()) : [],
        ticket_price: form.ticket_price ? parseFloat(form.ticket_price) : undefined,
        max_attendees: form.max_attendees ? parseInt(form.max_attendees) : undefined,
      };
      await api.post('/events', data);
      toast.success('Event created! Pending admin approval.');
      router.push('/events');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create event');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      <Link href="/events" className="inline-flex items-center gap-2 text-muted hover:text-foreground mb-6 text-sm">
        <FiArrowLeft size={16} /> Back to Events
      </Link>
      <div className="bg-card-bg rounded-2xl border border-border p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
            <FiCalendar className="text-white" size={20} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-foreground">Create Event</h1>
            <p className="text-sm text-muted">Events are reviewed by admin before publishing</p>
          </div>
        </div>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium mb-1.5">Event Title</label>
            <input name="title" value={form.title} onChange={handleChange} required maxLength={120} className="w-full px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50" placeholder="e.g., Vesak Dansal Festival 2026" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5">Description</label>
            <textarea name="description" value={form.description} onChange={handleChange} required maxLength={2000} rows={4} className="w-full px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none" placeholder="Describe your event..." />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1.5">Category</label>
              <select name="category" value={form.category} onChange={handleChange} className="w-full px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50">
                {['musical', 'dansal', 'shramadana', 'cultural', 'sports', 'meetup', 'matrimonial', 'religious', 'other'].map(c => (
                  <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">Event Type</label>
              <select name="event_type" value={form.event_type} onChange={handleChange} className="w-full px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50">
                <option value="free">Free</option>
                <option value="paid_inapp">Paid (In-App)</option>
                <option value="paid_external">Paid (External)</option>
              </select>
            </div>
          </div>
          {form.event_type === 'paid_inapp' && (
            <div>
              <label className="block text-sm font-medium mb-1.5">Ticket Price (LKR)</label>
              <input name="ticket_price" type="number" value={form.ticket_price} onChange={handleChange} className="w-full px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50" placeholder="e.g., 500" />
            </div>
          )}
          {form.event_type === 'paid_external' && (
            <div>
              <label className="block text-sm font-medium mb-1.5">External Ticket URL</label>
              <input name="external_link" value={form.external_link} onChange={handleChange} className="w-full px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50" placeholder="https://..." />
            </div>
          )}
          <div>
            <label className="block text-sm font-medium mb-1.5">Location</label>
            <input name="location_label" value={form.location_label} onChange={handleChange} required className="w-full px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50" placeholder="e.g., Gangaramaya Temple, Colombo" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1.5">Start Date & Time</label>
              <input name="start_datetime" type="datetime-local" value={form.start_datetime} onChange={handleChange} required className="w-full px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">End Date & Time</label>
              <input name="end_datetime" type="datetime-local" value={form.end_datetime} onChange={handleChange} required className="w-full px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1.5">Max Attendees (optional)</label>
              <input name="max_attendees" type="number" value={form.max_attendees} onChange={handleChange} className="w-full px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50" placeholder="Unlimited" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">Tags (comma-separated)</label>
              <input name="tags" value={form.tags} onChange={handleChange} className="w-full px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50" placeholder="vesak, colombo, free" />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input name="chat_enabled" type="checkbox" checked={form.chat_enabled} onChange={handleChange} className="rounded border-border" />
            Enable event chat group
          </label>
          <button type="submit" disabled={loading} className="w-full py-3 bg-gradient-to-r from-primary to-secondary text-white font-semibold rounded-xl hover:opacity-90 shadow-lg disabled:opacity-50">
            {loading ? 'Creating...' : 'Create Event'}
          </button>
        </form>
      </div>
    </div>
  );
}
