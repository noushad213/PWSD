'use client';

import { useAuthStore } from '@/store/auth-store';
import { useEffect, useState } from 'react';
import { AuthView } from '@/components/views/auth-view';
import { SchemesView } from '@/components/views/schemes-view';
import { SchemeDetailView } from '@/components/views/scheme-detail-view';
import { GrievancesView } from '@/components/views/grievances-view';
import { DashboardView } from '@/components/views/dashboard-view';
import { Navbar } from '@/components/navbar';

export default function Home() {
  const { currentView, isAuthenticated, refreshUser } = useAuthStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const timer = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(timer);
  }, []);

  // On mount: refresh user data from DB to ensure departmentId is up-to-date.
  // This handles cases where the DB was re-seeded or schema changed.
  useEffect(() => {
    if (mounted && isAuthenticated) {
      refreshUser();
    }
  }, [mounted, isAuthenticated, refreshUser]);

  if (!mounted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-muted-foreground text-lg">Loading PWSD...</div>
      </div>
    );
  }

  const renderView = () => {
    if (!isAuthenticated) return <AuthView />;
    switch (currentView) {
      case 'auth':
        return <AuthView />;
      case 'schemes':
        return <SchemesView />;
      case 'scheme-detail':
        return <SchemeDetailView />;
      case 'grievances':
        return <GrievancesView />;
      case 'dashboard':
        return <DashboardView />;
      default:
        return <SchemesView />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {isAuthenticated && <Navbar />}
      <main className="flex-1">
        {renderView()}
      </main>
    </div>
  );
}
