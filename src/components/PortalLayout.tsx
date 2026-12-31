import { useState, type ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LogOut, Menu, Moon, Sun, X, type LucideIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { GlobalFooter } from './GlobalFooter';

export const GHU_LOGO_SRC = '/src/assets/images/ghu_logo_hd_1798743577969.jpg';

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
}

interface PortalLayoutProps {
  portalLabel: string;
  pageTitle: string;
  breadcrumbSection: string;
  navItems: NavItem[];
  children: ReactNode;
}

export function PortalLayout({
  portalLabel,
  pageTitle,
  breadcrumbSection,
  navItems,
  children,
}: PortalLayoutProps) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Desktop Sidebar — GHU Forest Green */}
      <aside className="no-print hidden w-64 shrink-0 flex-col bg-[#0C4F24] text-white lg:flex dark:border-r dark:border-slate-800 dark:bg-slate-900">
        <div className="flex h-16 items-center gap-2.5 border-b border-white/15 px-4">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white p-0.5 ring-1 ring-[#C9A145]/70">
            <img
              src={GHU_LOGO_SRC}
              alt="Green Hope University official crest"
              className="h-full w-full object-contain"
            />
          </div>
          <span className="truncate font-display text-xs font-extrabold tracking-wide whitespace-nowrap">
            GREEN HOPE UNIVERSITY
          </span>
        </div>

        <div className="px-5 pt-5 pb-2">
          <p className="text-xs font-medium text-emerald-200 dark:text-slate-400">
            {portalLabel}
          </p>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-2" aria-label={`${portalLabel} navigation`}>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-white/15 text-white ring-1 ring-[#C9A145]/40'
                      : 'text-emerald-100 hover:bg-white/10 hover:text-white dark:text-slate-300 dark:hover:bg-slate-800'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-white/15 p-4">
          <div className="mb-3 px-2">
            <p className="truncate text-sm font-semibold text-white">
              {user?.full_name ?? 'Account'}
            </p>
            <p className="truncate font-mono text-xs text-emerald-200 dark:text-slate-400 tabular-nums">
              {user?.student_id ?? ''}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#EF4444] px-4 py-2 text-sm font-medium text-white whitespace-nowrap transition-colors hover:bg-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative flex w-72 max-w-[85vw] flex-col bg-[#0C4F24] text-white dark:bg-slate-900">
            <div className="flex h-16 items-center justify-between border-b border-white/15 px-4">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white p-0.5 ring-1 ring-[#C9A145]/70">
                  <img
                    src={GHU_LOGO_SRC}
                    alt="Green Hope University official crest"
                    className="h-full w-full object-contain"
                  />
                </div>
                <span className="truncate font-display text-xs font-extrabold tracking-wide whitespace-nowrap">
                  GREEN HOPE UNIVERSITY
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-emerald-100 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 space-y-1 px-3 py-4">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium whitespace-nowrap transition-colors ${
                        isActive
                          ? 'bg-white/15 text-white'
                          : 'text-emerald-100 hover:bg-white/10 hover:text-white'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>

            <div className="border-t border-white/15 p-4">
              <p className="truncate px-2 text-sm font-semibold">{user?.full_name}</p>
              <p className="mb-3 truncate px-2 font-mono text-xs text-emerald-200 tabular-nums">
                {user?.student_id}
              </p>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#EF4444] px-4 py-2.5 text-sm font-medium text-white hover:bg-red-600"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Logout</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 lg:hidden dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden text-slate-500 sm:inline whitespace-nowrap dark:text-slate-400">
                {breadcrumbSection}
              </span>
              <span className="hidden text-slate-300 sm:inline dark:text-slate-600" aria-hidden="true">
                /
              </span>
              <span className="truncate font-semibold text-slate-900 dark:text-slate-100">
                {pageTitle}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              {theme === 'light' ? (
                <Moon className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Sun className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-[#EF4444] whitespace-nowrap shrink-0 transition-colors hover:border-red-200 hover:bg-red-50 dark:border-slate-700 dark:text-red-400 dark:hover:border-red-900/60 dark:hover:bg-red-950/40"
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Logout</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>

        <GlobalFooter />
      </div>
    </div>
  );
}
