'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { FiMenu, FiX, FiHome, FiCalendar, FiMapPin, FiCreditCard, FiGift, FiUsers, FiMessageSquare, FiSettings, FiLogOut, FiUser, FiBell, FiShoppingBag } from 'react-icons/fi';

export default function Navbar() {
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const navLinks = [
    { href: '/', label: 'Home', icon: FiHome },
    { href: '/events', label: 'Events', icon: FiCalendar },
    { href: '/landmarks', label: 'Explore', icon: FiMapPin },
    { href: '/wallet', label: 'Wallet', icon: FiCreditCard, auth: true },
    { href: '/lottery', label: 'Lottery', icon: FiGift },
    { href: '/matrimonial', label: 'Matrimonial', icon: FiUsers, auth: true },
  ];

  const filteredLinks = navLinks.filter(l => !l.auth || user);

  return (
    <nav className="sticky top-0 z-50 bg-card-bg/80 backdrop-blur-xl border-b border-border shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
              <span className="text-white font-bold text-lg">L</span>
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent hidden sm:block">
              LOCAL APP
            </span>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-1">
            {filteredLinks.map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-muted hover:text-foreground hover:bg-primary/5 transition-colors">
                <Icon size={16} />
                {label}
              </Link>
            ))}
          </div>

          {/* Right side */}
          <div className="flex items-center gap-2">
            {user ? (
              <>
                {user.role === 'vendor' && (
                  <Link href="/vendor/dashboard" className="hidden md:flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-medium text-muted hover:text-foreground hover:bg-primary/5">
                    <FiShoppingBag size={16} /> Vendor
                  </Link>
                )}
                {user.role === 'admin' && (
                  <Link href="/admin" className="hidden md:flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-medium text-muted hover:text-foreground hover:bg-primary/5">
                    <FiSettings size={16} /> Admin
                  </Link>
                )}
                <Link href="/notifications" className="p-2 rounded-lg text-muted hover:text-foreground hover:bg-primary/5 relative">
                  <FiBell size={18} />
                </Link>
                <Link href="/chat" className="p-2 rounded-lg text-muted hover:text-foreground hover:bg-primary/5 hidden md:block">
                  <FiMessageSquare size={18} />
                </Link>
                <div className="relative">
                  <button onClick={() => setProfileOpen(!profileOpen)} className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-primary/5">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-white text-sm font-semibold">
                      {user.full_name?.[0]?.toUpperCase() || 'U'}
                    </div>
                  </button>
                  {profileOpen && (
                    <div className="absolute right-0 mt-2 w-56 bg-card-bg rounded-xl border border-border shadow-xl py-2 z-50">
                      <div className="px-4 py-2 border-b border-border">
                        <p className="font-semibold text-sm">{user.full_name}</p>
                        <p className="text-xs text-muted">{user.email}</p>
                        <span className="inline-block mt-1 px-2 py-0.5 text-xs rounded-full bg-primary/10 text-primary capitalize">{user.role}</span>
                      </div>
                      <Link href="/profile" onClick={() => setProfileOpen(false)} className="flex items-center gap-2 px-4 py-2 text-sm text-muted hover:text-foreground hover:bg-primary/5">
                        <FiUser size={14} /> Profile
                      </Link>
                      <Link href="/wallet" onClick={() => setProfileOpen(false)} className="flex items-center gap-2 px-4 py-2 text-sm text-muted hover:text-foreground hover:bg-primary/5">
                        <FiCreditCard size={14} /> Wallet
                      </Link>
                      <button onClick={() => { logout(); setProfileOpen(false); }} className="flex items-center gap-2 px-4 py-2 text-sm text-danger hover:bg-danger/5 w-full text-left">
                        <FiLogOut size={14} /> Sign Out
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link href="/login" className="px-4 py-2 text-sm font-medium text-muted hover:text-foreground transition-colors">
                  Sign In
                </Link>
                <Link href="/register" className="px-4 py-2 text-sm font-medium text-white bg-gradient-to-r from-primary to-secondary rounded-lg hover:opacity-90 transition-opacity shadow-md">
                  Sign Up
                </Link>
              </div>
            )}

            {/* Mobile menu button */}
            <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="md:hidden p-2 rounded-lg text-muted hover:text-foreground">
              {mobileMenuOpen ? <FiX size={20} /> : <FiMenu size={20} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-border bg-card-bg/95 backdrop-blur-xl">
          <div className="px-4 py-3 space-y-1">
            {filteredLinks.map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-muted hover:text-foreground hover:bg-primary/5">
                <Icon size={18} /> {label}
              </Link>
            ))}
            {user?.role === 'vendor' && (
              <Link href="/vendor/dashboard" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-muted hover:text-foreground hover:bg-primary/5">
                <FiShoppingBag size={18} /> Vendor Dashboard
              </Link>
            )}
            {user?.role === 'admin' && (
              <Link href="/admin" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-muted hover:text-foreground hover:bg-primary/5">
                <FiSettings size={18} /> Admin Panel
              </Link>
            )}
            {user && (
              <Link href="/chat" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-muted hover:text-foreground hover:bg-primary/5">
                <FiMessageSquare size={18} /> Chat
              </Link>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
