import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import useGantts from '../hooks/useGantts';

/* ─────────────────────────────────────────────
   Helpers
   ───────────────────────────────────────────── */

function getProjectProgress(tasks) {
  if (!tasks || tasks.length === 0) return 0;
  const regular = tasks.filter((t) => !t.milestone);
  if (regular.length === 0) return 0;
  return Math.round(regular.reduce((s, t) => s + (t.progress || 0), 0) / regular.length);
}

function getProjectDateRange(tasks) {
  if (!tasks || tasks.length === 0) return null;
  const dates = tasks.filter((t) => t.start && t.end);
  if (dates.length === 0) return null;
  const starts = dates.map((t) => t.start).sort();
  const ends = dates.map((t) => t.end).sort();
  return { start: starts[0], end: ends[ends.length - 1] };
}

function formatRelative(dateStr) {
  const d = new Date(dateStr);
  const now = new Date();
  const diff = now - d;
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (mins < 1) return 'ahora';
  if (mins < 60) return `hace ${mins} min`;
  if (hours < 24) return `hace ${hours}h`;
  if (days < 7) return `hace ${days}d`;
  return d.toLocaleDateString('es-MX', { month: 'short', day: 'numeric' });
}

/* ─────────────────────────────────────────────
   Sub-components
   ───────────────────────────────────────────── */

