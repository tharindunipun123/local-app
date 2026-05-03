'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import toast from 'react-hot-toast';
import { FiGift, FiClock, FiUsers, FiStar, FiAward } from 'react-icons/fi';
import { format } from 'date-fns';

export default function LotteryPage() {
  const { user } = useAuth();
  const [lotteries, setLotteries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [buyModal, setBuyModal] = useState(null);
  const [ticketCount, setTicketCount] = useState(1);

  const fetchLotteries = async () => {
    try {
      const res = await api.get('/lottery/active');
      setLotteries(res.data.data || []);
    } catch { setLotteries([]); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchLotteries(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleBuy = async (lotteryId) => {
    try {
      await api.post(`/lottery/${lotteryId}/buy-tickets`, { ticket_count: ticketCount });
      toast.success(`${ticketCount} ticket(s) purchased!`);
      setBuyModal(null);
      setTicketCount(1);
      fetchLotteries();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Purchase failed');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <div className="text-center mb-10">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center mx-auto mb-4">
          <FiGift className="text-white" size={28} />
        </div>
        <h1 className="text-3xl font-bold text-foreground">Lucky Draw Lottery</h1>
        <p className="text-muted mt-2">Use your loyalty points to buy tickets and win amazing prizes</p>
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-2 gap-6">{[...Array(2)].map((_, i) => <div key={i} className="h-64 skeleton rounded-2xl" />)}</div>
      ) : lotteries.length === 0 ? (
        <div className="text-center py-20 bg-card-bg rounded-2xl border border-border">
          <FiGift className="mx-auto mb-4 text-muted" size={48} />
          <h3 className="text-lg font-semibold">No active lotteries</h3>
          <p className="text-muted mt-1">Check back soon for upcoming draws!</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-6">
          {lotteries.map(lottery => (
            <div key={lottery._id} className="bg-card-bg rounded-2xl border border-border overflow-hidden hover:shadow-xl transition-shadow">
              <div className="bg-gradient-to-r from-rose-500 to-pink-600 p-6 text-white">
                <h2 className="text-xl font-bold">{lottery.lottery_name}</h2>
                <p className="text-white/80 text-sm mt-1">{lottery.description || 'Try your luck!'}</p>
              </div>
              <div className="p-6">
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className="text-center p-3 bg-background rounded-xl">
                    <p className="text-2xl font-bold text-primary">{lottery.pool_total || 0}</p>
                    <p className="text-xs text-muted">Prize Pool (pts)</p>
                  </div>
                  <div className="text-center p-3 bg-background rounded-xl">
                    <p className="text-2xl font-bold text-foreground">{lottery.total_tickets_sold || 0}</p>
                    <p className="text-xs text-muted">Tickets Sold</p>
                  </div>
                </div>
                <div className="space-y-2 mb-4">
                  <div className="flex justify-between text-sm"><span className="text-muted">Ticket Cost</span><span className="font-medium">{lottery.ticket_cost_points} pts</span></div>
                  <div className="flex justify-between text-sm"><span className="text-muted">Winners</span><span className="font-medium">{lottery.winner_count}</span></div>
                  <div className="flex justify-between text-sm"><span className="text-muted">Draw Date</span><span className="font-medium">{format(new Date(lottery.end_date), 'MMM d, yyyy')}</span></div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted">Status</span>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${lottery.status === 'active' ? 'bg-success/10 text-success' : 'bg-warning/10 text-warning'}`}>{lottery.status}</span>
                  </div>
                </div>
                {lottery.status === 'active' && user && (
                  <button onClick={() => setBuyModal(lottery)} className="w-full py-3 bg-gradient-to-r from-rose-500 to-pink-600 text-white font-semibold rounded-xl hover:opacity-90 shadow-md">
                    Buy Tickets
                  </button>
                )}
                {!user && (
                  <Link href="/login" className="block w-full py-3 bg-primary/10 text-primary text-center font-semibold rounded-xl hover:bg-primary/20">
                    Sign in to participate
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Buy Modal */}
      {buyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-card-bg rounded-2xl border border-border p-6 w-full max-w-md">
            <h3 className="text-lg font-bold mb-4">Buy Lottery Tickets</h3>
            <p className="text-sm text-muted mb-4">{buyModal.lottery_name} - {buyModal.ticket_cost_points} pts per ticket</p>
            <div className="mb-4">
              <label className="block text-sm font-medium mb-1.5">Number of Tickets</label>
              <input type="number" min={1} max={100} value={ticketCount} onChange={(e) => setTicketCount(parseInt(e.target.value) || 1)} className="w-full px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50" />
              <p className="text-sm text-muted mt-1">Total: {ticketCount * buyModal.ticket_cost_points} pts</p>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setBuyModal(null)} className="flex-1 py-2.5 border border-border rounded-xl font-medium">Cancel</button>
              <button onClick={() => handleBuy(buyModal._id)} className="flex-1 py-2.5 bg-gradient-to-r from-rose-500 to-pink-600 text-white rounded-xl font-medium">Buy Now</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
