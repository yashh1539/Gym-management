import { Outlet, NavLink, useLocation } from 'react-router-dom';
import { Home, Users, RefreshCw, MoreHorizontal } from 'lucide-react';
import { clsx } from 'clsx';
import { useAuth } from '@/hooks/useAuth';
import t from '@/i18n/en';

const navItems = [
  { to: '/', icon: Home, label: t.navHome },
  { to: '/members', icon: Users, label: t.navMembers },
  { to: '/renewals', icon: RefreshCw, label: t.navRenewals },
  { to: '/more', icon: MoreHorizontal, label: t.navMore },
] as const;

export function AppShell() {
  const { user, logout } = useAuth();
  const location = useLocation();

  // Show "More" menu items inline on desktop
  const isMoreRoute = ['/reports', '/settings'].some((p) => location.pathname.startsWith(p));

  return (
    <div className="flex min-h-[100dvh] flex-col lg:flex-row">
      {/* Desktop side nav (1024px+) */}
      <nav
        className="hidden lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-border lg:bg-surface-raised"
        aria-label="Main navigation"
      >
        <div className="flex items-center gap-2 px-6 py-5 border-b border-border">
          <div className="h-8 w-8 rounded-lg bg-primary-600 flex items-center justify-center text-white font-bold text-sm">
            G
          </div>
          <span className="text-lg font-semibold text-on-surface">{t.appName}</span>
        </div>

        <div className="flex-1 px-3 py-4 space-y-1">
          {navItems.filter(n => n.to !== '/more').map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                clsx(
                  'flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium min-h-touch touch-manipulation transition-colors',
                  isActive
                    ? 'bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300'
                    : 'text-on-surface-muted hover:bg-surface-overlay hover:text-on-surface',
                )
              }
            >
              <item.icon className="h-5 w-5 shrink-0" aria-hidden="true" />
              {item.label}
            </NavLink>
          ))}

          {/* Owner-only links */}
          {user?.role === 'owner' && (
            <>
              <NavLink
                to="/reports"
                className={({ isActive }) =>
                  clsx(
                    'flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium min-h-touch touch-manipulation transition-colors',
                    isActive
                      ? 'bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300'
                      : 'text-on-surface-muted hover:bg-surface-overlay hover:text-on-surface',
                  )
                }
              >
                {t.reportsTitle}
              </NavLink>
              <NavLink
                to="/settings"
                className={({ isActive }) =>
                  clsx(
                    'flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium min-h-touch touch-manipulation transition-colors',
                    isActive
                      ? 'bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300'
                      : 'text-on-surface-muted hover:bg-surface-overlay hover:text-on-surface',
                  )
                }
              >
                {t.settingsTitle}
              </NavLink>
            </>
          )}
        </div>

        <div className="border-t border-border px-3 py-4">
          <button
            onClick={logout}
            className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-status-expired hover:bg-status-expired-bg w-full min-h-touch touch-manipulation transition-colors"
          >
            {t.logout}
          </button>
        </div>
      </nav>

      {/* Main content */}
      <main
        className="flex-1 pb-20 lg:pb-0"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <Outlet />
      </main>

      {/* Mobile bottom nav (< 1024px) */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-surface lg:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        aria-label="Main navigation"
      >
        <div className="flex items-center justify-around">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to === '/more' ? (user?.role === 'owner' ? '/reports' : '/settings') : item.to}
              end={item.to === '/'}
              className={({ isActive }) => {
                const active = item.to === '/more' ? isMoreRoute : isActive;
                return clsx(
                  'flex flex-col items-center gap-0.5 py-2 px-3 text-xs font-medium min-h-touch min-w-touch touch-manipulation transition-colors',
                  active
                    ? 'text-primary-600 dark:text-primary-400'
                    : 'text-on-surface-muted',
                );
              }}
            >
              <item.icon className="h-5 w-5" aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