function ProgressBar({ progress }) {
  const color =
    progress === 100 ? 'bg-sage' :
    progress >= 50 ? 'bg-accent' :
    'bg-amber';

  return (
    <div className="w-20 h-1.5 bg-whisper/40 dark:bg-[#252525] rounded-full overflow-hidden">
      <div
        className={`h-full rounded-full transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] ${color}`}
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}

function StatPill({ value, label }) {
  return (
    <div className="flex items-baseline gap-1.5">
      <span className="font-mono text-sm font-medium text-ink dark:text-[#ECECEC] tabular-nums">{value}</span>
      <span className="text-xs text-muted dark:text-[#90909A]">{label}</span>
    </div>
  );
}

/* ─────────────────────────────────────────────
   Main Page
   ───────────────────────────────────────────── */

export default function HomePage() {
  const { gantts, create, rename, remove } = useGantts();
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [viewMode, setViewMode] = useState('list');
  const [sortField, setSortField] = useState('updatedAt');
  const [sortDir, setSortDir] = useState('desc');
  const [confirmDelete, setConfirmDelete] = useState(null);

  const sortedGantts = useMemo(() => {
    const sorted = [...gantts].sort((a, b) => {
      let va, vb;
      switch (sortField) {
        case 'name':
          va = a.name.toLowerCase();
          vb = b.name.toLowerCase();
          break;
        case 'tasks':
          va = (a.tasks || []).length;
          vb = (b.tasks || []).length;
          break;
        case 'progress':
          va = getProjectProgress(a.tasks);
          vb = getProjectProgress(b.tasks);
          break;
        case 'updatedAt':
        default:
          va = new Date(a.updatedAt).getTime();
          vb = new Date(b.updatedAt).getTime();
          break;
      }
      return sortDir === 'asc' ? (va > vb ? 1 : -1) : (va < vb ? 1 : -1);
    });
    return sorted;
  }, [gantts, sortField, sortDir]);

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'name' ? 'asc' : 'desc');
    }
  };

  const handleCreate = (e) => {
    e.preventDefault();
    const name = newName.trim();
    if (!name) return;
    create(name);
    setNewName('');
  };

  const handleRename = (id, name) => {
    rename(id, name);
    setEditingId(null);
    setEditName('');
  };

  const totalTasks = gantts.reduce((s, g) => s + (g.tasks || []).length, 0);
  const avgProgress = gantts.length > 0
    ? Math.round(gantts.reduce((s, g) => s + getProjectProgress(g.tasks), 0) / gantts.length)
    : 0;
  const totalMilestones = gantts.reduce((s, g) => s + (g.tasks || []).filter((t) => t.milestone).length, 0);

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      {/* ── Page Header ── */}
      <div className="mb-10">
        <h2 className="font-serif text-[28px] font-semibold text-ink dark:text-[#ECECEC] tracking-tight leading-tight">
          Proyectos
        </h2>
        <p className="text-sm text-muted dark:text-[#90909A] mt-2">
          Gestiona tus cronogramas y planifica tus proyectos
        </p>
      </div>

      {/* ── Stats Row (compact editorial) ── */}
      {gantts.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-8 gap-y-2 mb-10 pb-8 border-b border-whisper dark:border-[#252525]">
          <StatPill value={gantts.length} label={gantts.length === 1 ? 'proyecto' : 'proyectos'} />
          <StatPill value={totalTasks} label={totalTasks === 1 ? 'tarea' : 'tareas'} />
          <StatPill value={`${avgProgress}%`} label="progreso promedio" />
          <StatPill value={totalMilestones} label={totalMilestones === 1 ? 'hito' : 'hitos'} />
        </div>
      )}

      {/* ── Create input ── */}
      <form onSubmit={handleCreate} className="flex gap-3 mb-8">
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Nombre del nuevo proyecto&hellip;"
          className="flex-1 h-11 px-4 bg-white dark:bg-[#141414] border border-whisper dark:border-[#252525] rounded-xl text-sm text-ink dark:text-[#ECECEC] placeholder:text-muted/50 dark:placeholder:text-[#4A4A4A] focus:outline-none focus:border-accent dark:focus:border-[#4B8AF4] focus:ring-1 focus:ring-accent/20 dark:focus:ring-[#4B8AF4]/20 transition-all duration-200"
        />
        <button
          type="submit"
          className="px-5 h-11 bg-ink dark:bg-[#ECECEC] text-white dark:text-[#0D0D0D] text-sm font-semibold rounded-xl hover:opacity-90 transition-opacity duration-200 active:scale-[0.98]"
        >
          Crear proyecto
        </button>
      </form>

      {/* ── View toggle ── */}
      {gantts.length > 0 && (
        <div className="flex items-center gap-1 mb-6">
          <button
            onClick={() => setViewMode('list')}
            className={`px-3 py-1.5 text-xs rounded-lg transition-colors duration-200 ${
              viewMode === 'list'
                ? 'bg-accent-subtle dark:bg-[#1E3A5F] text-accent dark:text-[#60A5FA] font-medium'
                : 'text-muted dark:text-[#90909A] hover:text-ink dark:hover:text-[#ECECEC]'
            }`}
          >
            Lista
          </button>
          <button
            onClick={() => setViewMode('table')}
            className={`px-3 py-1.5 text-xs rounded-lg transition-colors duration-200 ${
              viewMode === 'table'
                ? 'bg-accent-subtle dark:bg-[#1E3A5F] text-accent dark:text-[#60A5FA] font-medium'
                : 'text-muted dark:text-[#90909A] hover:text-ink dark:hover:text-[#ECECEC]'
            }`}
          >
            Tabla
          </button>
        </div>
      )}

      {/* ── Empty State ── */}
      {gantts.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-muted dark:text-[#90909A] text-sm leading-relaxed">
            Crea tu primer proyecto para empezar a planificar.
            <br />
            Puedes tener multiples cronogramas y gestionarlos desde aqui.
          </p>
        </div>
      ) : viewMode === 'list' ? (
        /* ═══════════════════════════════════════════
           LIST VIEW (editorial)
           ═══════════════════════════════════════════ */
        <div className="space-y-px">
          {sortedGantts.map((gantt, idx) => {
            const progress = getProjectProgress(gantt.tasks || []);
            const range = getProjectDateRange(gantt.tasks || []);
            const tasks = gantt.tasks || [];
            const taskCount = tasks.length;
            const regularCount = tasks.filter((t) => !t.milestone).length;
            const completedTasks = tasks.filter((t) => !t.milestone && t.progress === 100).length;

            return (
              <div
                key={gantt.id}
                className="group relative"
                style={{ animation: `row-enter 0.4s cubic-bezier(0.32,0.72,0,1) both`, animationDelay: `${idx * 60}ms` }}
              >
                <Link
                  to={`/gantt/${gantt.id}`}
                  className="block px-5 py-4 -mx-5 rounded-xl hover:bg-whisper/30 dark:hover:bg-[#1A1A1A] transition-colors duration-200 group/link"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3">
                        {editingId === gantt.id ? (
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleRename(gantt.id, editName.trim());
                              if (e.key === 'Escape') setEditingId(null);
                            }}
                            onBlur={() => handleRename(gantt.id, editName.trim())}
                            onClick={(e) => e.preventDefault()}
                            className="px-2 py-1 bg-white dark:bg-[#141414] border border-whisper dark:border-[#252525] rounded-lg text-sm font-semibold focus:outline-none focus:border-accent text-ink dark:text-[#ECECEC]"
                            autoFocus
                          />
                        ) : (
                          <h3 className="font-serif text-lg font-semibold text-ink dark:text-[#ECECEC] truncate group-hover/link:text-accent dark:group-hover/link:text-[#60A5FA] transition-colors duration-200">
                            {gantt.name}
                          </h3>
                        )}
                      </div>

                      <div className="flex items-center gap-4 mt-1.5 text-xs text-muted dark:text-[#90909A]">
                        <span className="font-mono tabular-nums">{taskCount} {taskCount === 1 ? 'tarea' : 'tareas'}</span>
                        {regularCount > 0 && (
                          <span>
                            <span className="font-mono tabular-nums text-ink dark:text-[#ECECEC]">{completedTasks}</span>/{regularCount} completadas
                          </span>
                        )}
                        {range && (
                          <span className="font-mono tabular-nums">
                            {range.start} &ndash; {range.end}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-6 flex-shrink-0">
                      <div className="flex flex-col items-end gap-1">
                        <span className="font-mono text-sm font-medium text-ink dark:text-[#ECECEC] tabular-nums">
                          {progress}%
                        </span>
                        <ProgressBar progress={progress} />
                      </div>

                      <span className="text-[11px] text-muted/60 dark:text-[#6A6A6A] hidden sm:block">
                        {formatRelative(gantt.updatedAt)}
                      </span>
                    </div>
                  </div>
                </Link>

                {/* Action buttons */}
                <div className="absolute right-0 top-1/2 -translate-y-1/2 flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pr-1">
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setEditingId(gantt.id);
                      setEditName(gantt.name);
                    }}
                    className="p-1.5 text-muted/60 hover:text-ink dark:text-[#90909A] dark:hover:text-[#ECECEC] hover:bg-whisper/50 dark:hover:bg-[#252525] rounded-lg transition-colors duration-150"
                    title="Renombrar"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                  </button>
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setConfirmDelete(gantt.id);
                    }}
                    className="p-1.5 text-muted/60 hover:text-rose dark:text-[#90909A] dark:hover:text-[#F87171] hover:bg-rose/5 dark:hover:bg-[#3B1111] rounded-lg transition-colors duration-150"
                    title="Eliminar"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* ═══════════════════════════════════════════
           TABLE VIEW
           ═══════════════════════════════════════════ */
        <div className="bg-white dark:bg-[#141414] border border-whisper dark:border-[#252525] rounded-xl overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-whisper dark:border-[#252525]">
                <th
                  onClick={() => handleSort('name')}
                  className="text-left px-5 py-3 text-xs font-medium text-muted dark:text-[#90909A] cursor-pointer hover:text-ink dark:hover:text-[#ECECEC] select-none transition-colors duration-150"
                >
                  Proyecto
                </th>
                <th
                  onClick={() => handleSort('tasks')}
                  className="text-center px-4 py-3 text-xs font-medium text-muted dark:text-[#90909A] cursor-pointer hover:text-ink dark:hover:text-[#ECECEC] select-none transition-colors duration-150 w-28"
                >
                  Tareas
                </th>
                <th
                  onClick={() => handleSort('progress')}
                  className="text-left px-4 py-3 text-xs font-medium text-muted dark:text-[#90909A] cursor-pointer hover:text-ink dark:hover:text-[#ECECEC] select-none transition-colors duration-150 w-44"
                >
                  Progreso
                </th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted dark:text-[#90909A] w-56">
                  Rango
                </th>
                <th className="text-right px-5 py-3 text-xs font-medium text-muted dark:text-[#90909A] w-16" />
              </tr>
            </thead>
            <tbody>
              {sortedGantts.map((gantt) => {
                const progress = getProjectProgress(gantt.tasks || []);
                const range = getProjectDateRange(gantt.tasks || []);
                const taskCount = (gantt.tasks || []).length;

                return (
                  <tr
                    key={gantt.id}
                    className="border-b border-whisper/50 dark:border-[#252525]/50 hover:bg-whisper/20 dark:hover:bg-[#1A1A1A] transition-colors duration-150 group/row"
                  >
                    <td className="px-5 py-3">
                      {editingId === gantt.id ? (
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleRename(gantt.id, editName.trim());
                            if (e.key === 'Escape') setEditingId(null);
                          }}
                          onBlur={() => handleRename(gantt.id, editName.trim())}
                          className="px-2 py-1 bg-white dark:bg-[#141414] border border-whisper dark:border-[#252525] rounded-lg text-sm font-semibold focus:outline-none focus:border-accent text-ink dark:text-[#ECECEC]"
                          autoFocus
                        />
                      ) : (
                        <Link
                          to={`/gantt/${gantt.id}`}
                          className="text-sm font-semibold text-ink dark:text-[#ECECEC] hover:text-accent dark:hover:text-[#60A5FA] transition-colors duration-200"
                        >
                          {gantt.name}
                        </Link>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="font-mono text-sm font-medium text-ink dark:text-[#ECECEC] tabular-nums">{taskCount}</span>
                      <span className="text-xs text-muted dark:text-[#90909A] ml-1">{taskCount === 1 ? 'tarea' : 'tareas'}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <ProgressBar progress={progress} />
                        <span className="font-mono text-sm font-medium text-ink dark:text-[#ECECEC] tabular-nums">{progress}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {range ? (
                        <span className="font-mono text-xs text-muted dark:text-[#90909A]">
                          {range.start} &ndash; {range.end}
                        </span>
                      ) : (
                        <span className="text-xs text-muted/30 dark:text-[#3A3A3A]">&mdash;</span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex items-center justify-end gap-0.5 opacity-0 group-hover/row:opacity-100 transition-opacity duration-200">
                        <button
                          onClick={() => { setEditingId(gantt.id); setEditName(gantt.name); }}
                          className="p-1.5 text-muted/60 hover:text-ink dark:text-[#90909A] dark:hover:text-[#ECECEC] rounded-lg transition-colors duration-150"
                          title="Renombrar"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                        <button
                          onClick={() => setConfirmDelete(gantt.id)}
                          className="p-1.5 text-muted/60 hover:text-rose dark:text-[#90909A] dark:hover:text-[#F87171] rounded-lg transition-colors duration-150"
                          title="Eliminar"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Confirm Delete Modal ── */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/30 dark:bg-black/50 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-[#1A1A1A] rounded-2xl border border-whisper dark:border-[#252525] p-6 max-w-sm w-full mx-4 animate-scale-in shadow-[0_25px_50px_-12px_rgba(0,0,0,0.15)]">
            <h3 className="font-serif text-lg font-semibold text-ink dark:text-[#ECECEC] mb-1.5">Eliminar proyecto</h3>
            <p className="text-sm text-muted dark:text-[#90909A] mb-6 leading-relaxed">
              Esta accion no se puede deshacer. Se eliminara el proyecto y todas sus tareas permanentemente.
            </p>
            <div className="flex gap-2.5 justify-end">
              <button
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2.5 text-sm font-medium text-muted dark:text-[#90909A] hover:bg-whisper/30 dark:hover:bg-[#252525] rounded-xl transition-colors duration-150"
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  remove(confirmDelete);
                  setConfirmDelete(null);
                }}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-rose hover:opacity-90 rounded-xl transition-opacity duration-150"
              >
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
