import { useState, useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const location = useLocation();
  const isHome = location.pathname === '/';
  const { user, logout } = useAuth();

  const [dark, setDark] = useState(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('theme');
      if (stored === 'dark') return true;
      if (stored === 'light') return false;
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('theme', dark ? 'dark' : 'light');
  }, [dark]);

  return (
    <div className="min-h-[100dvh] flex flex-col bg-paper dark:bg-[#0D0D0D] transition-colors duration-300">
      <header className="sticky top-0 z-50 bg-white dark:bg-[#141414] border-b border-whisper dark:border-[#252525] transition-colors duration-300">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-4">
            {!isHome && (
              <Link
                to="/"
                className="flex items-center gap-1.5 text-sm font-medium text-muted dark:text-[#90909A] hover:text-ink dark:hover:text-[#ECECEC] transition-colors duration-200 group"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                </svg>
                Proyectos
              </Link>
            )}
            <div className="flex items-center gap-2.5">
              <span className="font-serif text-lg font-semibold text-ink dark:text-[#ECECEC] tracking-tight">
                Fase <span className="text-muted/40 dark:text-[#4A4A4A] font-sans text-xs font-normal ml-1">by IA-SOLUTIONS</span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {user && (
              <>
                {user.role === 'admin' && (
                  <Link
                    to="/users"
                    className={`text-xs font-medium transition-colors duration-200 px-2 py-1 rounded-lg ${
                      location.pathname === '/users'
                        ? 'bg-accent-subtle dark:bg-[#1E3A5F] text-accent dark:text-[#60A5FA]'
                        : 'text-muted dark:text-[#90909A] hover:text-ink dark:hover:text-[#ECECEC]'
                    }`}
                  >
                    Usuarios
                  </Link>
                )}
                <button
                  onClick={logout}
                  className="text-xs font-medium text-muted dark:text-[#90909A] hover:text-rose dark:hover:text-[#F87171] transition-colors duration-200"
                >
                  Salir
                </button>
              </>
            )}

            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-muted dark:text-[#90909A]">
              <kbd className="px-1.5 py-0.5 bg-whisper/40 dark:bg-[#252525] rounded text-[10px] font-mono font-medium text-muted/80 dark:text-[#90909A]">Ctrl</kbd>
              <span className="text-muted/40 dark:text-[#3A3A3A]">+</span>
              <kbd className="px-1.5 py-0.5 bg-whisper/40 dark:bg-[#252525] rounded text-[10px] font-mono font-medium text-muted/80 dark:text-[#90909A]">N</kbd>
              <span className="ml-0.5">nuevo</span>
            </span>

            <button
              onClick={() => setDark((d) => !d)}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-muted hover:text-ink dark:text-[#90909A] dark:hover:text-[#ECECEC] hover:bg-whisper/50 dark:hover:bg-[#252525] transition-colors duration-200"
              title={dark ? 'Modo claro' : 'Modo oscuro'}
            >
              {dark ? (
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              ) : (
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  );
}
