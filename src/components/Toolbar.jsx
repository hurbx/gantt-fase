export default function Toolbar({
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  viewMode,
  onViewModeChange,
  onIndent,
  onOutdent,
  onAddMilestone,
  onAddChildTask,
  onExportCSV,
  onExportJSON,
  onAutoSchedule,
  selectedTaskId,
  onMoveUp,
  onMoveDown,
  onDeleteTask,
  onSetBaseline,
  searchQuery,
  onSearchChange,
  criticalCount,
  totalDuration,
}) {
  const viewModes = ['Quarter Day', 'Half Day', 'Day', 'Week', 'Month'];

  return (
    <div className="flex items-center gap-1 px-3 py-1.5 bg-white dark:bg-[#0D0D0D] border-b border-whisper dark:border-[#252525] flex-wrap transition-colors duration-300">
      {/* Undo/Redo */}
      <button onClick={onUndo} disabled={!canUndo} className="px-1.5 py-1 text-xs rounded hover:bg-whisper/30 dark:hover:bg-[#1A1A1A] disabled:opacity-20 disabled:cursor-not-allowed text-muted dark:text-[#90909A] transition-colors" title="Deshacer (Ctrl+Z)">
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6"/></svg>
      </button>
      <button onClick={onRedo} disabled={!canRedo} className="px-1.5 py-1 text-xs rounded hover:bg-whisper/30 dark:hover:bg-[#1A1A1A] disabled:opacity-20 disabled:cursor-not-allowed text-muted dark:text-[#90909A] transition-colors" title="Rehacer (Ctrl+Y)">
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M21 10H11a8 8 0 00-8 8v2m18-10l-6 6m6-6l-6-6"/></svg>
      </button>

      <div className="w-px h-5 bg-whisper dark:bg-[#252525] mx-1.5" />

      {/* Task operations */}
      <button onClick={onAddChildTask} disabled={!selectedTaskId} className="px-2 py-1 text-[11px] font-medium rounded-md hover:bg-accent-subtle dark:hover:bg-[#1E3A5F] disabled:opacity-20 disabled:cursor-not-allowed text-muted dark:text-[#90909A] transition-colors" title="Agregar subtarea (Tab)">
        + Subtarea
      </button>
      <button onClick={onAddMilestone} className="px-2 py-1 text-[11px] font-medium rounded-md hover:bg-amber/10 dark:hover:bg-[#3B2E0A] text-muted dark:text-[#90909A] transition-colors" title="Agregar hito">
        <span className="text-amber dark:text-[#F59E0B] mr-0.5">&#9670;</span> Hito
      </button>
      <button onClick={onIndent} disabled={!selectedTaskId} className="px-1.5 py-1 text-xs rounded hover:bg-whisper/30 dark:hover:bg-[#1A1A1A] disabled:opacity-20 disabled:cursor-not-allowed text-muted dark:text-[#90909A] transition-colors" title="Aumentar sangria (Tab)">
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6"/></svg>
      </button>
      <button onClick={onOutdent} disabled={!selectedTaskId} className="px-1.5 py-1 text-xs rounded hover:bg-whisper/30 dark:hover:bg-[#1A1A1A] disabled:opacity-20 disabled:cursor-not-allowed text-muted dark:text-[#90909A] transition-colors" title="Reducir sangria (Shift+Tab)">
        <svg className="w-3.5 h-3.5 rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6"/></svg>
      </button>

      <div className="w-px h-5 bg-whisper dark:bg-[#252525] mx-1.5" />

      {/* Move */}
      <button onClick={onMoveUp} disabled={!selectedTaskId} className="px-1.5 py-1 text-xs rounded hover:bg-whisper/30 dark:hover:bg-[#1A1A1A] disabled:opacity-20 disabled:cursor-not-allowed text-muted dark:text-[#90909A] transition-colors" title="Mover arriba (Ctrl+ArrowUp)">
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7"/></svg>
      </button>
      <button onClick={onMoveDown} disabled={!selectedTaskId} className="px-1.5 py-1 text-xs rounded hover:bg-whisper/30 dark:hover:bg-[#1A1A1A] disabled:opacity-20 disabled:cursor-not-allowed text-muted dark:text-[#90909A] transition-colors" title="Mover abajo (Ctrl+ArrowDown)">
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7"/></svg>
      </button>

      <div className="w-px h-5 bg-whisper dark:bg-[#252525] mx-1.5" />

      {/* Delete */}
      <button onClick={onDeleteTask} disabled={!selectedTaskId} className="px-2 py-1 text-[11px] font-medium rounded-md hover:bg-rose/10 dark:hover:bg-[#3B1111] disabled:opacity-20 disabled:cursor-not-allowed text-rose dark:text-[#F87171] transition-colors" title="Eliminar tarea (Supr)">
        Eliminar
      </button>

      <div className="flex-1" />

      {/* Search */}
      <input
        type="text"
        value={searchQuery || ''}
        onChange={(e) => onSearchChange?.(e.target.value)}
        placeholder="Buscar&hellip;"
        className="px-2.5 py-1 text-[11px] bg-whisper/30 dark:bg-[#1A1A1A] border border-whisper dark:border-[#252525] rounded-md w-36 focus:outline-none focus:border-accent dark:focus:border-[#4B8AF4] text-ink dark:text-[#ECECEC] placeholder:text-muted/40 dark:placeholder:text-[#4A4A4A] transition-colors"
      />

      <div className="w-px h-5 bg-whisper dark:bg-[#252525] mx-1.5" />

      {/* Info badges */}
      {totalDuration > 0 && (
        <span className="text-[10px] text-muted/60 dark:text-[#6A6A6A] bg-whisper/30 dark:bg-[#1A1A1A] px-2 py-0.5 rounded-md font-mono tabular-nums">
          {totalDuration}d
        </span>
      )}
      {criticalCount > 0 && (
        <span className="text-[10px] text-rose dark:text-[#F87171] bg-rose/5 dark:bg-[#3B1111] px-2 py-0.5 rounded-md font-mono tabular-nums">
          {criticalCount} criticas
        </span>
      )}

      <div className="w-px h-5 bg-whisper dark:bg-[#252525] mx-1.5" />

      {/* Actions */}
      <button onClick={onAutoSchedule} className="px-2 py-1 text-[11px] font-medium rounded-md hover:bg-sage/10 dark:hover:bg-[#0A2E1A] text-sage dark:text-[#4ADE80] transition-colors" title="Programar automaticamente">
        Auto-programar
      </button>
      <button onClick={onSetBaseline} className="px-2 py-1 text-[11px] font-medium rounded-md hover:bg-accent-subtle dark:hover:bg-[#1E3A5F] text-accent dark:text-[#60A5FA] transition-colors" title="Establecer linea base">
        Linea base
      </button>

      <div className="w-px h-5 bg-whisper dark:bg-[#252525] mx-1.5" />

      {/* Export */}
      <div className="relative group">
        <button className="px-2 py-1 text-[11px] font-medium rounded-md hover:bg-whisper/30 dark:hover:bg-[#1A1A1A] text-muted dark:text-[#90909A] transition-colors">
          Exportar
        </button>
        <div className="absolute right-0 top-full mt-1 bg-white dark:bg-[#1A1A1A] border border-whisper dark:border-[#252525] rounded-lg shadow-[0_8px_24px_-8px_rgba(0,0,0,0.1)] hidden group-hover:block z-50 min-w-[120px] py-1">
          <button onClick={onExportCSV} className="block w-full text-left px-3 py-1.5 text-[11px] hover:bg-whisper/30 dark:hover:bg-[#252525] text-muted dark:text-[#90909A] transition-colors">
            CSV (.csv)
          </button>
          <button onClick={onExportJSON} className="block w-full text-left px-3 py-1.5 text-[11px] hover:bg-whisper/30 dark:hover:bg-[#252525] text-muted dark:text-[#90909A] transition-colors">
            JSON (.json)
          </button>
        </div>
      </div>

      <div className="w-px h-5 bg-whisper dark:bg-[#252525] mx-1.5" />

      {/* View mode */}
      <div className="flex items-center gap-0.5 bg-whisper/30 dark:bg-[#1A1A1A] rounded-lg p-0.5">
        {viewModes.map((mode) => (
          <button
            key={mode}
            onClick={() => onViewModeChange(mode)}
            className={`px-2 py-1 text-[10px] rounded-md transition-colors duration-200 font-mono ${
              viewMode === mode
                ? 'bg-white dark:bg-[#0D0D0D] text-accent dark:text-[#60A5FA] shadow-sm font-medium'
                : 'text-muted dark:text-[#6A6A6A] hover:text-ink dark:hover:text-[#ECECEC]'
            }`}
          >
            {mode === 'Quarter Day' ? '1/4D' : mode === 'Half Day' ? '1/2D' : mode}
          </button>
        ))}
      </div>
    </div>
  );
}
