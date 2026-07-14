import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(username, password);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F9F9F9] dark:bg-[#0D0D0D] px-4">
      <div className="w-full max-w-sm">
        <div className="mb-10 text-center">
          <h1 className="font-serif text-[32px] font-semibold tracking-tight text-ink dark:text-[#ECECEC]">
            Fase
          </h1>
          <p className="text-sm text-muted dark:text-[#90909A] mt-2">
            Inicia sesión para continuar
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-[#141414] border border-whisper dark:border-[#252525] rounded-2xl p-6 space-y-4"
        >
          <div>
            <label className="block text-xs font-medium text-muted dark:text-[#90909A] mb-1.5">
              Usuario
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="usuario"
              autoFocus
              required
              className="w-full h-10 px-3 bg-[#F9F9F9] dark:bg-[#0D0D0D] border border-whisper dark:border-[#252525] rounded-xl text-sm text-ink dark:text-[#ECECEC] placeholder:text-muted/40 focus:outline-none focus:border-accent dark:focus:border-[#4B8AF4] transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-muted dark:text-[#90909A] mb-1.5">
              Contraseña
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              className="w-full h-10 px-3 bg-[#F9F9F9] dark:bg-[#0D0D0D] border border-whisper dark:border-[#252525] rounded-xl text-sm text-ink dark:text-[#ECECEC] placeholder:text-muted/40 focus:outline-none focus:border-accent dark:focus:border-[#4B8AF4] transition-colors"
            />
          </div>

          {error && (
            <p className="text-xs text-rose dark:text-[#F87171] bg-rose/5 dark:bg-[#3B1111] rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full h-10 bg-ink dark:bg-[#ECECEC] text-white dark:text-[#0D0D0D] text-sm font-semibold rounded-xl disabled:opacity-50 hover:opacity-90 transition-opacity active:scale-[0.98]"
          >
            {busy ? 'Cargando...' : 'Iniciar sesión'}
          </button>
        </form>
      </div>
    </div>
  );
}
