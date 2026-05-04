'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import toast from 'react-hot-toast';
import { FiCreditCard, FiSend, FiDownload, FiArrowUpRight, FiArrowDownLeft, FiClock, FiDollarSign, FiStar } from 'react-icons/fi';
import { format } from 'date-fns';

export default function WalletPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [wallet, setWallet] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // 'deposit' | 'transfer'
  const [depositAmount, setDepositAmount] = useState('');
  const [transferForm, setTransferForm] = useState({ recipient: '', amount: '', description: '' });

  const fetchWalletData = async () => {
    try {
      const [walletRes, txRes] = await Promise.all([
        api.get('/wallet/balance'),
        api.get('/wallet/transactions', { params: { limit: 10 } }),
      ]);
      setWallet(walletRes.data.data);
      setTransactions(txRes.data.data || []);
    } catch {
      // wallet will be created on first call
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) { router.push('/login'); return; }
    fetchWalletData();
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleDeposit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/wallet/deposit', { amount: parseFloat(depositAmount) });
      toast.success('Deposit successful!');
      setModal(null);
      setDepositAmount('');
      fetchWalletData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Deposit failed');
    }
  };

  const handleTransfer = async (e) => {
    e.preventDefault();
    try {
      await api.post('/wallet/transfer', { ...transferForm, amount: parseFloat(transferForm.amount) });
      toast.success('Transfer successful!');
      setModal(null);
      setTransferForm({ recipient: '', amount: '', description: '' });
      fetchWalletData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Transfer failed');
    }
  };

  if (loading) return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-4">
      <div className="h-48 skeleton rounded-2xl" />
      <div className="h-32 skeleton rounded-2xl" />
    </div>
  );

  const txTypeIcons = { deposit: FiArrowDownLeft, p2p_transfer: FiSend, event_ticket: FiCreditCard, loyalty_earn: FiStar, lottery_buy: FiDollarSign, lottery_win: FiStar, withdrawal_request: FiArrowUpRight };
  const txTypeColors = { deposit: 'text-success', p2p_transfer: 'text-primary', loyalty_earn: 'text-amber-500', lottery_win: 'text-success', withdrawal_request: 'text-danger' };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-3xl font-bold text-foreground mb-6">My Wallet</h1>

      {user?.kyc_status !== 'approved' && (
        <div className="bg-warning/10 border border-warning/30 rounded-xl p-4 mb-6">
          <p className="text-sm font-medium text-warning">KYC verification required for financial features.</p>
          <button onClick={() => router.push('/kyc')} className="mt-2 text-sm font-medium text-primary hover:underline">Complete KYC now →</button>
        </div>
      )}

      {/* Balance Cards */}
      <div className="grid sm:grid-cols-3 gap-4 mb-8">
        <div className="bg-gradient-to-br from-primary to-primary-dark rounded-2xl p-6 text-white shadow-xl">
          <p className="text-white/70 text-sm flex items-center gap-1"><FiCreditCard size={14} /> Cash Balance</p>
          <p className="text-3xl font-bold mt-1">Rs. {(wallet?.cash_balance || 0).toLocaleString()}</p>
        </div>
        <div className="bg-gradient-to-br from-amber-500 to-amber-600 rounded-2xl p-6 text-white shadow-xl">
          <p className="text-white/70 text-sm flex items-center gap-1"><FiStar size={14} /> Loyalty Points</p>
          <p className="text-3xl font-bold mt-1">{(wallet?.loyalty_points || 0).toLocaleString()}</p>
        </div>
        <div className="bg-gradient-to-br from-secondary to-purple-700 rounded-2xl p-6 text-white shadow-xl">
          <p className="text-white/70 text-sm flex items-center gap-1"><FiDollarSign size={14} /> Bonus Points</p>
          <p className="text-3xl font-bold mt-1">{(wallet?.bonus_points || 0).toLocaleString()}</p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-3 mb-8">
        <button onClick={() => setModal('deposit')} className="flex-1 flex items-center justify-center gap-2 py-3 bg-success text-white rounded-xl font-medium hover:bg-success/90 shadow-md">
          <FiDownload size={16} /> Deposit
        </button>
        <button onClick={() => setModal('transfer')} className="flex-1 flex items-center justify-center gap-2 py-3 bg-primary text-white rounded-xl font-medium hover:bg-primary-dark shadow-md">
          <FiSend size={16} /> Transfer
        </button>
        <button onClick={() => router.push('/wallet/qr')} className="flex-1 flex items-center justify-center gap-2 py-3 bg-secondary text-white rounded-xl font-medium hover:opacity-90 shadow-md">
          <FiCreditCard size={16} /> QR Code
        </button>
      </div>

      {/* Transactions */}
      <div className="bg-card-bg rounded-2xl border border-border">
        <div className="p-6 border-b border-border">
          <h2 className="text-lg font-bold text-foreground">Recent Transactions</h2>
        </div>
        {transactions.length === 0 ? (
          <div className="p-8 text-center text-muted">
            <FiClock className="mx-auto mb-2" size={32} />
            <p>No transactions yet</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {transactions.map(tx => {
              const isCredit = tx.to_user?._id === user?.id || tx.to_user === user?.id;
              const Icon = txTypeIcons[tx.type] || FiCreditCard;
              return (
                <div key={tx._id} className="flex items-center gap-4 p-4 hover:bg-primary/5 transition-colors">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isCredit ? 'bg-success/10' : 'bg-danger/10'}`}>
                    <Icon className={isCredit ? 'text-success' : 'text-danger'} size={18} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm text-foreground truncate">{tx.description || tx.type.replace(/_/g, ' ')}</p>
                    <p className="text-xs text-muted">{format(new Date(tx.created_at), 'MMM d, yyyy h:mm a')}</p>
                  </div>
                  <div className="text-right">
                    <p className={`font-semibold ${isCredit ? 'text-success' : 'text-danger'}`}>
                      {isCredit ? '+' : '-'}{tx.currency === 'LKR' ? 'Rs.' : ''} {tx.amount.toLocaleString()}
                      {tx.currency === 'POINTS' && ' pts'}
                    </p>
                    <span className={`text-xs px-1.5 py-0.5 rounded ${tx.status === 'completed' ? 'bg-success/10 text-success' : tx.status === 'pending' ? 'bg-warning/10 text-warning' : 'bg-danger/10 text-danger'}`}>
                      {tx.status}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Deposit Modal */}
      {modal === 'deposit' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-card-bg rounded-2xl border border-border p-6 w-full max-w-md">
            <h3 className="text-lg font-bold mb-4">Deposit Funds</h3>
            <form onSubmit={handleDeposit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1.5">Amount (LKR)</label>
                <input type="number" min="100" value={depositAmount} onChange={(e) => setDepositAmount(e.target.value)} required className="w-full px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50" placeholder="Min Rs. 100" />
                <p className="text-xs text-muted mt-1">A {process.env.NEXT_PUBLIC_DEPOSIT_FEE || '2.5'}% processing fee applies</p>
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setModal(null)} className="flex-1 py-2.5 border border-border rounded-xl font-medium hover:bg-primary/5">Cancel</button>
                <button type="submit" className="flex-1 py-2.5 bg-success text-white rounded-xl font-medium hover:opacity-90">Deposit</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Transfer Modal */}
      {modal === 'transfer' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-card-bg rounded-2xl border border-border p-6 w-full max-w-md">
            <h3 className="text-lg font-bold mb-4">P2P Transfer</h3>
            <form onSubmit={handleTransfer} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1.5">Recipient (email or phone)</label>
                <input value={transferForm.recipient} onChange={(e) => setTransferForm(prev => ({ ...prev, recipient: e.target.value }))} required className="w-full px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50" placeholder="email or phone number" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5">Amount (LKR)</label>
                <input type="number" min="1" value={transferForm.amount} onChange={(e) => setTransferForm(prev => ({ ...prev, amount: e.target.value }))} required className="w-full px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5">Note (optional)</label>
                <input value={transferForm.description} onChange={(e) => setTransferForm(prev => ({ ...prev, description: e.target.value }))} className="w-full px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50" placeholder="What's this for?" />
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setModal(null)} className="flex-1 py-2.5 border border-border rounded-xl font-medium hover:bg-primary/5">Cancel</button>
                <button type="submit" className="flex-1 py-2.5 bg-primary text-white rounded-xl font-medium hover:opacity-90">Send</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
