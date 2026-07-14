import { useState } from 'react';

const DEP_TYPES = ['FS', 'FF', 'SS', 'SF'];
const PRIORITIES = ['low', 'medium', 'high', 'critical'];

const INPUT_CLASSES =
  'w-full px-2.5 py-1.5 bg-white dark:bg-[#0D0D0D] border border-whisper dark:border-[#252525] rounded-lg text-xs text-ink dark:text-[#ECECEC] placeholder:text-muted/40 dark:placeholder:text-[#4A4A4A] focus:outline-none focus:border-accent dark:focus:border-[#4B8AF4] transition-colors duration-200';

const LABEL_CLASSES = 'block text-[10px] font-medium text-muted dark:text-[#90909A] mb-1.5';

export default function TaskInfoPanel({ task, tasks, onUpdate, onClose }) {
  const duration = task.milestone ? 0 :
    Math.max(1, Math.ceil((new Date(task.end + 'T00:00:00') - new Date(task.start + 'T00:00:00')) / 86400000));

  const [form, setForm] = useState({
    name: task.name || '',
    start: task.start || '',
    end: task.end || '',
    duration: String(duration),
    progress: task.progress || 0,
    milestone: task.milestone || false,
    priority: task.priority || 'medium',
    resources: Array.isArray(task.resources) ? task.resources.join(', ') : (task.resources || ''),
    notes: task.notes || '',
    color: task.color || '',
  });

  const [deps, setDeps] = useState(
    Array.isArray(task.dependencies)
      ? task.dependencies.map((d) => ({ ...d }))
      : []
  );

  if (!task) return null;

  const handleSave = () => {
    const updates = {
      name: form.name.trim(),
      start: form.start,
      end: form.end,
      progress: parseInt(form.progress) || 0,
      milestone: form.milestone,
      priority: form.priority,
      resources: form.resources.split(',').map((r) => r.trim()).filter(Boolean),
      notes: form.notes,
      color: form.color || null,
      dependencies: deps.filter((d) => d.taskId),
    };
    onUpdate(task.id, updates);
    onClose();
  };

  const handleDepChange = (index, field, value) => {
    setDeps((prev) => {
      const next = [...prev];
      if (!next[index]) {
        next[index] = { taskId: '', type: 'FS', lag: 0 };
      }
      next[index] = { ...next[index], [field]: field === 'lag' ? parseInt(value) || 0 : value };
      return next;
    });
  };

  const addDep = () => {
    setDeps((prev) => [...prev, { taskId: '', type: 'FS', lag: 0 }]);
  };

  const removeDep = (index) => {
    setDeps((prev) => prev.filter((_, i) => i !== index));
  };

  const otherTasks = tasks.filter((t) => t.id !== task.id);

  return (
    <div className="w-72 bg-white dark:bg-[#0D0D0D] border-l border-whisper dark:border-[#252525] flex-shrink-0 overflow-y-auto transition-colors duration-300">
      <div className="p-4">
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-serif text-sm font-semibold text-ink dark:text-[#ECECEC]">
            Propiedades
          </h3>
          <button onClick={onClose} className="w-6 h-6 rounded-md flex items-center justify-center text-muted/60 dark:text-[#90909A] hover:text-ink dark:hover:text-[#ECECEC] hover:bg-whisper/30 dark:hover:bg-[#252525] transition-colors duration-150">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="space-y-4">
          {/* Name */}
          <div>
            <label className={LABEL_CLASSES}>Nombre</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              className={INPUT_CLASSES}
            />
          </div>

          {/* Milestone toggle */}
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={form.milestone}
              onChange={(e) => setForm((p) => ({ ...p, milestone: e.target.checked }))}
              className="rounded border-whisper dark:border-[#252525] text-amber dark:text-[#F59E0B] focus:ring-amber/20"
            />
            <span className="text-xs text-muted dark:text-[#90909A]">Hito</span>
          </label>

          {/* Duration */}
          <div>
            <label className={LABEL_CLASSES}>Duracion (dias)</label>
            <input
              type="number"
              value={form.duration}
              disabled={form.milestone}
              onChange={(e) => {
                const dur = parseInt(e.target.value) || 0;
                const currentStart = form.start;
                if (currentStart && dur > 0) {
                  const endDate = new Date(currentStart + 'T00:00:00');
                  endDate.setDate(endDate.getDate() + dur);
                  setForm((prev) => ({ ...prev, end: endDate.toISOString().slice(0, 10), duration: String(dur) }));
                } else {
                  setForm((prev) => ({ ...prev, duration: String(dur) }));
                }
              }}
              className={`${INPUT_CLASSES} ${form.milestone ? 'opacity-30' : ''}`}
            />
          </div>

          {/* Dates */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASSES}>Inicio</label>
              <input
                type="date"
                value={form.start}
                onChange={(e) => {
                  setForm((p) => {
                    const start = e.target.value;
                    const duration = parseInt(p.duration) || 0;
                    let end = p.end;
                    if (start && duration > 0) {
                      const endDate = new Date(start + 'T00:00:00');
                      endDate.setDate(endDate.getDate() + duration);
                      end = endDate.toISOString().slice(0, 10);
                    }
                    return { ...p, start, end };
                  });
                }}
                className={INPUT_CLASSES}
              />
            </div>
            <div>
              <label className={LABEL_CLASSES}>Fin</label>
              <input
                type="date"
                value={form.end}
                disabled={form.milestone}
                onChange={(e) => {
                  setForm((p) => {
                    const end = e.target.value;
                    let duration = '';
                    if (p.start && end) {
                      duration = String(Math.max(1, Math.ceil(
                        (new Date(end + 'T00:00:00') - new Date(p.start + 'T00:00:00')) / 86400000
                      )));
                    }
                    return { ...p, end, duration };
                  });
                }}
                className={`${INPUT_CLASSES} ${form.milestone ? 'opacity-30' : ''}`}
              />
            </div>
          </div>

          {/* Progress */}
          <div>
            <label className={LABEL_CLASSES}>
              Progreso
              <span className="float-right font-mono tabular-nums">{form.progress}%</span>
            </label>
            <input
              type="range"
              min="0"
              max="100"
              value={form.progress}
              onChange={(e) => setForm((p) => ({ ...p, progress: e.target.value }))}
              className="w-full accent-accent dark:accent-[#60A5FA] h-1"
            />
          </div>

          {/* Priority */}
          <div>
            <label className={LABEL_CLASSES}>Prioridad</label>
            <select
              value={form.priority}
              onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))}
              className={INPUT_CLASSES}
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p === 'low' ? 'Baja' : p === 'medium' ? 'Media' : p === 'high' ? 'Alta' : 'Critica'}
                </option>
              ))}
            </select>
          </div>

          {/* Color */}
          <div>
            <label className={LABEL_CLASSES}>Color</label>
            <div className="flex gap-1.5">
              {['#6366f1', '#ef4444', '#f59e0b', '#10b981', '#8b5cf6', '#06b6d4', '#ec4899', ''].map((c) => (
                <button
                  key={c}
                  onClick={() => setForm((p) => ({ ...p, color: c || null }))}
                  className={`w-6 h-6 rounded-full border-2 transition-all ${
                    (c || null) === (form.color || null)
                      ? 'border-ink dark:border-[#ECECEC] scale-110'
                      : 'border-transparent hover:scale-105'
                  }`}
                  style={{ backgroundColor: c || '#E5E5E3' }}
                  title={c || 'Default'}
                />
              ))}
            </div>
          </div>

          {/* Resources */}
          <div>
            <label className={LABEL_CLASSES}>Recursos</label>
            <input
              type="text"
              value={form.resources}
              onChange={(e) => setForm((p) => ({ ...p, resources: e.target.value }))}
              placeholder="Juan, Maria, Pedro"
              className={INPUT_CLASSES}
            />
          </div>

          {/* Notes */}
          <div>
            <label className={LABEL_CLASSES}>Notas</label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
              rows={2}
              className={`${INPUT_CLASSES} resize-none`}
            />
          </div>

          {/* Dependencies */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[10px] font-medium text-muted dark:text-[#90909A]">Dependencias</label>
              <button onClick={addDep} className="text-[10px] font-medium text-accent dark:text-[#60A5FA] hover:opacity-80 transition-opacity">
                + Agregar
              </button>
            </div>
            {deps.map((dep, i) => (
              <div key={i} className="flex gap-1 mb-1.5 items-center">
                <select
                  value={dep.taskId}
                  onChange={(e) => handleDepChange(i, 'taskId', e.target.value)}
                  className="flex-1 px-1.5 py-1 bg-white dark:bg-[#0D0D0D] border border-whisper dark:border-[#252525] rounded text-[10px] focus:outline-none focus:border-accent dark:focus:border-[#4B8AF4] text-ink dark:text-[#ECECEC] transition-colors"
                >
                  <option value="">Seleccionar</option>
                  {otherTasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name.slice(0, 24)}
                    </option>
                  ))}
                </select>
                <select
                  value={dep.type}
                  onChange={(e) => handleDepChange(i, 'type', e.target.value)}
                  className="w-14 px-1 py-1 bg-white dark:bg-[#0D0D0D] border border-whisper dark:border-[#252525] rounded text-[10px] focus:outline-none focus:border-accent dark:focus:border-[#4B8AF4] text-ink dark:text-[#ECECEC] font-mono transition-colors"
                >
                  {DEP_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
                <input
                  type="number"
                  value={dep.lag || 0}
                  onChange={(e) => handleDepChange(i, 'lag', e.target.value)}
                  className="w-10 px-1 py-1 bg-white dark:bg-[#0D0D0D] border border-whisper dark:border-[#252525] rounded text-[10px] focus:outline-none focus:border-accent dark:focus:border-[#4B8AF4] text-ink dark:text-[#ECECEC] font-mono transition-colors"
                  placeholder="Lag"
                />
                <button
                  onClick={() => removeDep(i)}
                  className="text-muted/40 dark:text-[#4A4A4A] hover:text-rose dark:hover:text-[#F87171] text-[10px] px-0.5 transition-colors"
                >
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ))}
          </div>

          {/* Baseline info */}
          {task.baselineStart && (
            <div className="bg-accent-subtle dark:bg-[#1E3A5F] rounded-lg p-2.5">
              <p className="text-[10px] font-medium text-accent dark:text-[#60A5FA] mb-1">Linea base</p>
              <p className="text-[10px] text-accent/70 dark:text-[#93C5FD] font-mono tabular-nums">
                {task.baselineStart} &ndash; {task.baselineEnd}
              </p>
            </div>
          )}
        </div>

        <button
          onClick={handleSave}
          className="w-full mt-5 px-3 py-2.5 bg-ink dark:bg-[#ECECEC] text-white dark:text-[#0D0D0D] text-xs font-semibold rounded-lg hover:opacity-90 transition-opacity duration-200 active:scale-[0.98]"
        >
          Guardar cambios
        </button>
      </div>
    </div>
  );
}
