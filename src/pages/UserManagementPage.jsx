import { useState, useEffect } from 'react';
import { useAuth, getToken } from '../context/AuthContext';

export default function UserManagementPage() {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [adding, setAdding] = useState(false);

  const fetchUsers = async () => {
    const token = getToken();
    const res = await fetch('/api/users', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setUsers(await res.json());
    }
    setLoading(false);
  };

  useEffect(() => { fetchUsers(); }, []);

  const handleAddUser = async (e) => {
    e.preventDefault();
    setError('');
    if (!newUsername.trim() || !newPassword.trim()) return;
    setAdding(true);
    try {
      const token = getToken();
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ username: newUsername, password: newPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setUsers((prev) => [...prev, data]);
      setNewUsername('');
      setNewPassword('');
    } catch (err) {
      setError(err.message);
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (id) => {
    const token = getToken();
    const res = await fetch(`/api/users/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (res.ok) {
      setUsers((prev) => prev.filter((u) => u.id !== id));
    } else {
      setError(data.error);
    }
  };

  if (loading) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <p className="text-sm text-muted dark:text-[#90909A]">Cargando...</p>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto px-4 py-8">
      <h2 className="font-serif text-2xl font-semibold text-ink dark:text-[#ECECEC] mb-2">
        Gestión de usuarios
      </h2>
      <p className="text-sm text-muted dark:text-[#90909A] mb-8">
        Agrega o elimina usuarios. Solo el administrador puede acceder a esta sección.
      </p>

      <form onSubmit={handleAddUser} className="flex gap-3 mb-8">
        <input
          type="text"
          value={newUsername}
          onChange={(e) => setNewUsername(e.target.value)}
          placeholder="Nombre de usuario"
          required
          className="flex-1 h-10 px-3 bg-white dark:bg-[#141414] border border-whisper dark:border-[#252525] rounded-xl text-sm text-ink dark:text-[#ECECEC] placeholder:text-muted/40 focus:outline-none focus:border-accent dark:focus:border-[#4B8AF4] transition-colors"
        />
        <input
          type="password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          placeholder="Contraseña"
          required
          className="w-40 h-10 px-3 bg-white dark:bg-[#141414] border border-whisper dark:border-[#252525] rounded-xl text-sm text-ink dark:text-[#ECECEC] placeholder:text-muted/40 focus:outline-none focus:border-accent dark:focus:border-[#4B8AF4] transition-colors"
        />
        <button
          type="submit"
          disabled={adding}
          className="px-4 h-10 bg-ink dark:bg-[#ECECEC] text-white dark:text-[#0D0D0D] text-sm font-semibold rounded-xl disabled:opacity-50 hover:opacity-90 transition-opacity active:scale-[0.98]"
        >
          {adding ? '...' : 'Agregar'}
        </button>
      </form>

      {error && (
        <p className="text-xs text-rose dark:text-[#F87171] bg-rose/5 dark:bg-[#3B1111] rounded-lg px-3 py-2 mb-4">
          {error}
        </p>
      )}

      <div className="bg-white dark:bg-[#141414] border border-whisper dark:border-[#252525] rounded-xl overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-whisper dark:border-[#252525]">
              <th className="text-left px-5 py-3 text-xs font-medium text-muted dark:text-[#90909A]">Usuario</th>
              <th className="text-left px-5 py-3 text-xs font-medium text-muted dark:text-[#90909A]">Rol</th>
              <th className="text-left px-5 py-3 text-xs font-medium text-muted dark:text-[#90909A]">Creado</th>
              <th className="text-right px-5 py-3 text-xs font-medium text-muted dark:text-[#90909A] w-16" />
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-whisper/50 dark:border-[#252525]/50">
                <td className="px-5 py-3">
                  <span className="text-sm font-medium text-ink dark:text-[#ECECEC]">
                    {u.username}
                    {u.id === user.id && (
                      <span className="ml-1.5 text-[10px] text-muted dark:text-[#90909A]">(tú)</span>
                    )}
                  </span>
                </td>
                <td className="px-5 py-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                    u.role === 'admin'
                      ? 'bg-accent-subtle dark:bg-[#1E3A5F] text-accent dark:text-[#60A5FA]'
                      : 'bg-whisper/40 dark:bg-[#1A1A1A] text-muted dark:text-[#90909A]'
                  }`}>
                    {u.role === 'admin' ? 'Admin' : 'Usuario'}
                  </span>
                </td>
                <td className="px-5 py-3">
                  <span className="text-xs text-muted dark:text-[#90909A] font-mono">
                    {new Date(u.created_at).toLocaleDateString('es-MX')}
                  </span>
                </td>
                <td className="px-5 py-3 text-right">
                  {u.id !== user.id && u.role !== 'admin' && (
                    <button
                      onClick={() => handleDelete(u.id)}
                      className="p-1.5 text-muted/60 hover:text-rose dark:text-[#90909A] dark:hover:text-[#F87171] rounded-lg transition-colors"
                      title="Eliminar usuario"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
