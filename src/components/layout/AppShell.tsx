import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  BookOpen,
  Bot,
  Building2,
  Compass,
  Contrast,
  FileText,
  GitBranch,
  HeartHandshake,
  KanbanSquare,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  ScanLine,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  TrendingUp,
  Users,
  WifiLow,
  X,
} from 'lucide-react';
import { CommandPalette } from '@/components/shared/CommandPalette';
import { useApp } from '@/contexts/AppContext';
import { LANGUAGE_LABELS, t } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { OpportiaLogo } from '@/components/shared/OpportiaLogo';
import type { AppRole, SupportedLanguage } from '@/types/domain';

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    demoMode,
    activeRole,
    setDemoRole,
    resetDemoState,
    language,
    setLanguage,
    darkMode,
    setDarkMode,
    highContrast,
    setHighContrast,
    lowBandwidth,
    setLowBandwidth,
    notifications,
    markNotificationRead,
    signOut,
    toasts,
    dismissToast,
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const navItems = [
    { to: '/dashboard', label: t(language, 'navDashboard'), icon: LayoutDashboard },
    { to: '/opportunities', label: t(language, 'navOpportunities'), icon: Compass },
    { to: '/reverse-engine', label: t(language, 'navReverseEngine'), icon: GitBranch },
    { to: '/scanner', label: t(language, 'navScanner'), icon: ScanLine },
    { to: '/roadmaps', label: t(language, 'navRoadmaps'), icon: BookOpen },
    { to: '/applications', label: t(language, 'navApplications'), icon: KanbanSquare },
    { to: '/assistant', label: t(language, 'navAssistant'), icon: Bot },
    { to: '/resume', label: t(language, 'navResume'), icon: FileText },
    { to: '/mentorship', label: t(language, 'navMentorship'), icon: Users },
    { to: '/impact', label: t(language, 'navImpact'), icon: TrendingUp },
    ...(activeRole === 'institution' || activeRole === 'admin' || demoMode
      ? [{ to: '/institution', label: t(language, 'navInstitution'), icon: Building2 }]
      : []),
    ...(activeRole === 'admin' || demoMode
      ? [{ to: '/admin', label: t(language, 'navAdmin'), icon: ShieldCheck }]
      : []),
    { to: '/settings', label: t(language, 'navSettings'), icon: Settings },
  ];

  const mobileTabs = [
    { to: '/dashboard', label: 'Home', icon: LayoutDashboard },
    { to: '/opportunities', label: 'Discover', icon: Compass },
    { to: '/reverse-engine', label: 'Reverse', icon: GitBranch },
    { to: '/applications', label: 'Track', icon: KanbanSquare },
    { to: '/assistant', label: 'PathAI', icon: Bot },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to main content
      </a>

      {/* Demo Mode Banner */}
      {demoMode && (
        <div className="no-print border-b border-amber-300/60 bg-amber-50 px-4 py-2 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-100">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-medium">
              <Sparkles className="h-3.5 w-3.5 text-amber-600 dark:text-amber-300" />
              <span>{t(language, 'demoBadge')}</span>
              <span className="hidden sm:inline text-amber-800/80 dark:text-amber-200/80">
                — Data stored locally in browser; separate from Supabase production records.
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="demo-role-select" className="text-[11px] font-semibold uppercase tracking-wide">
                View as:
              </label>
              <select
                id="demo-role-select"
                value={activeRole}
                onChange={(e) => setDemoRole(e.target.value as AppRole)}
                className="rounded border border-amber-400/60 bg-white px-2 py-0.5 text-xs font-medium text-slate-900 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="student">Student</option>
                <option value="mentor">Mentor</option>
                <option value="institution">Institution</option>
                <option value="admin">Administrator</option>
              </select>
              <Button size="sm" variant="outline" onClick={resetDemoState} className="h-6 px-2 text-xs">
                <RotateCcw className="h-3 w-3" /> Reset Demo
              </Button>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-1">
        {/* Desktop Sidebar */}
        <aside
          className={cn(
            'no-print hidden lg:flex lg:flex-col lg:border-r lg:border-border lg:bg-card transition-all duration-200',
            sidebarCollapsed ? 'lg:w-[72px]' : 'lg:w-64'
          )}
        >
          <div className="flex h-16 items-center justify-between border-b border-border px-4">
            <Link to="/" aria-label="Opportia Home">
              <OpportiaLogo showTagline={!sidebarCollapsed} compact={sidebarCollapsed} />
            </Link>
            <button
              type="button"
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              onClick={() => setSidebarCollapsed((v) => !v)}
              className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            >
              {sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </button>
          </div>

          <nav aria-label="Main navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  title={sidebarCollapsed ? item.label : undefined}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 rounded-full py-2 text-sm font-medium transition-all duration-200',
                      sidebarCollapsed ? 'justify-center px-2' : 'px-3.5',
                      isActive
                        ? 'bg-gradient-to-r from-[#25104F] to-[#4C1D95] text-white shadow-sm font-semibold'
                        : 'text-muted-foreground hover:bg-[#E9DDFB]/40 hover:text-foreground'
                    )
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {!sidebarCollapsed && <span>{item.label}</span>}
                </NavLink>
              );
            })}
          </nav>

          {/* Illustrated Profile Completion Card */}
          <div className="p-3 space-y-2.5">
            {!sidebarCollapsed && (
              <div className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-[#FAF6F5] via-[#E9DDFB]/60 to-[#FCE0D5]/70 p-4 dark:from-[#1E113A] dark:via-[#25104F]/80 dark:to-[#110A1F]">
                <svg
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-4 -top-4 h-20 w-28 opacity-80"
                  viewBox="0 0 120 80"
                  fill="none"
                >
                  <circle cx="88" cy="24" r="14" fill="#FCE0D5" fillOpacity="0.9" />
                  <path d="M0,80 C30,45 65,65 120,30 L120,80 Z" fill="#C4B5FD" fillOpacity="0.45" />
                  <path d="M20,80 C55,55 85,70 120,50 L120,80 Z" fill="#5B21B6" fillOpacity="0.22" />
                </svg>
                <div className="relative z-10 space-y-2">
                  <div className="text-sm font-semibold leading-snug text-foreground">
                    Unlock your next opportunity
                  </div>
                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    Complete your profile to get personalized matches.
                  </p>
                  <Button
                    size="sm"
                    className="w-full rounded-full bg-[#25104F] text-white hover:bg-[#5B21B6] text-xs h-8"
                    onClick={() => navigate('/settings')}
                  >
                    Complete Profile →
                  </Button>
                </div>
              </div>
            )}

            <Button
              variant="ghost"
              size="sm"
              title={sidebarCollapsed ? t(language, 'signOut') : undefined}
              className={cn(
                'w-full text-muted-foreground rounded-full',
                sidebarCollapsed ? 'justify-center px-2' : 'justify-start'
              )}
              onClick={async () => {
                await signOut();
                navigate('/');
              }}
            >
              <LogOut className="h-4 w-4" />
              {!sidebarCollapsed && t(language, 'signOut')}
            </Button>
          </div>
        </aside>

        {/* Main Content Column */}
        <div className="flex flex-1 flex-col min-w-0">
          {/* Top Header */}
          <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-card/95 px-4 backdrop-blur-sm">
            <div className="flex items-center gap-2 lg:hidden">
              <button
                type="button"
                aria-label="Open navigation menu"
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-lg p-2 hover:bg-muted"
              >
                <Menu className="h-5 w-5" />
              </button>
              <Link to="/" aria-label="Opportia Home">
                <OpportiaLogo compact />
              </Link>
            </div>

            <div className="hidden lg:flex items-center gap-2 text-xs text-muted-foreground">
              <HeartHandshake className="h-3.5 w-3.5 text-accent" />
              <span>Opportunity Access for Every Student</span>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                aria-label="Open universal search"
                onClick={() => setSearchOpen(true)}
                className="hidden sm:inline-flex items-center gap-2 rounded-full border border-border bg-background/80 px-3 py-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                <Search className="h-3.5 w-3.5" />
                <span>Search</span>
                <kbd className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium">⌘K</kbd>
              </button>
              {/* Language Switcher */}
              <select
                aria-label="Select interface language"
                value={language}
                onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
                className="h-8 rounded-lg border border-border bg-card px-2 text-xs font-medium"
              >
                {(['en', 'hi', 'mr'] as SupportedLanguage[]).map((code) => (
                  <option key={code} value={code}>
                    {LANGUAGE_LABELS[code]}
                  </option>
                ))}
              </select>

              {/* Low-bandwidth toggle */}
              <button
                type="button"
                aria-label="Toggle low-bandwidth mode"
                aria-pressed={lowBandwidth}
                title={t(language, 'lowBandwidth')}
                onClick={() => setLowBandwidth(!lowBandwidth)}
                className={cn(
                  'rounded-lg p-2 text-xs border transition-colors',
                  lowBandwidth ? 'border-accent bg-accent/10 text-accent' : 'border-transparent hover:bg-muted text-muted-foreground'
                )}
              >
                <WifiLow className="h-4 w-4" />
              </button>

              {/* High contrast toggle */}
              <button
                type="button"
                aria-label="Toggle high-contrast mode"
                aria-pressed={highContrast}
                title={t(language, 'highContrast')}
                onClick={() => setHighContrast(!highContrast)}
                className={cn(
                  'rounded-lg p-2 text-xs border transition-colors',
                  highContrast ? 'border-primary bg-primary/10 text-primary' : 'border-transparent hover:bg-muted text-muted-foreground'
                )}
              >
                <Contrast className="h-4 w-4" />
              </button>

              {/* Dark mode toggle */}
              <button
                type="button"
                aria-label="Toggle dark mode"
                aria-pressed={darkMode}
                title={t(language, 'darkMode')}
                onClick={() => setDarkMode(!darkMode)}
                className="rounded-lg p-2 text-muted-foreground hover:bg-muted"
              >
                {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>

              {/* Notifications */}
              <div className="relative">
                <button
                  type="button"
                  aria-label="View notifications"
                  onClick={() => setNotifOpen((v) => !v)}
                  className="relative rounded-lg p-2 text-muted-foreground hover:bg-muted"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-xl border border-border bg-card p-3 shadow-xl z-50">
                    <div className="flex items-center justify-between pb-2 border-b border-border">
                      <span className="text-xs font-semibold">Notifications</span>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        className="text-xs text-muted-foreground hover:text-foreground"
                      >
                        Close
                      </button>
                    </div>
                    <div className="mt-2 max-h-72 space-y-2 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="py-4 text-center text-xs text-muted-foreground">No notifications yet.</p>
                      ) : (
                        notifications.map((n) => (
                          <div
                            key={n.id}
                            onClick={() => {
                              markNotificationRead(n.id);
                              if (n.linkUrl) {
                                setNotifOpen(false);
                                navigate(n.linkUrl);
                              }
                            }}
                            className={cn(
                              'cursor-pointer rounded-lg border p-2.5 text-xs transition-colors hover:bg-muted/60',
                              n.isRead ? 'border-border opacity-75' : 'border-primary/30 bg-primary/5'
                            )}
                          >
                            <div className="flex items-center justify-between gap-2 font-semibold">
                              <span>{n.title}</span>
                              {!n.isRead && <Badge variant="default">New</Badge>}
                            </div>
                            <p className="mt-1 text-muted-foreground leading-relaxed">{n.body}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </header>

          {/* Main Workspace Area */}
          <main id="main-content" className="flex-1 p-4 pb-24 sm:p-6 lg:pb-8">
            <div key={location.pathname} className="mx-auto max-w-7xl page-transition">
              {children}
            </div>
          </main>
          <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
        </div>
      </div>

      {/* Mobile Slide-out Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/50" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative z-10 flex w-72 flex-col bg-card p-4 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-border">
              <OpportiaLogo />
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded p-1 hover:bg-muted"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="mt-3 flex-1 space-y-1 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium',
                        isActive ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted'
                      )
                    }
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                setMobileMenuOpen(false);
                await signOut();
                navigate('/');
              }}
            >
              <LogOut className="h-4 w-4" />
              {t(language, 'signOut')}
            </Button>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile bottom navigation"
        className="no-print fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-border bg-card py-1.5 lg:hidden"
      >
        {mobileTabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center gap-0.5 rounded-md px-2 py-1 text-[11px] font-medium',
                  isActive ? 'text-primary' : 'text-muted-foreground'
                )
              }
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Toast Notifications */}
      <div aria-live="polite" className="no-print fixed bottom-16 right-4 z-50 flex flex-col gap-2 lg:bottom-5">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={cn(
              'flex w-80 items-start justify-between gap-3 rounded-xl border bg-card p-3.5 shadow-card text-sm',
              toast.variant === 'danger' && 'border-red-300 dark:border-red-800',
              toast.variant === 'warning' && 'border-amber-300 dark:border-amber-800',
              toast.variant === 'success' && 'border-blue-300 dark:border-blue-800'
            )}
          >
            <div>
              <div className="font-semibold">{toast.title}</div>
              {toast.description && <div className="mt-0.5 text-xs text-muted-foreground">{toast.description}</div>}
            </div>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => dismissToast(toast.id)}
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
