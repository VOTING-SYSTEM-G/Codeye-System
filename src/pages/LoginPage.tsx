import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Moon, Sun, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { GlobalFooter } from '../components/GlobalFooter';
import { GHU_LOGO_SRC } from '../components/PortalLayout';

const CAMPUS_HERO_SRC = '/src/assets/images/greenhope_campus_hero_1798543037100.jpg';

export function LoginPage() {
  const { user, login } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [heroError, setHeroError] = useState(false);

  if (user) {
    return (
      <Navigate
        to={user.role === 'admin' ? '/admin/dashboard' : '/student/dashboard'}
        replace
      />
    );
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setSubmitting(true);

    try {
      const profile = await login(fullName, password);
      if (profile.role === 'admin') {
        navigate('/admin/dashboard', { replace: true });
      } else {
        navigate('/student/dashboard', { replace: true });
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to sign in. Please check your credentials.';
      setErrorMessage(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 dark:bg-slate-950">
      <div className="grid flex-1 lg:grid-cols-12">
        {/* Left Visual Campus Panel — GHU Forest Green & Royal Blue overlay */}
        <section className="relative hidden overflow-hidden bg-[#0C4F24] lg:col-span-7 lg:flex lg:flex-col lg:justify-between">
          {!heroError && (
            <img
              src={CAMPUS_HERO_SRC}
              alt="Green Hope University main academic courtyard at morning light"
              referrerPolicy="no-referrer"
              onError={() => setHeroError(true)}
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#073317]/95 via-[#0C4F24]/75 to-[#1E40AF]/45"
            aria-hidden="true"
          />

          <div className="relative z-10 flex items-center gap-3 p-10 text-white">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white p-0.5 ring-2 ring-[#C9A145]/80">
              <img
                src={GHU_LOGO_SRC}
                alt="Green Hope University crest"
                className="h-full w-full object-contain"
              />
            </div>
            <span className="font-display text-lg font-extrabold tracking-wide text-white whitespace-nowrap">
              GREEN HOPE UNIVERSITY
            </span>
          </div>

          <div className="relative z-10 max-w-2xl p-10 text-white">
            <p className="mb-3 text-sm font-medium text-emerald-200">
              2026 Student Union General Election
            </p>
            <h1 className="font-display text-4xl font-extrabold leading-tight tracking-tight text-white xl:text-5xl">
              GREEN HOPE UNIVERSITY
            </h1>
            <p className="mt-3 font-display text-xl font-semibold text-emerald-100">
              Transparent campus elections built on voter privacy.
            </p>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-emerald-50/90">
              Every verified student casts one confidential ballot. Vote selections are stored separately from student identities to guarantee one person, one vote and complete ballot secrecy.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/25 pt-6 text-xs text-emerald-100">
              <span>Role-protected access</span>
              <span aria-hidden="true">·</span>
              <span>Anonymous ballot storage</span>
              <span aria-hidden="true">·</span>
              <span>Audited administration</span>
            </div>
          </div>
        </section>

        {/* Right Sign-In Column */}
        <section className="relative flex flex-col justify-between bg-white px-6 py-8 sm:px-12 lg:col-span-5 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Official Voting Portal
            </span>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              {theme === 'light' ? (
                <Moon className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Sun className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>

          <div className="mx-auto my-auto w-full max-w-sm py-8">
            {/* Prominent High-Res Logo + Big Clear Brand Title */}
            <div className="mb-8 flex flex-col items-center text-center">
              <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border border-[#C9A145]/60 bg-white p-1.5 shadow-sm">
                <img
                  src={GHU_LOGO_SRC}
                  alt="Green Hope University official crest logo"
                  className="h-full w-full object-contain"
                />
              </div>
              <h2 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-[#0B6B2E] sm:text-3xl dark:text-emerald-400">
                GREEN HOPE UNIVERSITY
              </h2>
              <p className="mt-1.5 text-sm font-medium text-[#1D4ED8] dark:text-blue-400">
                Online Voting &amp; Management Portal
              </p>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Enter your registered full name and password to sign in.
              </p>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300"
              >
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              <div>
                <label
                  htmlFor="login-fullname"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Registered full name
                </label>
                <div className="relative">
                  <User
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="login-fullname"
                    type="text"
                    autoComplete="username"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your exact full name"
                    className="h-11 w-full rounded-lg border border-slate-300 bg-white pr-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#0B6B2E] focus:outline-none focus:ring-2 focus:ring-[#0B6B2E]/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="h-11 w-full rounded-lg border border-slate-300 bg-white pr-11 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#0B6B2E] focus:outline-none focus:ring-2 focus:ring-[#0B6B2E]/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex h-11 w-full cursor-pointer items-center justify-center rounded-lg bg-[#0B6B2E] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#085022] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B6B2E] dark:bg-emerald-700 dark:hover:bg-emerald-600"
              >
                {submitting ? 'Signing in...' : 'Sign In'}
              </button>
            </form>

            <p className="mt-6 text-center text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Only authorized Green Hope University accounts may access this system. Contact the Electoral Commission if you need assistance.
            </p>
          </div>

          <div className="h-4" aria-hidden="true" />
        </section>
      </div>

      <GlobalFooter />
    </div>
  );
}
