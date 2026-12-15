'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useUIStore } from '@/stores/ui.store';
import { useMounted } from '@/hooks/use-mounted';
import { Moon, Sun } from 'lucide-react';
import clsx from 'clsx';

export default function LandingPage() {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const { theme, toggleTheme } = useUIStore();
  const mounted = useMounted();

  const isLight = mounted && theme === 'light';

  const qrFeatures = [
    { name: 'Website QR Code', icon: '🌐' },
    { name: 'Google Review QR Code', icon: '⭐' },
    { name: 'WhatsApp QR Code', icon: '💬' },
    { name: 'SMS QR Code', icon: '📩' },
    { name: 'PDF QR Code', icon: '📄' },
    { name: 'Contact (vCard) QR Code', icon: '📇' },
    { name: 'Social Media QR Code', icon: '📱' },
    { name: 'Email QR Code', icon: '✉️' },
    { name: 'Phone Call QR Code', icon: '📞' },
  ];

  return (
    <div
      data-theme={isLight ? 'light' : 'dark'}
      className={clsx(
        'min-h-screen flex flex-col justify-between antialiased transition-colors duration-200 selection:bg-purple-500/30 selection:text-purple-200',
        isLight
          ? 'bg-[#f8f9fe] text-slate-900 [color-scheme:light]'
          : 'bg-slate-950 text-slate-100 [color-scheme:dark]',
      )}
    >
      {/* ================= HEADER ================= */}
      <header
        className={clsx(
          'sticky top-0 z-50 backdrop-blur-md transition-colors duration-200',
          isLight
            ? 'bg-white/90 border-b border-slate-200'
            : 'bg-slate-950/90 border-b border-slate-900',
        )}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="h-9 w-9 bg-linear-to-br from-purple-600 via-fuchsia-500 to-indigo-500 rounded-lg flex items-center justify-center font-bold text-xl text-white shadow-md shadow-purple-500/30">
              QR
            </div>
            <span
              className={clsx(
                'font-bold text-xl tracking-tight',
                isLight ? 'text-slate-900' : 'text-white',
              )}
            >
              Smart QR
            </span>
          </div>

          <nav
            className={clsx(
              'hidden md:flex space-x-8 text-sm font-medium items-center',
              isLight ? 'text-slate-600' : 'text-slate-300',
            )}
          >
            <div className="relative">
              <button
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                onBlur={() => setTimeout(() => setIsDropdownOpen(false), 200)}
                className={clsx(
                  'transition flex items-center gap-1 py-2 focus:outline-none cursor-pointer',
                  isLight ? 'hover:text-purple-600' : 'hover:text-purple-400',
                )}
              >
                Features
                <svg
                  className={`w-4 h-4 transition-transform duration-200 ${isDropdownOpen ? 'rotate-180' : ''}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </button>

              {isDropdownOpen && (
                <div
                  className={clsx(
                    'absolute top-full left-1/2 -translate-x-1/2 mt-2 w-72 rounded-xl border p-3 grid grid-cols-2 gap-1 z-50 shadow-2xl',
                    isLight
                      ? 'bg-white border-slate-200 shadow-slate-200/50'
                      : 'bg-slate-950 border-slate-900 shadow-purple-950/50',
                  )}
                >
                  {qrFeatures.map((feature, idx) => (
                    <button
                      key={idx}
                      onClick={() => setSelectedType(feature.name)}
                      className={clsx(
                        'flex items-center gap-2 p-2 rounded-lg transition text-left cursor-pointer',
                        isLight
                          ? 'hover:bg-purple-50 text-slate-700'
                          : 'hover:bg-slate-900 text-slate-300',
                      )}
                    >
                      <span className="text-lg">{feature.icon}</span>
                      <span className="text-xs font-medium">
                        {feature.name.replace(' QR Code', '')}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <a
              href="#dynamic-features"
              className={clsx(
                'transition',
                isLight ? 'hover:text-purple-600' : 'hover:text-purple-400',
              )}
            >
              QR Formats
            </a>
          </nav>

          <div className="flex items-center gap-3">
            {/* Theme Toggle Button */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
              className={clsx(
                'relative flex h-9 w-9 items-center justify-center rounded-lg border transition-all cursor-pointer',
                isLight
                  ? 'border-slate-200 bg-slate-100 text-amber-500 hover:bg-slate-200'
                  : 'border-slate-800 bg-slate-900 text-purple-300 hover:border-purple-500/40 hover:bg-slate-800',
              )}
            >
              {isLight ? (
                <Moon className="h-4 w-4 transition-transform duration-200 rotate-0" />
              ) : (
                <Sun className="h-4 w-4 transition-transform duration-200 rotate-0" />
              )}
            </button>

            <Link
              href="/login"
              className="px-4 sm:px-5 py-2 rounded-lg bg-linear-to-r from-purple-600 to-indigo-600 hover:opacity-90 text-xs sm:text-sm font-semibold text-white shadow-md shadow-purple-600/30 transition-all duration-200 transform hover:-translate-y-0.5 whitespace-nowrap"
            >
              Log In
            </Link>
          </div>
        </div>
      </header>

      {/* ================= MAIN ================= */}
      <main className="grow">
        {/* HERO */}
        <section className="max-w-4xl mx-auto px-4 sm:px-6 pt-14 sm:pt-24 pb-12 sm:pb-16 text-center">
          <h1
            className={clsx(
              'text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight mb-5 sm:mb-6 leading-tight',
              isLight ? 'text-slate-900' : 'text-white',
            )}
          >
            QR codes that{' '}
            <span className="bg-linear-to-r from-purple-500 via-fuchsia-500 to-indigo-500 bg-clip-text text-transparent">
              just work
            </span>
          </h1>
          <p
            className={clsx(
              'text-base md:text-lg max-w-2xl mx-auto mb-10 leading-relaxed',
              isLight ? 'text-slate-600' : 'text-slate-400',
            )}
          >
            Create and manage dynamic QR codes in seconds, with real-time scan
            tracking built in.
          </p>
          <div className="flex flex-col sm:flex-row justify-center items-center gap-4">
            <Link
              href="/login"
              className="w-full sm:w-auto px-8 py-4 rounded-xl bg-linear-to-r from-purple-600 to-indigo-600 text-white font-bold hover:opacity-90 transition-all duration-200 text-center text-sm uppercase tracking-wider shadow-lg shadow-purple-500/25"
            >
              Create Account Free
            </Link>
            <a
              href="#dynamic-features"
              className={clsx(
                'w-full sm:w-auto px-8 py-4 rounded-xl font-semibold border transition text-center text-sm uppercase tracking-wider',
                isLight
                  ? 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200 shadow-xs'
                  : 'bg-slate-950 hover:bg-slate-900 text-slate-200 border-slate-900',
              )}
            >
              Explore Formats
            </a>
          </div>
        </section>

        {/* FEATURES */}
        <section
          id="dynamic-features"
          className={clsx(
            'max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 border-t transition-colors',
            isLight ? 'border-slate-200' : 'border-slate-900',
          )}
        >
          <h2
            className={clsx(
              'text-2xl md:text-3xl font-bold mb-8 sm:mb-10 text-center',
              isLight ? 'text-slate-900' : 'text-white',
            )}
          >
            Choose a QR type
          </h2>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-6">
            {qrFeatures.map((feat, idx) => {
              const isSelected = selectedType === feat.name;
              return (
                <Link
                  key={idx}
                  href="/login"
                  onMouseEnter={() => setSelectedType(feat.name)}
                  onFocus={() => setSelectedType(feat.name)}
                  className={clsx(
                    'group relative p-5 sm:p-8 rounded-2xl border cursor-pointer transition-all duration-300 flex flex-col items-center justify-center text-center gap-2.5 sm:gap-3 transform hover:-translate-y-1 hover:scale-[1.03]',
                    isSelected
                      ? 'bg-linear-to-br from-purple-600 to-indigo-600 border-transparent text-white shadow-xl shadow-purple-500/25'
                      : isLight
                        ? 'bg-white border-slate-200 text-slate-700 shadow-xs hover:border-purple-300 hover:shadow-md'
                        : 'bg-slate-950 border-slate-900 text-slate-300 hover:border-purple-500/40 hover:bg-slate-900/40',
                  )}
                >
                  <span className="text-4xl transition-transform duration-300 group-hover:scale-110">
                    {feat.icon}
                  </span>
                  <span className="text-sm font-semibold leading-tight">
                    {feat.name}
                  </span>
                  <span
                    className={clsx(
                      'text-xs font-medium flex items-center gap-1 transition-opacity duration-300',
                      isSelected
                        ? 'opacity-100 text-white'
                        : isLight
                          ? 'opacity-0 group-hover:opacity-100 text-purple-600'
                          : 'opacity-0 group-hover:opacity-100 text-purple-400',
                    )}
                  >
                    Get started
                    <span className="transform group-hover:translate-x-0.5 transition-transform">
                      →
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      </main>

      {/* ================= FOOTER ================= */}
      <footer
        className={clsx(
          'border-t py-8 transition-colors',
          isLight
            ? 'border-slate-200 bg-white text-slate-600'
            : 'border-slate-900 bg-slate-950 text-white',
        )}
      >
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between text-xs gap-4">
          <div>&copy; {new Date().getFullYear()} Smart QR. All rights reserved.</div>
          <div className="flex space-x-6">
            <a
              href="#"
              className={clsx(
                'transition',
                isLight ? 'hover:text-purple-600' : 'hover:text-purple-400',
              )}
            >
              Privacy Policy
            </a>
            <a
              href="#"
              className={clsx(
                'transition',
                isLight ? 'hover:text-purple-600' : 'hover:text-purple-400',
              )}
            >
              Terms of Service
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
