'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import toast from 'react-hot-toast';
import { FiMessageSquare, FiSend, FiUsers, FiArrowLeft } from 'react-icons/fi';
import { format } from 'date-fns';

export default function ChatPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [groups, setGroups] = useState([]);
  const [activeGroup, setActiveGroup] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef(null);

  const fetchGroups = async () => {
    try {
      const res = await api.get('/chat/groups');
      setGroups(res.data.data || []);
    } catch { setGroups([]); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    if (!user) { router.push('/login'); return; }
    fetchGroups();
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  const openGroup = async (group) => {
    setActiveGroup(group);
    try {
      const res = await api.get(`/chat/groups/${group._id}/messages`);
      setMessages(res.data.data || []);
      setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    } catch { setMessages([]); }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;
    try {
      const res = await api.post(`/chat/groups/${activeGroup._id}/messages`, { content: newMessage });
      setMessages(prev => [...prev, res.data.data]);
      setNewMessage('');
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to send');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-3xl font-bold text-foreground mb-6">Messages</h1>
      <div className="bg-card-bg rounded-2xl border border-border overflow-hidden h-[calc(100vh-12rem)]">
        <div className="flex h-full">
          {/* Sidebar */}
          <div className={`w-full sm:w-80 border-r border-border flex flex-col ${activeGroup ? 'hidden sm:flex' : ''}`}>
            <div className="p-4 border-b border-border">
              <h2 className="font-semibold text-foreground">Conversations</h2>
            </div>
            <div className="flex-1 overflow-y-auto">
              {loading ? (
                <div className="p-4 space-y-3">{[...Array(4)].map((_, i) => <div key={i} className="h-14 skeleton rounded-xl" />)}</div>
              ) : groups.length === 0 ? (
                <div className="p-8 text-center text-muted">
                  <FiMessageSquare className="mx-auto mb-2" size={32} />
                  <p className="text-sm">No conversations yet</p>
                </div>
              ) : groups.map(group => (
                <button key={group._id} onClick={() => openGroup(group)} className={`w-full flex items-center gap-3 p-4 hover:bg-primary/5 text-left transition-colors ${activeGroup?._id === group._id ? 'bg-primary/10' : ''}`}>
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-white text-sm font-semibold shrink-0">
                    {group.type === 'event_group' ? <FiUsers size={16} /> : group.name?.[0]?.toUpperCase() || 'G'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm text-foreground truncate">{group.name}</p>
                    <p className="text-xs text-muted truncate">{group.type === 'event_group' ? 'Event Group' : 'Direct Message'}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Chat Area */}
          <div className={`flex-1 flex flex-col ${!activeGroup ? 'hidden sm:flex' : ''}`}>
            {!activeGroup ? (
              <div className="flex-1 flex items-center justify-center text-muted">
                <div className="text-center">
                  <FiMessageSquare className="mx-auto mb-4" size={48} />
                  <p>Select a conversation</p>
                </div>
              </div>
            ) : (
              <>
                <div className="p-4 border-b border-border flex items-center gap-3">
                  <button onClick={() => setActiveGroup(null)} className="sm:hidden text-muted hover:text-foreground"><FiArrowLeft size={20} /></button>
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-white text-sm font-semibold">
                    {activeGroup.type === 'event_group' ? <FiUsers size={14} /> : activeGroup.name?.[0]?.toUpperCase()}
                  </div>
                  <div>
                    <p className="font-semibold text-sm text-foreground">{activeGroup.name}</p>
                    <p className="text-xs text-muted">{activeGroup.members?.length || 0} members</p>
                  </div>
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {messages.map(msg => {
                    const isOwn = msg.sender_id?._id === user?.id || msg.sender_id === user?.id;
                    return (
                      <div key={msg._id} className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[75%] px-4 py-2.5 rounded-2xl ${isOwn ? 'bg-primary text-white rounded-br-md' : 'bg-background border border-border rounded-bl-md'}`}>
                          {!isOwn && <p className="text-xs font-semibold mb-1 opacity-70">{msg.sender_id?.full_name || 'User'}</p>}
                          <p className="text-sm">{msg.content}</p>
                          <p className={`text-[10px] mt-1 ${isOwn ? 'text-white/60' : 'text-muted'}`}>{format(new Date(msg.created_at), 'h:mm a')}</p>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>
                <form onSubmit={handleSend} className="p-4 border-t border-border flex gap-3">
                  <input value={newMessage} onChange={(e) => setNewMessage(e.target.value)} className="flex-1 px-4 py-2.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50" placeholder="Type a message..." />
                  <button type="submit" className="px-5 py-2.5 bg-primary text-white rounded-xl hover:bg-primary-dark"><FiSend size={16} /></button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
