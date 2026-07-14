import { useMemo } from 'react';
import { flattenTree, calculateWbs } from '../utils/wbs';

const ROW_HEIGHT = 48;
const HEADER_HEIGHT = 48;
const COLUMNS = [
  { key: 'wbs', label: 'WBS', width: 70, align: 'left' },
  { key: 'name', label: 'Nombre de tarea', width: 300, align: 'left' },
  { key: 'start', label: 'Inicio', width: 80, align: 'center' },
  { key: 'end', label: 'Fin', width: 80, align: 'center' },
  { key: 'duration', label: 'Dur.', width: 55, align: 'center' },
  { key: 'progress', label: '%', width: 55, align: 'center' },
  { key: 'deps', label: 'Predec.', width: 80, align: 'center' },
];

export default function TaskTable({
  tasks,
  selectedTaskId,
  onSelectTask,
  onDoubleClick,
  onToggleCollapse,
  onAddTask,
  onScrollY,
}) {
  const flatTasks = useMemo(() => flattenTree(tasks), [tasks]);
  const wbsMap = useMemo(() => calculateWbs(tasks), [tasks]);

  const totalWidth = COLUMNS.reduce((s, c) => s + c.width, 0);
  const fullHeight = Math.max(flatTasks.length * ROW_HEIGHT + HEADER_HEIGHT, 400);

  const handleScroll = (e) => {
    if (onScrollY) onScrollY(e.target.scrollTop);
  };

  const getDuration = (task) => {
    if (task.milestone) return 0;
    return Math.max(1, Math.ceil(
      (new Date(task.end + 'T00:00:00') - new Date(task.start + 'T00:00:00')) / 86400000
    ));
  };

  const getDepString = (task) => {
    if (!task.dependencies || !Array.isArray(task.dependencies) || !task.dependencies.length) return '';
    return task.dependencies.map((d) => {
      const predTask = tasks.find((t) => t.id === d.taskId);
      const label = predTask ? (wbsMap.get(predTask.id) || predTask.id) : d.taskId;
      return `${label}`;
    }).join(', ');
  };

  const formatShortDate = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('es-MX', { month: '2-digit', day: '2-digit' });
  };

  return (
    <div
      className="overflow-auto border-r border-whisper dark:border-[#252525] bg-white dark:bg-[#0D0D0D] flex-shrink-0"
      style={{ width: totalWidth, height: '100%' }}
      onScroll={handleScroll}
    >
      <table className="w-full text-xs table-fixed" style={{ minHeight: fullHeight }}>
        <thead className="sticky top-0 z-10">
          <tr
            className="bg-white dark:bg-[#0D0D0D] border-b border-whisper dark:border-[#252525]"
            style={{ height: HEADER_HEIGHT }}
          >
            {COLUMNS.map((col) => (
              <th
                key={col.key}
                className="px-3 py-1 text-[10px] text-muted/70 dark:text-[#6A6A6A] font-medium border-r border-whisper/40 dark:border-[#252525]/60 whitespace-nowrap"
                style={{
                  width: col.width,
                  minWidth: col.width,
                  textAlign: col.align,
                  verticalAlign: 'middle',
                }}
              >
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {flatTasks.map((task) => {
            const isSelected = selectedTaskId === task.id;
            const isSummary = tasks.some((t) => t.parentId === task.id);
            const hasChildren = isSummary;
            const progress = task.progress || 0;

            return (
              <tr
                key={task.id}
                className={`group/row border-b border-whisper/30 dark:border-[#252525]/30 cursor-pointer transition-colors duration-150 ${
                  isSelected
                    ? 'bg-accent-subtle dark:bg-[#1E3A5F]'
                    : 'hover:bg-whisper/20 dark:hover:bg-[#141414]'
                }`}
                style={{ height: ROW_HEIGHT }}
                onClick={() => onSelectTask(task)}
                onDoubleClick={() => onDoubleClick(task)}
              >
                {/* WBS */}
                <td className={`px-3 text-muted/60 dark:text-[#6A6A6A] font-mono text-[11px] text-left border-r border-whisper/30 dark:border-[#252525]/30 tabular-nums transition-colors duration-300 ${
                  isSelected
                    ? 'border-l-2 border-l-accent dark:border-l-[#60A5FA]'
                    : 'border-l-2 border-l-transparent group-hover/row:border-l-accent/30 dark:group-hover/row:border-l-[#60A5FA]/30'
                }`} style={{ width: 70, minWidth: 70 }}>
                  {wbsMap.get(task.id) || task.id}
                </td>

                {/* Name */}
                <td
                  className="px-3 border-r border-whisper/30 dark:border-[#252525]/30"
                  style={{
                    width: 300,
                    minWidth: 300,
                    paddingLeft: 12 + (task._level || 0) * 20,
                  }}
                >
                  <div className="flex items-center gap-2">
                    {hasChildren ? (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleCollapse?.(task.id);
                        }}
                        className="flex-shrink-0 w-5 h-5 flex items-center justify-center rounded hover:bg-whisper/30 dark:hover:bg-[#252525] text-muted dark:text-[#90909A] transition-colors duration-150"
                      >
                        <svg
                          className={`w-3 h-3 transition-transform duration-200 ${task.collapsed ? '' : 'rotate-90'}`}
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={2}
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                        </svg>
                      </button>
                    ) : (
                      <span className="w-5 flex-shrink-0" />
                    )}
                    {task.milestone ? (
                      <span className="text-amber dark:text-[#F59E0B] flex-shrink-0 text-sm leading-none">&#9670;</span>
                    ) : isSummary ? (
                      <span className="text-muted dark:text-[#90909A] flex-shrink-0 font-semibold text-sm leading-none">&mdash;</span>
                    ) : null}
                    <span
                      className={`truncate text-[13px] ${
                        isSummary
                          ? 'font-semibold text-ink dark:text-[#ECECEC]'
                          : 'text-ink/80 dark:text-[#D4D4D4]'
                      }`}
                    >
                      {task.name}
                    </span>
                  </div>
                </td>

                {/* Start */}
                <td className="px-3 text-muted/70 dark:text-[#90909A] text-center border-r border-whisper/30 dark:border-[#252525]/30 font-mono text-[11px] tabular-nums" style={{ width: 80, minWidth: 80 }}>
                  {formatShortDate(task.start)}
                </td>

                {/* End */}
                <td className="px-3 text-muted/70 dark:text-[#90909A] text-center border-r border-whisper/30 dark:border-[#252525]/30 font-mono text-[11px] tabular-nums" style={{ width: 80, minWidth: 80 }}>
                  {task.milestone ? <span className="text-muted/30 dark:text-[#3A3A3A]">&mdash;</span> : formatShortDate(task.end)}
                </td>

                {/* Duration */}
                <td className="px-3 text-muted/70 dark:text-[#90909A] text-center border-r border-whisper/30 dark:border-[#252525]/30 font-mono text-[11px] tabular-nums" style={{ width: 55, minWidth: 55 }}>
                  {getDuration(task)}d
                </td>

                {/* Progress */}
                <td className="px-3 text-center border-r border-whisper/30 dark:border-[#252525]/30" style={{ width: 55, minWidth: 55 }}>
                  <div className="flex items-center gap-2 justify-center">
                    <div className="w-12 h-1.5 bg-whisper/40 dark:bg-[#252525] rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          progress === 100 ? 'bg-sage' : 'bg-accent dark:bg-[#60A5FA]'
                        }`}
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                    <span className="font-mono text-[10px] text-muted/60 dark:text-[#6A6A6A] w-7 text-right tabular-nums">
                      {progress}%
                    </span>
                  </div>
                </td>

                {/* Dependencies */}
                <td className="px-3 text-muted/50 dark:text-[#6A6A6A] text-center border-r border-whisper/30 dark:border-[#252525]/30 text-[10px] font-mono truncate" style={{ width: 80, minWidth: 80 }}>
                  {getDepString(task) || <span className="text-muted/20 dark:text-[#3A3A3A]">&mdash;</span>}
                </td>
              </tr>
            );
          })}

          {/* Add task button row */}
          <tr
            className="border-b border-whisper/30 dark:border-[#252525]/30 hover:bg-whisper/20 dark:hover:bg-[#141414] cursor-pointer transition-colors duration-150"
            style={{ height: ROW_HEIGHT }}
            onClick={onAddTask}
          >
            <td colSpan={COLUMNS.length} className="px-6 text-muted/50 dark:text-[#6A6A6A] text-[13px]">
              <span className="flex items-center gap-2">
                <span className="text-accent dark:text-[#60A5FA] text-base leading-none">+</span>
                Agregar tarea
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
