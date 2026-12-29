import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Moon, ShieldCheck, Sun, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { GlobalFooter } from '../components/GlobalFooter';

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
        {/* Left Visual Campus Panel */}
        <section className="relative hidden overflow-hidden bg-[#1E3A8A] lg:col-span-7 lg:flex lg:flex-col lg:justify-between">
          {!heroError && (
            <img
              src={CAMPUS_HERO_SRC}
              alt="Greenhope University main academic courtyard at morning light"
              referrerPolicy="no-referrer"
              onError={() => setHeroError(true)}
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#0f1f4d]/95 via-[#1E3A8A]/70 to-[#0f1f4d]/50"
            aria-hidden="true"
          />

          <div className="relative z-10 flex items-center gap-2.5 p-10 text-white">
            <ShieldCheck className="h-6 w-6 text-[#10B981]" aria-hidden="true" />
            <span className="font-display text-lg font-bold tracking-tight whitespace-nowrap">
              Codeeye System
            </span>
          </div>

          <div className="relative z-10 max-w-xl p-10 text-white">
            <p className="mb-3 text-sm font-medium text-emerald-300">
              Greenhope University · 2026 General Election
            </p>
            <h1 className="font-display text-4xl font-bold leading-tight tracking-tight text-white xl:text-[2.75rem]">
              Transparent campus elections built on voter privacy.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-blue-100">
              Every verified student casts one confidential ballot. Vote selections are stored separately from student identities to guarantee one person, one vote and complete ballot secrecy.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/20 pt-6 text-xs text-blue-100">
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
            <div className="flex items-center gap-2 lg:invisible">
              <ShieldCheck className="h-5 w-5 text-[#1E3A8A] dark:text-blue-400" aria-hidden="true" />
              <span className="font-display text-base font-bold text-slate-900 dark:text-white whitespace-nowrap">
                Codeeye System
              </span>
            </div>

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

          <div className="mx-auto my-auto w-full max-w-sm py-10">
            <div className="mb-8">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Greenhope University
              </p>
              <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Sign in to vote
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Enter your registered full name and password to access your portal.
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
                    className="h-11 w-full rounded-lg border border-slate-300 bg-white pr-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-blue-500"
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
                    className="h-11 w-full rounded-lg border border-slate-300 bg-white pr-11 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-blue-500"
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
                className="flex h-11 w-full cursor-pointer items-center justify-center rounded-lg bg-[#1E3A8A] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#162b69] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] dark:bg-blue-700 dark:hover:bg-blue-600"
              >
                {submitting ? 'Signing in...' : 'Sign In'}
              </button>
            </form>

            <p className="mt-6 text-center text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Only authorized Greenhope University accounts may access this system. Contact the Electoral Commission if you need assistance.
            </p>
          </div>

          <div className="h-4" aria-hidden="true" />
        </section>
      </div>

      <GlobalFooter />
    </div>
  );
}
