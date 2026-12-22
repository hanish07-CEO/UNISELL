import React, { useState } from 'react';
import { Check, ChevronRight, Sparkles } from 'lucide-react';
import { PageView, DashboardScreen } from '../types';
import { usePWAInstall } from './EngagementEffects';
import {
  MagneticParticlesCanvas,
  BorderBeam,
  SphereMask,
  MarqueeTileMatrixCTA,
} from './StartupTemplateFeatures';
import { FloatingAIAssistant } from './FloatingAIAssistant';

interface LandingPageProps {
  onNavigate: (page: PageView, options?: { tab?: 'si' | 'reg'; screen?: DashboardScreen }) => void;
}

// Keep this page to what UniSell really does today. Anything planned goes in COMING_NEXT.
const FREE_NOW = [
  'AI-written listings for Amazon, Flipkart and Meesho',
  'Upload files with your photos already in them',
  'Orders by hand or from your report files',
  'Stock that updates with every order',
  'Profit after fees, shipping, GST and returns',
  'AI chat that knows your store',
];

const PLANNED_PLANS = [
  { name: 'Uday', price: '₹999' },
  { name: 'Pragati', price: '₹2,999' },
  { name: 'Udyog', price: '₹5,999' },
  { name: 'Samrat', price: '₹8,999' },
];

