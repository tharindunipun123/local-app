'use client';

import Link from 'next/link';
import { FiCalendar, FiMapPin, FiCreditCard, FiGift, FiUsers, FiShield, FiArrowRight, FiStar, FiTrendingUp, FiGlobe } from 'react-icons/fi';

const features = [
  { icon: FiCalendar, title: 'Events & Festivals', desc: 'Discover local events, dansals, cultural festivals, and community activities across Sri Lanka.', href: '/events', color: 'from-blue-500 to-blue-600' },
  { icon: FiMapPin, title: 'Landmarks & Attractions', desc: 'Explore beautiful landmarks and tourist attractions with maps, reviews, and nearby events.', href: '/landmarks', color: 'from-emerald-500 to-emerald-600' },
  { icon: FiCreditCard, title: 'Digital Wallet', desc: 'Secure P2P transfers, deposits, and merchant payments with your digital wallet.', href: '/wallet', color: 'from-violet-500 to-violet-600' },
  { icon: FiStar, title: 'Loyalty Programs', desc: 'Earn and redeem loyalty points from your favourite vendors across Sri Lanka.', href: '/events', color: 'from-amber-500 to-amber-600' },
  { icon: FiGift, title: 'Lucky Draw Lottery', desc: 'Try your luck with our gamified lottery system. Buy tickets with loyalty points and win big!', href: '/lottery', color: 'from-rose-500 to-rose-600' },
  { icon: FiUsers, title: 'Matrimonial', desc: 'Find your perfect match with our culturally-sensitive matrimonial platform.', href: '/matrimonial', color: 'from-pink-500 to-pink-600' },
];

const stats = [
  { label: 'Active Users', value: '50,000+', icon: FiUsers },
  { label: 'Events Listed', value: '1,200+', icon: FiCalendar },
  { label: 'Vendors', value: '500+', icon: FiTrendingUp },
  { label: 'Districts', value: '25', icon: FiGlobe },
];

export default function HomePage() {
  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary via-primary-dark to-secondary py-20 sm:py-28 lg:py-36">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48cGF0dGVybiBpZD0iYSIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSIgd2lkdGg9IjQwIiBoZWlnaHQ9IjQwIiBwYXR0ZXJuVHJhbnNmb3JtPSJyb3RhdGUoNDUpIj48cmVjdCB3aWR0aD0iMSIgaGVpZ2h0PSI0MCIgZmlsbD0icmdiYSgyNTUsMjU1LDI1NSwwLjAzKSIvPjwvcGF0dGVybj48L2RlZnM+PHJlY3QgZmlsbD0idXJsKCNhKSIgd2lkdGg9IjEwMCUiIGhlaWdodD0iMTAwJSIvPjwvc3ZnPg==')] opacity-50"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 text-white/90 text-sm font-medium mb-6 backdrop-blur-sm border border-white/10">
            <FiShield size={14} /> Sri Lanka&apos;s First Super Application
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-7xl font-extrabold text-white mb-6 tracking-tight">
            Everything Sri Lanka,<br />
            <span className="bg-gradient-to-r from-amber-300 to-yellow-200 bg-clip-text text-transparent">One Platform</span>
          </h1>
          <p className="text-lg sm:text-xl text-white/80 max-w-2xl mx-auto mb-10 leading-relaxed">
            Discover events, explore landmarks, earn loyalty points, manage your digital wallet, 
            and connect with your community — all in one place.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/register" className="inline-flex items-center justify-center gap-2 px-8 py-3.5 bg-white text-primary font-semibold rounded-xl hover:bg-white/90 transition-all shadow-xl shadow-black/10 text-base">
              Get Started Free <FiArrowRight />
            </Link>
            <Link href="/events" className="inline-flex items-center justify-center gap-2 px-8 py-3.5 bg-white/10 text-white font-semibold rounded-xl hover:bg-white/20 transition-all backdrop-blur-sm border border-white/20 text-base">
              Explore Events
            </Link>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="relative -mt-12 z-10 max-w-5xl mx-auto px-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {stats.map(({ label, value, icon: Icon }) => (
            <div key={label} className="bg-card-bg rounded-2xl p-5 text-center shadow-lg border border-border">
              <Icon className="mx-auto mb-2 text-primary" size={24} />
              <p className="text-2xl font-bold text-foreground">{value}</p>
              <p className="text-sm text-muted">{label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-4">
            One App, Unlimited Possibilities
          </h2>
          <p className="text-lg text-muted max-w-2xl mx-auto">
            LOCAL APP brings together everything you need — from cultural events to digital payments — tailored for Sri Lanka.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map(({ icon: Icon, title, desc, href, color }) => (
            <Link key={title} href={href} className="group relative bg-card-bg rounded-2xl p-6 border border-border hover:border-primary/30 hover:shadow-xl transition-all duration-300">
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                <Icon className="text-white" size={22} />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">{title}</h3>
              <p className="text-sm text-muted leading-relaxed">{desc}</p>
              <div className="mt-4 flex items-center gap-1 text-primary text-sm font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                Explore <FiArrowRight size={14} />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="bg-gradient-to-r from-primary to-secondary py-16">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">Ready to Join Sri Lanka&apos;s Super App?</h2>
          <p className="text-lg text-white/80 mb-8">Create your free account and start discovering everything LOCAL APP has to offer.</p>
          <Link href="/register" className="inline-flex items-center gap-2 px-8 py-3.5 bg-white text-primary font-semibold rounded-xl hover:bg-white/90 transition-all shadow-xl">
            Create Free Account <FiArrowRight />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-card-bg border-t border-border py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
                  <span className="text-white font-bold text-sm">L</span>
                </div>
                <span className="font-bold text-foreground">LOCAL APP</span>
              </div>
              <p className="text-sm text-muted">Sri Lanka&apos;s first super application platform combining events, tourism, commerce, and fintech.</p>
            </div>
            <div>
              <h4 className="font-semibold text-foreground mb-3">Platform</h4>
              <div className="space-y-2">
                <Link href="/events" className="block text-sm text-muted hover:text-foreground">Events</Link>
                <Link href="/landmarks" className="block text-sm text-muted hover:text-foreground">Landmarks</Link>
                <Link href="/wallet" className="block text-sm text-muted hover:text-foreground">Wallet</Link>
                <Link href="/lottery" className="block text-sm text-muted hover:text-foreground">Lottery</Link>
              </div>
            </div>
            <div>
              <h4 className="font-semibold text-foreground mb-3">Company</h4>
              <div className="space-y-2">
                <Link href="#" className="block text-sm text-muted hover:text-foreground">About Us</Link>
                <Link href="#" className="block text-sm text-muted hover:text-foreground">Contact</Link>
                <Link href="#" className="block text-sm text-muted hover:text-foreground">Careers</Link>
                <Link href="#" className="block text-sm text-muted hover:text-foreground">Blog</Link>
              </div>
            </div>
            <div>
              <h4 className="font-semibold text-foreground mb-3">Legal</h4>
              <div className="space-y-2">
                <Link href="#" className="block text-sm text-muted hover:text-foreground">Privacy Policy</Link>
                <Link href="#" className="block text-sm text-muted hover:text-foreground">Terms of Service</Link>
                <Link href="#" className="block text-sm text-muted hover:text-foreground">KYC Policy</Link>
              </div>
            </div>
          </div>
          <div className="mt-8 pt-8 border-t border-border text-center text-sm text-muted">
            &copy; 2026 LOCAL APP. All rights reserved. Made with love in Sri Lanka.
          </div>
        </div>
      </footer>
    </div>
  );
}
