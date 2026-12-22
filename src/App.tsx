/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { PageView, DashboardScreen, UserProfile } from './types';
import { LandingPage } from './components/LandingPage';
import { AuthPage } from './components/AuthPage';
import { DashboardPage } from './components/DashboardPage';
import { OfflinePage } from './components/OfflinePage';
import { EngagementEffects } from './components/EngagementEffects';
import { isFirebaseConfigured, watchAuth, toUserProfile, logout } from './lib/firebase';

const DEFAULT_USER: UserProfile = {
  name: 'Rahul Mehta',
  email: 'rahul@mehtaethnic.in',
  businessName: 'Mehta Ethnic House',
  plan: 'Pragati Plan',
  emailVerified: true,
};

// Where this tab was, so a refresh comes back to the same place.
const VIEW_KEY = 'unisell_view';
const SCREENS: DashboardScreen[] = ['overview', 'products', 'orders', 'profit', 'inventory', 'analytics', 'campaigns'];
interface SavedView {
  page: PageView;
  screen: DashboardScreen;
  signedIn: boolean;
}
function loadView(): SavedView | null {
  try {
    const v = JSON.parse(sessionStorage.getItem(VIEW_KEY) || 'null') as SavedView | null;
    return v && (v.page === 'dashboard' || v.page === 'login') && SCREENS.includes(v.screen) ? v : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [savedView] = useState(loadView);
  // Firebase takes a moment to confirm the login. The dashboard waits for it, because it
  // decides on opening which account's store to load.
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured);
  const [signedIn, setSignedIn] = useState(false);
  const wasSignedIn = useRef(savedView?.signedIn ?? false);

  const [page, setPage] = useState<PageView>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' || params.get('page') === 'dashboard') {
      return 'dashboard';
    }
    if (params.get('page') === 'login' || params.get('new') === 'true') {
      return 'login';
    }
    if (params.get('page') === 'offline') {
      return 'offline';
    }
    return savedView?.page ?? 'landing';
  });

  const [authTab, setAuthTab] = useState<'si' | 'reg'>('si');
  const [dashboardScreen, setDashboardScreen] = useState<DashboardScreen>(savedView?.screen ?? 'overview');

  const [user, setUser] = useState<UserProfile>(() => {
    try {
      const saved = localStorage.getItem('unisell_user');
      return saved ? JSON.parse(saved) : DEFAULT_USER;
    } catch {
      return DEFAULT_USER;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('unisell_user', JSON.stringify(user));
    } catch {
      // ignore storage errors
    }
  }, [user]);

  // Keep the profile in sync with the real Firebase session (no-op in demo mode).
  useEffect(() => {
    return watchAuth((fbUser) => {
      if (fbUser) {
        setUser(toUserProfile(fbUser));
        setPage((p) => (p === 'login' ? 'dashboard' : p));
      } else if (isFirebaseConfigured) {
        // Signed out here or in another tab: stop showing that seller's store.
        setUser(DEFAULT_USER);
        if (wasSignedIn.current) setPage((p) => (p === 'dashboard' ? 'login' : p));
      }
      wasSignedIn.current = !!fbUser;
      setSignedIn(!!fbUser);
      setAuthReady(true);
    });
  }, []);

  useEffect(() => {
    if (!authReady) return;
    try {
      sessionStorage.setItem(VIEW_KEY, JSON.stringify({ page, screen: dashboardScreen, signedIn }));
    } catch {
      // ignore storage errors
    }
  }, [authReady, page, dashboardScreen, signedIn]);

  const handleNavigate = (
    nextPage: PageView,
    options?: { tab?: 'si' | 'reg'; screen?: DashboardScreen }
  ) => {
    if (options?.tab) {
      setAuthTab(options.tab);
    }
    if (options?.screen) {
      setDashboardScreen(options.screen);
    }
    // Already signed in, so there's no need to ask for the password again.
    setPage(nextPage === 'login' && signedIn ? 'dashboard' : nextPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLoginSuccess = (loggedInUser: UserProfile) => {
    setUser(loggedInUser);
    setPage('dashboard');
  };

  const handleLogout = () => {
    wasSignedIn.current = false;
    setSignedIn(false);
    setDashboardScreen('overview');
    logout().catch(() => {});
    try {
      localStorage.removeItem('unisell_user');
    } catch {
      // ignore storage errors
    }
    setUser(DEFAULT_USER);
    setPage('landing');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <EngagementEffects enableGravityButton={page === 'landing'} />

      {page === 'landing' && <LandingPage onNavigate={handleNavigate} />}

      {page === 'login' && (
        <AuthPage
          initialTab={authTab}
          onNavigate={handleNavigate}
          onLoginSuccess={handleLoginSuccess}
        />
      )}

      {page === 'dashboard' && !authReady && (
        <div
          role="status"
          className="min-h-screen bg-[#090d18] text-[#a8aab8] flex items-center justify-center text-sm"
        >
          Opening your store…
        </div>
      )}

      {page === 'dashboard' && authReady && (
        <DashboardPage
          key={user.email}
          initialScreen={dashboardScreen}
          onScreenChange={setDashboardScreen}
          user={user}
          onNavigate={handleNavigate}
          onLogout={handleLogout}
        />
      )}

      {page === 'offline' && <OfflinePage onNavigate={handleNavigate} />}
    </>
  );
}