const COMING_NEXT = [
  'Orders coming in from your seller accounts by themselves',
  'Stock updating on every marketplace after a sale',
  'Listings going live without uploading a file',
  'Listing files for ONDC',
  'Help with ads and customer messages',
  'Hindi and other Indian languages',
];

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigate }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [infoModal, setInfoModal] = useState<'privacy' | 'terms' | 'faq' | null>(null);
  const [heroShowcaseTab, setHeroShowcaseTab] = useState<'overview' | 'mapping' | 'inventory'>(
    'overview'
  );

  const { isInstallable, install } = usePWAInstall();

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const features: {
    icon: string;
    num: string;
    title: string;
    desc: string;
    badge: string;
    screen: DashboardScreen;
  }[] = [
    {
      icon: '⚡',
      num: '01. LISTINGS',
      title: 'AI writes your listings',
      desc: 'Add a product once. AI writes a separate title, points and description for Amazon, Flipkart and Meesho, and gives you a file to upload for each.',
      badge: '3 listing files from 1 product',
      screen: 'products',
    },
    {
      icon: '🧾',
      num: '02. ORDERS',
      title: 'All your orders together',
      desc: 'Upload the order report you download from Amazon, Flipkart or Meesho, or add orders by hand. Uploading the same file twice never counts an order twice.',
      badge: 'Customer details are never saved',
      screen: 'orders',
    },
    {
      icon: '📦',
      num: '03. STOCK',
      title: 'Stock that keeps up',
      desc: 'New orders lower your stock, and cancelled ones put it back. You get a warning when only 10 or fewer are left.',
      badge: 'Low stock warnings',
      screen: 'inventory',
    },
    {
      icon: '₹',
      num: '04. PROFIT',
      title: 'Your real profit',
      desc: 'Fill in your costs and marketplace fees, and see what you really keep after commission, shipping, packing, GST and returns.',
      badge: 'Warns you about loss-making prices',
      screen: 'analytics',
    },
    {
      icon: '📊',
      num: '05. ANALYTICS',
      title: 'Sales by marketplace',
      desc: 'See which marketplace, category and product brings in the most, by month, quarter or year.',
      badge: 'Built from your own orders',
      screen: 'analytics',
    },
    {
      icon: '🤖',
      num: '06. AI CHAT',
      title: 'Ask about your store',
      desc: 'Ask what to restock or which marketplace is doing best. The answers use your own stock, sales and profit.',
      badge: 'Uses your store data',
      screen: 'overview',
    },
  ];

  return (
    <div className="min-h-screen bg-[#0b0f1a] text-[#e8e6e0] unisell-noise relative overflow-x-hidden">
      {/* FULL-PAGE INTERACTIVE MAGNETIC PARTICLES CANVAS (from startup-template-sage.vercel.app) */}
      <MagneticParticlesCanvas
        className="fixed inset-0 z-0"
        quantity={95}
        staticity={45}
        ease={50}
        color="#c9a84c"
      />

      {/* TOP BAR CONTRACT: 3 Zones */}
      <header className="fixed top-0 left-0 right-0 z-[100] flex items-center justify-between px-[5%] py-4 bg-[#0b0f1a]/85 backdrop-blur-md border-b border-[#c9a84c]/20">
        {/* Zone 1: Brand Title */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="font-serif-display text-2xl sm:text-[1.8rem] font-bold tracking-[0.08em] text-[#c9a84c] no-underline whitespace-nowrap"
        >
          UNI<span className="text-[#e8e6e0]">SELL</span>
        </a>

        {/* Zone 2: Nav Links */}
        <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-8">
          <button
            type="button"
            onClick={() => scrollToSection('features')}
            className="text-[#8a8c96] hover:text-[#c9a84c] text-sm font-medium tracking-wider transition-colors cursor-pointer bg-transparent border-none whitespace-nowrap"
          >
            Features
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('how')}
            className="text-[#8a8c96] hover:text-[#c9a84c] text-sm font-medium tracking-wider transition-colors cursor-pointer bg-transparent border-none whitespace-nowrap"
          >
            How it Works
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('pricing')}
            className="text-[#8a8c96] hover:text-[#c9a84c] text-sm font-medium tracking-wider transition-colors cursor-pointer bg-transparent border-none whitespace-nowrap"
          >
            Pricing
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('ready')}
            className="text-[#8a8c96] hover:text-[#c9a84c] text-sm font-medium tracking-wider transition-colors cursor-pointer bg-transparent border-none whitespace-nowrap"
          >
            What's ready
          </button>
          <button
            type="button"
            onClick={() => onNavigate('dashboard', { screen: 'overview' })}
            className="text-[#8a8c96] hover:text-[#c9a84c] text-sm font-medium tracking-wider transition-colors cursor-pointer bg-transparent border-none whitespace-nowrap"
          >
            Command Center
          </button>
        </nav>

        {/* Zone 3: Primary Actions */}
        <div className="flex items-center gap-3">
          {isInstallable && (
            <button
              type="button"
              onClick={install}
              className="hidden sm:inline-flex items-center gap-1.5 border border-[#c9a84c]/40 text-[#c9a84c] hover:bg-[#c9a84c]/15 px-3 py-2 rounded text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              ⬇ Install App
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('login', { tab: 'si' })}
            className="hidden sm:inline-flex items-center justify-center text-xs sm:text-sm font-medium text-[#e8e6e0] hover:text-[#c9a84c] px-3 py-2 transition-colors cursor-pointer bg-transparent border-none whitespace-nowrap"
          >
            Log in
          </button>
          <button
            type="button"
            onClick={() => onNavigate('login', { tab: 'reg' })}
            className="bg-[#c9a84c] hover:bg-[#e8c97a] text-[#0b0f1a] px-4 sm:px-5 py-2 rounded font-semibold text-xs sm:text-sm tracking-wide transition-colors cursor-pointer border-none whitespace-nowrap"
          >
            Start free
          </button>
          <button
            type="button"
            aria-label="Toggle Menu"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden bg-transparent border border-[#c9a84c]/25 rounded-md px-2.5 py-1.5 text-[#e8e6e0] text-base cursor-pointer"
          >
            ☰
          </button>
        </div>
      </header>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="fixed top-[61px] left-0 right-0 bg-[#111827]/95 backdrop-blur-lg border-b border-[#c9a84c]/20 z-[99] px-[5%] py-4 flex flex-col gap-2 md:hidden">
          <button
            type="button"
            onClick={() => scrollToSection('features')}
            className="text-left text-[#8a8c96] hover:text-[#c9a84c] text-sm py-2 border-b border-[#c9a84c]/15 bg-transparent"
          >
            Features
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('how')}
            className="text-left text-[#8a8c96] hover:text-[#c9a84c] text-sm py-2 border-b border-[#c9a84c]/15 bg-transparent"
          >
            How it Works
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('pricing')}
            className="text-left text-[#8a8c96] hover:text-[#c9a84c] text-sm py-2 border-b border-[#c9a84c]/15 bg-transparent"
          >
            Pricing
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('ready')}
            className="text-left text-[#8a8c96] hover:text-[#c9a84c] text-sm py-2 border-b border-[#c9a84c]/15 bg-transparent"
          >
            What's ready
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onNavigate('dashboard', { screen: 'overview' });
            }}
            className="text-left text-[#c9a84c] font-semibold text-sm py-2 bg-transparent"
          >
            Try the demo →
          </button>
        </div>
      )}

      {/* HERO SECTION WITH SHIMMER KICKER, ORBITING RINGS & 3D PERSPECTIVE BORDER-BEAM SHOWCASE */}
      <section
        id="top"
        className="relative mx-auto pt-32 pb-16 px-6 md:px-8 max-w-[82rem] text-center overflow-hidden"
      >
        {/* Radial Glow */}
        <div
          className="absolute w-[680px] h-[680px] rounded-full pointer-events-none top-[28%] left-1/2 -translate-x-1/2 -translate-y-1/2"
          style={{
            background: 'radial-gradient(circle, rgba(201,168,76,0.12) 0%, transparent 70%)',
          }}
        />

        {/* Orbiting Rings */}
        <div
          className="unisell-ring w-[260px] h-[260px] sm:w-[360px] sm:h-[360px] lg:w-[480px] lg:h-[480px]"
          style={{ animationDuration: '30s', top: '28%' }}
        >
          <div className="unisell-ring-dot" />
        </div>
        <div
          className="unisell-ring w-[380px] h-[380px] sm:w-[520px] sm:h-[520px] lg:w-[680px] lg:h-[680px]"
          style={{ animationDuration: '45s', animationDirection: 'reverse', top: '28%' }}
        >
          <div className="unisell-ring-dot" />
        </div>
        <div
          className="unisell-ring w-[500px] h-[500px] sm:w-[700px] sm:h-[700px] lg:w-[900px] lg:h-[900px]"
          style={{ animationDuration: '60s', top: '28%' }}
        >
          <div className="unisell-ring-dot" />
        </div>

        {/* Magic UI Animated Shimmer Kicker Button */}
        <button
          type="button"
          onClick={() => onNavigate('dashboard', { screen: 'overview' })}
          className="gravity-target relative z-10 backdrop-blur-[12px] inline-flex h-8 items-center justify-between rounded-full border border-[#c9a84c]/35 bg-white/[0.06] px-4 text-xs transition-all ease-in hover:cursor-pointer hover:bg-white/[0.12] hover:border-[#c9a84c] group gap-1.5 mb-6 unisell-fade-up"
        >
          <Sparkles className="size-3.5 text-[#c9a84c]" />
          <span className="unisell-shimmer-text font-medium tracking-wide">
            Early access: free while we're building
          </span>
          <ChevronRight className="ml-0.5 size-3.5 text-[#c9a84c] transition-transform duration-300 ease-in-out group-hover:translate-x-0.5" />
        </button>

        {/* Hero Headline */}
        <h1 className="gravity-target relative z-10 font-serif-display bg-gradient-to-br from-[#ffffff] from-30% via-[#e8e6e0] to-[#c9a84c]/80 bg-clip-text text-transparent text-[clamp(2.85rem,8vw,6.8rem)] font-bold leading-[1.04] tracking-tight text-balance unisell-fade-up">
          List <span className="italic font-normal text-[#e8e6e0]">Once.</span>
          <br />
          Sell <span className="text-[#c9a84c]">Everywhere.</span>
        </h1>

        {/* Hero Subtitle */}
        <p className="gravity-target relative z-10 mt-6 mx-auto text-base sm:text-lg md:text-xl text-[#8a8c96] max-w-[620px] leading-[1.7] text-balance unisell-fade-up">
          Write your marketplace listings with AI, keep orders and stock in one place, and see what you really earn. Made for Indian online sellers.
        </p>

        {/* Hero Actions */}
        <div className="gravity-target relative z-10 flex flex-col sm:flex-row items-center justify-center gap-4 mt-10 w-full sm:w-auto unisell-fade-up">
          <button
            type="button"
            onClick={() => onNavigate('login', { tab: 'reg' })}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 bg-[#c9a84c] hover:bg-[#e8c97a] text-[#0b0f1a] px-8 py-3.5 rounded-lg font-bold text-[0.95rem] cursor-pointer border-none transition-all hover:-translate-y-0.5 shadow-[0_0_30px_rgba(201,168,76,0.3)] group whitespace-nowrap"
          >
            <span>Start free</span>
            <ChevronRight className="size-4 transition-transform duration-300 ease-in-out group-hover:translate-x-1" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('dashboard', { screen: 'overview' })}
            className="w-full sm:w-auto bg-[#111827]/70 hover:border-[#c9a84c] hover:text-[#c9a84c] text-[#e8e6e0] px-8 py-3.5 rounded-lg font-medium text-[0.95rem] cursor-pointer border border-[#c9a84c]/25 transition-colors whitespace-nowrap backdrop-blur-sm"
          >
            Try the demo
          </button>
        </div>

        {/* Hero facts */}
        <div className="gravity-target relative z-10 flex flex-wrap items-center justify-center gap-6 sm:gap-12 mt-14 unisell-fade-up">
          {[
            { value: '3', label: 'Listing files from 1 product' },
            { value: '4', label: 'Marketplaces tracked together' },
            { value: '₹0', label: 'During early access' },
          ].map((fact) => (
            <div key={fact.label} className="text-center">
              <div className="text-3xl sm:text-[2.4rem] font-bold text-[#c9a84c] leading-none font-mono-code">
                {fact.value}
              </div>
              <div className="text-xs text-[#a8aab8] mt-1.5">{fact.label}</div>
            </div>
          ))}
        </div>

        {/* 3D PERSPECTIVE HERO COMMAND CENTER SHOWCASE WITH BORDER-BEAM & IMAGE-GLOW (from startup-template-sage.vercel.app) */}
        <div
          data-testid="hero-perspective-showcase"
          className="relative mt-20 sm:mt-24 unisell-fade-up [perspective:2000px] after:pointer-events-none after:absolute after:inset-0 after:z-30 after:[background:linear-gradient(to_top,#0b0f1a_16%,transparent_55%)]"
        >
          <div className="relative rounded-2xl border border-[#c9a84c]/30 bg-[#111827]/90 shadow-[0_25px_90px_-15px_rgba(0,0,0,0.85)] before:pointer-events-none before:absolute before:bottom-1/2 before:left-0 before:top-0 before:h-full before:w-full before:opacity-0 before:[filter:blur(160px)] before:[background-image:linear-gradient(to_bottom,#c9a84c,#9c40ff,transparent_45%)] before:animate-image-glow overflow-hidden">
            {/* Animated BorderBeam traveling around the showcase */}
            <BorderBeam
              size={240}
              duration={11}
              delay={0}
              colorFrom="#c9a84c"
              colorTo="#9c40ff"
              borderWidth={1.5}
            />

            {/* Browser Top Chrome + Interactive Preview Mode Switcher */}
            <div className="relative z-20 flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 bg-[#090d18]/90 border-b border-[#c9a84c]/20">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#ff5f57]" />
                <span className="w-3 h-3 rounded-full bg-[#febc2e]" />
                <span className="w-3 h-3 rounded-full bg-[#28c840]" />
                <span className="ml-2 font-mono-code text-xs text-[#8a8c96]">
                  Preview with sample data
                </span>
              </div>

              {/* Interactive Segmented Control */}
              <div className="flex items-center gap-1 bg-[#161d2e] p-1 rounded-lg border border-white/10">
                <button
                  type="button"
                  onClick={() => setHeroShowcaseTab('overview')}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    heroShowcaseTab === 'overview'
                      ? 'bg-[#c9a84c] text-[#0b0f1a] font-semibold'
                      : 'text-[#8a8c96] hover:text-[#e8e6e0] bg-transparent'
                  }`}
                >
                  Overview
                </button>
                <button
                  type="button"
                  onClick={() => setHeroShowcaseTab('mapping')}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    heroShowcaseTab === 'mapping'
                      ? 'bg-[#c9a84c] text-[#0b0f1a] font-semibold'
                      : 'text-[#8a8c96] hover:text-[#e8e6e0] bg-transparent'
                  }`}
                >
                  Listings
                </button>
                <button
                  type="button"
                  onClick={() => setHeroShowcaseTab('inventory')}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    heroShowcaseTab === 'inventory'
                      ? 'bg-[#c9a84c] text-[#0b0f1a] font-semibold'
                      : 'text-[#8a8c96] hover:text-[#e8e6e0] bg-transparent'
                  }`}
                >
                  Stock
                </button>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('dashboard', { screen: 'overview' })}
                className="text-xs font-mono-code text-[#c9a84c] hover:text-[#e8c97a] bg-transparent border-none cursor-pointer whitespace-nowrap"
              >
                Open the demo ↗
              </button>
            </div>

            {/* Showcase Interior */}
            <div className="relative z-20 p-5 sm:p-8 text-left">
              {heroShowcaseTab === 'overview' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                    {[
                      { label: 'SALES THIS MONTH', val: '₹4.2L', delta: 'Across 4 marketplaces' },
                      { label: 'ORDERS TODAY', val: '347', delta: 'All in one list' },
                      { label: 'PRODUCTS', val: '1,284', delta: 'Added once each' },
                      { label: 'PROFIT MARGIN', val: '28.4%', delta: 'After fees and returns' },
                    ].map((stat) => (
                      <div
                        key={stat.label}
                        className="rounded-xl border border-[#c9a84c]/20 bg-[#0b0f1a]/90 p-4"
                      >
                        <div className="text-[11px] font-mono-code text-[#8a8c96] tracking-wider">
                          {stat.label}
                        </div>
                        <div className="mt-1.5 font-serif-display text-2xl sm:text-3xl font-bold text-[#c9a84c] font-mono-code">
                          {stat.val}
                        </div>
                        <div className="mt-1 text-xs text-[#3ecf8e]">{stat.delta}</div>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-4">
                    {/* Multi-channel Revenue Bars */}
                    <div className="rounded-xl border border-white/10 bg-[#0b0f1a]/80 p-5">
                      <div className="flex items-center justify-between mb-4">
                        <span className="text-xs font-mono-code text-[#8a8c96]">
                          SALES BY MONTH
                        </span>
                      </div>
                      <div className="flex items-end gap-2.5 h-32 pt-4">
                        {[48, 62, 54, 78, 69, 86, 74, 92, 81, 96, 88, 100].map((h, i) => (
                          <div
                            key={i}
                            className="flex-1 rounded-t bg-gradient-to-t from-[#c9a84c]/15 to-[#c9a84c]/70 border-t-2 border-[#e8c97a] unisell-bar-grow"
                            style={{ height: `${h}%`, animationDelay: `${i * 0.05}s` }}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Alerts */}
                    <div className="rounded-xl border border-white/10 bg-[#0b0f1a]/80 p-5 flex flex-col justify-between gap-2.5">
                      <div className="text-xs font-mono-code text-[#8a8c96] mb-1">
                        THINGS TO CHECK
                      </div>
                      {[
                        { name: 'Chanderi Cotton Dupatta', state: 'Only 4 left in stock' },
                        { name: 'Kundan Bridal Necklace', state: 'Loses ₹35 a piece on Flipkart' },
                        { name: 'Chikankari Kurta Set', state: 'Listings ready to download' },
                      ].map((ag) => (
                        <div
                          key={ag.name}
                          className="flex items-center justify-between rounded-lg bg-[#161d2e]/80 px-3.5 py-2.5 border border-white/5"
                        >
                          <div>
                            <div className="text-xs font-semibold text-[#e8e6e0]">{ag.name}</div>
                            <div className="text-[11px] text-[#8a8c96]">{ag.state}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {heroShowcaseTab === 'mapping' && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 py-2">
                  {[
                    {
                      sku: 'SAR-BNR-001',
                      title: 'Banarasi Silk Saree — Royal Blue',
                      price: '₹4,299',
                      channels: 'Amazon · Flipkart · Meesho',
                      status: '3 listing files ready',
                    },
                    {
                      sku: 'KUR-CHK-002',
                      title: 'Lucknowi Chikankari Kurta Set',
                      price: '₹1,849',
                      channels: 'Amazon · Flipkart · Meesho',
                      status: 'HSN code suggested, please confirm',
                    },
                    {
                      sku: 'JWL-KND-004',
                      title: 'Jaipuri Kundan Bridal Necklace',
                      price: '₹3,499',
                      channels: 'Amazon · Flipkart · Meesho',
                      status: '3 listing files ready',
                    },
                  ].map((item) => (
                    <div
                      key={item.sku}
                      className="rounded-xl border border-[#c9a84c]/25 bg-[#0b0f1a]/90 p-5"
                    >
                      <div className="font-mono-code text-xs text-[#c9a84c]">{item.sku}</div>
                      <div className="font-serif-display text-xl font-bold text-[#e8e6e0] mt-1">
                        {item.title}
                      </div>
                      <div className="mt-2 font-mono-code text-lg font-bold text-[#3ecf8e]">
                        {item.price}
                      </div>
                      <div className="mt-3 text-xs text-[#8a8c96]">{item.channels}</div>
                      <div className="mt-3 pt-3 border-t border-white/10 text-xs text-[#c9a84c] font-mono-code">
                        ✦ {item.status}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {heroShowcaseTab === 'inventory' && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 py-2">
                  {[
                    {
                      product: 'Chanderi Cotton Dupatta',
                      stock: '4 units left',
                      forecast: 'Time to restock',
                      urgency: 'Running low',
                    },
                    {
                      product: 'Banarasi Silk Saree - Royal Blue',
                      stock: '48 units in stock',
                      forecast: '6 sold this week',
                      urgency: 'In stock',
                    },
                    {
                      product: 'Kolhapuri Handcrafted Mojari',
                      stock: '19 units in stock',
                      forecast: '1 cancelled order put back',
                      urgency: 'In stock',
                    },
                  ].map((inv) => (
                    <div
                      key={inv.product}
                      className="rounded-xl border border-[#c9a84c]/25 bg-[#0b0f1a]/90 p-5"
                    >
                      <div className="text-xs font-mono-code text-[#c9a84c]">{inv.urgency}</div>
                      <div className="font-serif-display text-xl font-bold text-[#e8e6e0] mt-1">
                        {inv.product}
                      </div>
                      <div className="mt-2 font-mono-code text-base text-[#e8e6e0]">
                        {inv.stock}
                      </div>
                      <div className="mt-2 text-xs text-[#8a8c96] leading-relaxed">
                        {inv.forecast}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* MARKETPLACES */}
      <section
        id="clients"
        className="relative z-10 text-center mx-auto max-w-[80rem] px-6 md:px-8 pt-6 pb-8"
      >
        <h2 className="text-center text-sm font-semibold text-[#a8aab8]">For sellers on</h2>
        <ul className="mt-8 flex flex-wrap items-start justify-center gap-x-10 gap-y-6 md:gap-x-16 list-none p-0 m-0">
          {[
            { name: 'Amazon', sub: 'Listing files and orders' },
            { name: 'Flipkart', sub: 'Listing files and orders' },
            { name: 'Meesho', sub: 'Listing files and orders' },
            { name: 'ONDC', sub: 'Orders added by hand' },
          ].map((m) => (
            <li key={m.name} className="flex flex-col items-center gap-1">
              <span className="font-serif-display text-xl sm:text-2xl font-bold text-[#e8e6e0]">{m.name}</span>
              <span className="text-xs text-[#a8aab8]">{m.sub}</span>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-xs text-[#a8aab8]">
          UNISELL is independent and isn&apos;t a partner of these marketplaces.
        </p>
      </section>

      {/* CURVED PLANETARY HORIZON SPHERE MASK (from startup-template-sage.vercel.app) */}
      <SphereMask />

      {/* FEATURES SECTION */}
      <section id="features" className="py-24 px-[5%] bg-[#111827]/90 relative z-10">
        <div className="max-w-7xl mx-auto">
          <div className="font-mono-code text-xs text-[#c9a84c] tracking-[0.18em] uppercase mb-3">
            Features
          </div>
          <h2 className="font-serif-display text-[clamp(2rem,4vw,3.2rem)] font-bold leading-[1.15]">
            Less typing,
            <br />
            <span className="italic font-normal">fewer surprises</span>
          </h2>
          <p className="text-[#8a8c96] mt-3 max-w-[520px] leading-[1.7]">
            Everything here works today. Click any of them to see it in the demo.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-[1.5px] mt-14 border border-[#c9a84c]/20 rounded-xl overflow-hidden bg-[#c9a84c]/20">
            {features.map((f) => (
              <div
                key={f.num}
                onClick={() => onNavigate('dashboard', { screen: f.screen })}
                className="feature-card-item bg-[#0b0f1a] hover:bg-[#1a2236] p-8 sm:p-10 relative overflow-hidden transition-colors cursor-pointer group"
              >
                <div
                  className="absolute top-0 left-0 right-0 h-[2px] opacity-0 group-hover:opacity-100 transition-opacity"
                  style={{
                    background: 'linear-gradient(90deg, transparent, #c9a84c, transparent)',
                  }}
                />
                <div className="w-12 h-12 rounded-lg bg-[#c9a84c]/15 border border-[#c9a84c]/25 flex items-center justify-center text-2xl mb-6">
                  {f.icon}
                </div>
                <div className="font-mono-code text-[0.68rem] text-[#c9a84c] tracking-[0.1em] mb-3">
                  {f.num}
                </div>
                <h3 className="font-serif-display text-2xl font-semibold mb-3 text-[#e8e6e0]">
                  {f.title}
                </h3>
                <p className="text-[#8a8c96] text-sm leading-[1.7]">{f.desc}</p>
                <div className="mt-5 text-[#c9a84c] text-xs font-semibold tracking-wider">
                  {f.badge} · <span className="underline">See it in the demo →</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS SECTION */}
      <section id="how" className="py-24 px-[5%] bg-[#0b0f1a] relative z-10">
        <div className="max-w-7xl mx-auto">
          <div className="font-mono-code text-xs text-[#c9a84c] tracking-[0.18em] uppercase mb-3">
            How it works
          </div>
          <h2 className="font-serif-display text-[clamp(2rem,4vw,3.2rem)] font-bold leading-[1.15]">
            Up and running
            <br />
            <span className="italic font-normal">in 3 steps</span>
          </h2>
          <p className="text-[#8a8c96] mt-3 max-w-[520px] leading-[1.7]">
            You don't need to connect any accounts or share marketplace passwords.
          </p>

          <div className="flex flex-col md:flex-row items-center md:items-start gap-10 md:gap-0 mt-16 relative">
            <div
              className="hidden md:block absolute top-9 left-[12%] right-[12%] h-px"
              style={{
                background: 'linear-gradient(90deg, transparent, #c9a84c, transparent)',
              }}
            />

            {[
              {
                num: '1',
                title: 'Add your product',
                desc: 'Type in the details and upload your photos once.',
              },
              {
                num: '2',
                title: 'Upload the files',
                desc: 'AI writes the listings. Check them, download a file for each marketplace, and upload it in your seller account.',
              },
              {
                num: '3',
                title: 'Bring in your orders',
                desc: 'Upload your order reports, and your stock, sales and profit update together.',
              },
            ].map((st) => (
              <div key={st.num} className="step-card-item flex-1 text-center px-6 relative z-10 max-w-sm">
                <div className="w-[72px] h-[72px] rounded-full bg-[#111827] border-2 border-[#c9a84c] flex items-center justify-center mx-auto mb-6 font-serif-display text-2xl font-bold text-[#c9a84c] relative">
                  <span>{st.num}</span>
                  <div className="absolute -inset-1.5 rounded-full border border-[#c9a84c]/20 pointer-events-none" />
                </div>
                <h3 className="font-serif-display text-xl font-semibold mb-2">{st.title}</h3>
                <p className="text-[#8a8c96] text-sm leading-[1.65]">{st.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* DASHBOARD PREVIEW SECTION */}
      <section className="py-24 px-[5%] bg-[#111827]/90 overflow-hidden relative z-10">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-[1fr_1.4fr] gap-12 lg:gap-16 items-center">
          <div>
            <div className="font-mono-code text-xs text-[#c9a84c] tracking-[0.18em] uppercase mb-3">
              Dashboard
            </div>
            <h2 className="font-serif-display text-[clamp(2rem,4vw,3.2rem)] font-bold leading-[1.15]">
              Your entire business,
              <br />
              <span className="italic font-normal">one screen</span>
            </h2>
            <p className="text-[#8a8c96] mt-3 max-w-[520px] leading-[1.7]">
              Stop switching between seller panels to work out how the month is going.
            </p>

            <ul className="mt-6 space-y-2.5 text-[#8a8c96] text-sm list-none">
              <li>✦ &nbsp;Orders from every marketplace in one list</li>
              <li>✦ &nbsp;Stock and low stock warnings</li>
              <li>✦ &nbsp;Sales by marketplace, category and product</li>
              <li>✦ &nbsp;Profit after fees and returns</li>
            </ul>

            <button
              type="button"
              onClick={() => onNavigate('dashboard', { screen: 'overview' })}
              className="mt-8 bg-[#c9a84c]/15 hover:bg-[#c9a84c] text-[#c9a84c] hover:text-[#0b0f1a] border border-[#c9a84c]/40 px-6 py-3 rounded font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              Try the demo →
            </button>
          </div>

          {/* Interactive Preview Window */}
          <div
            onClick={() => onNavigate('dashboard', { screen: 'overview' })}
            className="bg-[#1a2236] border border-[#c9a84c]/25 rounded-2xl overflow-hidden cursor-pointer hover:border-[#c9a84c]/60 transition-colors shadow-2xl"
          >
            <div className="bg-[#111827] px-5 py-3.5 border-b border-[#c9a84c]/20 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f57]" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#febc2e]" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#28c840]" />
              <span className="ml-2 text-xs text-[#8a8c96] font-mono-code">
                Sample data
              </span>
              <span className="ml-auto text-[11px] text-[#c9a84c] font-mono-code">
                Open the demo ↗
              </span>
            </div>

            <div className="p-6 flex flex-col gap-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="bg-[#111827] border border-[#c9a84c]/20 rounded-lg p-4">
                  <div className="text-[0.68rem] text-[#8a8c96] tracking-wider mb-1">TOTAL REVENUE</div>
                  <div className="font-serif-display text-2xl font-bold text-[#c9a84c] font-mono-code">
                    ₹4.2L
                  </div>
                  <div className="text-[0.68rem] text-[#4caf7e] mt-1">↑ 18% this month</div>
                </div>
                <div className="bg-[#111827] border border-[#c9a84c]/20 rounded-lg p-4">
                  <div className="text-[0.68rem] text-[#8a8c96] tracking-wider mb-1">ORDERS TODAY</div>
                  <div className="font-serif-display text-2xl font-bold text-[#c9a84c] font-mono-code">
                    347
                  </div>
                  <div className="text-[0.68rem] text-[#4caf7e] mt-1">↑ 12% vs yesterday</div>
                </div>
                <div className="col-span-2 sm:col-span-1 bg-[#111827] border border-[#c9a84c]/20 rounded-lg p-4">
                  <div className="text-[0.68rem] text-[#8a8c96] tracking-wider mb-1">ACTIVE LISTINGS</div>
                  <div className="font-serif-display text-2xl font-bold text-[#c9a84c] font-mono-code">
                    1,284
                  </div>
                  <div className="text-[0.68rem] text-[#4caf7e] mt-1">↑ 42 new</div>
                </div>
              </div>

              <div className="hidden sm:block bg-[#111827] border border-[#c9a84c]/20 rounded-lg p-4">
                <div className="text-[0.7rem] text-[#8a8c96] mb-3">WEEKLY SALES — ALL PLATFORMS</div>
                <div className="flex items-end gap-2 h-[60px]">
                  {[55, 70, 45, 80, 65, 90, 75].map((h, i) => (
                    <div
                      key={i}
                      className="flex-1 rounded-t bg-[#c9a84c]/15 border-t-2 border-[#c9a84c] unisell-bar-grow"
                      style={{ height: `${h}%`, animationDelay: `${i * 0.1}s` }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                {[
                  { name: 'Amazon India', color: '#ff9900', pct: 78, val: '₹1.8L' },
                  { name: 'Flipkart', color: '#2874f0', pct: 55, val: '₹1.2L' },
                  { name: 'Meesho', color: '#e94560', pct: 40, val: '₹82K' },
                  { name: 'ONDC', color: '#4caf7e', pct: 22, val: '₹38K' },
                ].map((plat) => (
                  <div
                    key={plat.name}
                    className="bg-[#111827] border border-[#c9a84c]/20 rounded-md px-4 py-2.5 flex items-center justify-between"
                  >
                    <div className="text-xs font-medium flex items-center gap-2 w-28">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: plat.color }}
                      />
                      <span>{plat.name}</span>
                    </div>
                    <div className="flex-1 mx-4 h-1 bg-white/5 rounded">
                      <div
                        className="h-full rounded bg-[#c9a84c]"
                        style={{ width: `${plat.pct}%` }}
                      />
                    </div>
                    <div className="font-mono-code text-xs text-[#c9a84c] w-12 text-right">
                      {plat.val}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="py-24 px-[5%] bg-[#0b0f1a] relative z-10">
        <div className="mx-auto max-w-3xl">
          <h2 className="font-serif-display text-4xl sm:text-5xl font-bold text-[#e8e6e0] text-center">
            Free during early access
          </h2>
          <p className="mt-4 text-base text-[#a8aab8] text-center">
            We&apos;re still building, so there&apos;s nothing to pay and no card to add.
          </p>

          <div className="mt-10 rounded-2xl border-2 border-[#c9a84c] bg-[#111827] p-7 sm:p-9">
            <div className="text-4xl font-bold text-[#c9a84c] font-mono-code">₹0</div>
            <ul className="mt-6 grid sm:grid-cols-2 gap-3 list-none p-0 m-0">
              {FREE_NOW.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-[#e8e6e0]">
                  <Check aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#3ecf8e]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => onNavigate('login', { tab: 'reg' })}
              className="mt-8 w-full sm:w-auto bg-[#c9a84c] hover:bg-[#e8c97a] text-[#0b0f1a] px-8 py-3 rounded-lg font-bold text-sm cursor-pointer border-none"
            >
              Start free
            </button>
          </div>

          <div className="mt-8 text-center">
            <p className="text-sm text-[#a8aab8]">
              Monthly plans we&apos;re considering for later. You won&apos;t be moved to a paid plan without agreeing to it.
            </p>
            <ul className="mt-4 flex flex-wrap justify-center gap-x-8 gap-y-3 list-none p-0 m-0">
              {PLANNED_PLANS.map((plan) => (
                <li key={plan.name} className="text-sm text-[#e8e6e0]">
                  {plan.name} <span className="text-[#a8aab8] font-mono-code">{plan.price}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* WHAT'S READY AND WHAT'S NEXT */}
      <section id="ready" className="py-24 px-[5%] bg-[#111827]/90 relative z-10">
        <div className="max-w-5xl mx-auto">
          <h2 className="font-serif-display text-[clamp(2rem,4vw,3.2rem)] font-bold leading-[1.15]">
            What&apos;s ready, and what isn&apos;t yet
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 mt-10">
            <div>
              <h3 className="text-base font-semibold text-[#3ecf8e] mb-4">Works today</h3>
              <ul className="space-y-3 list-none p-0 m-0">
                {FREE_NOW.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm text-[#e8e6e0]">
                    <Check aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#3ecf8e]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#c9a84c] mb-4">Planned</h3>
              <ul className="space-y-3 list-none p-0 m-0">
                {COMING_NEXT.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm text-[#a8aab8]">
                    <span aria-hidden="true" className="mt-1.5 w-2 h-2 rounded-full border border-[#c9a84c] shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-5 text-xs text-[#a8aab8]">
                Some of these need approval from the marketplaces, so we can&apos;t promise dates.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5-ROW ANIMATED MARQUEE TILE MATRIX CTA SECTION (from startup-template-sage.vercel.app Module 1001) */}
      <MarqueeTileMatrixCTA
        onStartTrial={() => onNavigate('login', { tab: 'reg' })}
        onOpenCommandCenter={() => onNavigate('dashboard', { screen: 'overview' })}
      />

      {/* MULTI-COLUMN STARTUP FOOTER (from startup-template-sage.vercel.app + UNISELL) */}
      <footer className="bg-[#0b0f1a] border-t border-[#c9a84c]/20 relative z-10">
        <div className="mx-auto w-full max-w-screen-xl px-6 md:px-8 py-14">
          <div className="md:flex md:justify-between gap-8 pb-12 border-b border-white/10">
            <div className="mb-10 md:mb-0 flex flex-col gap-3 max-w-xs">
              <a
                href="#top"
                onClick={(e) => {
                  e.preventDefault();
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="font-serif-display text-2xl font-bold tracking-[0.08em] text-[#c9a84c] no-underline"
              >
                UNI<span className="text-[#e8e6e0]">SELL</span>
              </a>
              <p className="text-sm text-[#8a8c96] leading-relaxed">
                Listings, orders, stock and profit in one place, for Indian online sellers.
              </p>
              <div className="text-xs text-[#c9a84c] font-mono-code">✦ UNISELL · Built by Hanish</div>
            </div>

            <div className="grid grid-cols-2 gap-8 sm:gap-16">
              <div>
                <h2 className="mb-4 text-xs font-mono-code tracking-wider font-semibold text-[#e8e6e0] uppercase">
                  Product
                </h2>
                <ul className="gap-2.5 grid list-none p-0 m-0">
                  <li>
                    <button
                      type="button"
                      onClick={() => scrollToSection('features')}
                      className="cursor-pointer text-[#8a8c96] hover:text-[#c9a84c] duration-200 text-sm bg-transparent border-none p-0"
                    >
                      Features
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => scrollToSection('pricing')}
                      className="cursor-pointer text-[#8a8c96] hover:text-[#c9a84c] duration-200 text-sm bg-transparent border-none p-0"
                    >
                      Pricing
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => onNavigate('dashboard', { screen: 'overview' })}
                      className="cursor-pointer text-[#8a8c96] hover:text-[#c9a84c] duration-200 text-sm bg-transparent border-none p-0"
                    >
                      Demo
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => setInfoModal('faq')}
                      className="cursor-pointer text-[#8a8c96] hover:text-[#c9a84c] duration-200 text-sm bg-transparent border-none p-0"
                    >
                      FAQ
                    </button>
                  </li>
                </ul>
              </div>

              <div>
                <h2 className="mb-4 text-xs font-mono-code tracking-wider font-semibold text-[#e8e6e0] uppercase">
                  Legal
                </h2>
                <ul className="gap-2.5 grid list-none p-0 m-0">
                  <li>
                    <button
                      type="button"
                      onClick={() => setInfoModal('terms')}
                      className="cursor-pointer text-[#8a8c96] hover:text-[#c9a84c] duration-200 text-sm bg-transparent border-none p-0"
                    >
                      Terms of Service
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => setInfoModal('privacy')}
                      className="cursor-pointer text-[#8a8c96] hover:text-[#c9a84c] duration-200 text-sm bg-transparent border-none p-0"
                    >
                      Privacy Policy
                    </button>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <span className="text-xs text-[#8a8c96]">
              Copyright © {new Date().getFullYear()} UNISELL. All Rights Reserved.
            </span>
          </div>
        </div>
      </footer>

      {/* INFO / CONTACT / FAQ MODAL */}
      {infoModal && (
        <div
          onClick={() => setInfoModal(null)}
          className="fixed inset-0 bg-[#090d18]/85 backdrop-blur-sm flex items-center justify-center z-[2000] p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#111827] border border-[#c9a84c]/30 rounded-2xl p-8 max-w-md w-full max-h-[85vh] overflow-y-auto relative shadow-2xl"
          >
            <button
              type="button"
              aria-label="Close modal"
              onClick={() => setInfoModal(null)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-[#1a2236] border border-white/10 text-[#8a8c96] hover:text-[#c9a84c] flex items-center justify-center cursor-pointer"
            >
              ✕
            </button>

            {infoModal === 'privacy' && (
              <div>
                <h3 className="font-serif-display text-2xl font-bold text-[#c9a84c] mb-3">
                  Privacy Policy
                </h3>
                <div className="text-sm text-[#a8aab8] leading-relaxed space-y-3">
                  <p>
                    <strong className="text-[#e8e6e0]">What we keep:</strong> your name, email and store details, plus the
                    products, orders, costs and photos you add. Your account and store are kept with Google Firebase, and
                    your photos with Cloudinary. Anyone who has a photo&apos;s link can open it.
                  </p>
                  <p>
                    <strong className="text-[#e8e6e0]">AI:</strong> when you use the AI, your message or product details and
                    a short summary of your store are sent to our AI provider, Groq, to write the answer.
                  </p>
                  <p>
                    <strong className="text-[#e8e6e0]">Your customers:</strong> order reports are read in your browser. We
                    don&apos;t save customer names, phone numbers or addresses from them.
                  </p>
                  <p>We don&apos;t show ads or sell your data, and we never ask for your marketplace password.</p>
                </div>
              </div>
            )}

            {infoModal === 'terms' && (
              <div>
                <h3 className="font-serif-display text-2xl font-bold text-[#c9a84c] mb-3">
                  Terms of Service
                </h3>
                <div className="text-sm text-[#a8aab8] leading-relaxed space-y-3">
                  <p>
                    UNISELL is in early access and free to use. Things may change or stop working at times, so keep your own
                    copy of anything important.
                  </p>
                  <p>Your products, photos and listings stay yours.</p>
                  <p>
                    Check what the AI writes before you upload it, especially HSN codes. Profit figures are estimates from the
                    numbers you enter, not tax or accounting advice.
                  </p>
                </div>
              </div>
            )}

            {infoModal === 'faq' && (
              <div className="space-y-4">
                <h3 className="font-serif-display text-2xl font-bold text-[#c9a84c]">
                  Frequently Asked Questions
                </h3>
                {[
                  {
                    q: 'Does UNISELL put my products on Amazon for me?',
                    a: 'Not yet. AI writes the listing and gives you a file, and you upload it in your seller account.',
                  },
                  {
                    q: 'Do my orders come in automatically?',
                    a: 'Not yet. Upload the order report from your seller account, or add orders by hand.',
                  },
                  { q: 'Do I need to share my seller password?', a: 'No. Never share it with us or anyone else.' },
                  { q: 'How much does it cost?', a: 'Nothing during early access, and you do not need to add a card.' },
                ].map((item) => (
                  <div key={item.q}>
                    <div className="text-sm font-semibold text-[#e8e6e0]">{item.q}</div>
                    <p className="text-sm text-[#a8aab8] mt-1">{item.a}</p>
                  </div>
                ))}
              </div>
            )}

          </div>
        </div>
      )}

      {/* FLOATING UNISELL AI ASSISTANT ON LANDING PAGE */}
      <FloatingAIAssistant
        onOpenCommandCenter={() => onNavigate('dashboard', { screen: 'overview' })}
      />
    </div>
  );
};
