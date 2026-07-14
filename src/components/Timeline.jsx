import { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { daysBetween, getEarliestStart, getLatestEnd } from '../utils/calendar';
import { flattenTree } from '../utils/wbs';

const BAR_HEIGHT = 36;
const ROW_GAP = 4;
const ROW_HEIGHT = BAR_HEIGHT + ROW_GAP;
const HEADER_HEIGHT = 48;

function getDayWidth(viewMode) {
  switch (viewMode) {
    case 'Day': return 40;
    case 'Week': return 12;
    case 'Month': return 3;
    case 'Quarter Day': return 120;
    case 'Half Day': return 80;
    default: return 12;
  }
}

function formatHeaderDate(date, viewMode) {
  const d = new Date(date + 'T00:00:00');
  switch (viewMode) {
    case 'Day':
    case 'Quarter Day':
    case 'Half Day':
      return d.toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric' });
    case 'Week':
      return d.toLocaleDateString('es-MX', { month: 'short', day: 'numeric' });
    case 'Month':
      return d.toLocaleDateString('es-MX', { month: 'short', year: '2-digit' });
    default:
      return d.toLocaleDateString('es-MX', { month: 'short', day: 'numeric' });
  }
}

export default function Timeline({
  tasks,
  viewMode,
  criticalIds,
  onTaskClick,
  onTaskDoubleClick,
  scrollY,
  onScrollY,
}) {
  const containerRef = useRef(null);
  const [containerWidth, setContainerWidth] = useState(800);
  const [isDark, setIsDark] = useState(
    () => typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );

  const dayWidth = getDayWidth(viewMode);
  const flatTasks = useMemo(() => flattenTree(tasks), [tasks]);

  useEffect(() => {
    const observer = new MutationObserver(() => {
      setIsDark(document.documentElement.classList.contains('dark'));
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  const { earliest, totalDays } = useMemo(() => {
    if (!tasks.length) return { earliest: new Date().toISOString().slice(0, 10), totalDays: 30 };
    const e = getEarliestStart(tasks);
    const l = getLatestEnd(tasks);
    const start = new Date(e + 'T00:00:00');
    const end = new Date(l + 'T00:00:00');
    const paddedStart = new Date(start);
    paddedStart.setDate(paddedStart.getDate() - 5);
    const paddedEnd = new Date(end);
    paddedEnd.setDate(paddedEnd.getDate() + 10);
    return {
      earliest: paddedStart.toISOString().slice(0, 10),
      totalDays: Math.ceil((paddedEnd - paddedStart) / 86400000),
    };
  }, [tasks]);

  const timelineWidth = Math.max(totalDays * dayWidth, containerWidth);
  const fullHeight = Math.max(flatTasks.length * ROW_HEIGHT + HEADER_HEIGHT + 80, 400);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const obs = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerWidth(entry.contentRect.width);
      }
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const todayOffset = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const start = new Date(earliest + 'T00:00:00');
    const td = new Date(today + 'T00:00:00');
    return Math.round((td - start) / 86400000) * dayWidth;
  }, [earliest, dayWidth]);

  const getTaskX = useCallback((dateStr) => {
    const start = new Date(earliest + 'T00:00:00');
    const d = new Date(dateStr + 'T00:00:00');
    return Math.round((d - start) / 86400000) * dayWidth;
  }, [earliest, dayWidth]);

  const getTaskWidth = useCallback((startStr, endStr, isMilestone) => {
    if (isMilestone) return 16;
    const days = Math.max(daysBetween(startStr, endStr), 1);
    return Math.max(days * dayWidth, 16);
  }, [dayWidth]);

  const handleScroll = useCallback((e) => {
    if (onScrollY) onScrollY(e.target.scrollTop);
  }, [onScrollY]);

  useEffect(() => {
    if (containerRef.current && scrollY !== undefined) {
      containerRef.current.scrollTop = scrollY;
    }
  }, [scrollY]);

  const gridLines = useMemo(() => {
    const lines = [];
    const step = viewMode === 'Month' ? 30 : viewMode === 'Week' ? 7 : 1;
    for (let i = 0; i <= totalDays; i += step) {
      lines.push(i * dayWidth);
    }
    return lines;
  }, [totalDays, dayWidth, viewMode]);

  const headerDates = useMemo(() => {
    const dates = [];
    const start = new Date(earliest + 'T00:00:00');
    const step = viewMode === 'Month' ? 30 : viewMode === 'Week' ? 7 : 1;
    for (let i = 0; i <= totalDays; i += step) {
      const d = new Date(start);
      d.setDate(d.getDate() + i);
      dates.push({ x: i * dayWidth, label: formatHeaderDate(d.toISOString().slice(0, 10), viewMode) });
    }
    return dates;
  }, [earliest, totalDays, dayWidth, viewMode]);

  const taskRows = useMemo(() => {
    return flatTasks.map((task, idx) => {
      const y = HEADER_HEIGHT + idx * ROW_HEIGHT;
      const x = getTaskX(task.start);
      const w = getTaskWidth(task.start, task.end, task.milestone);
      const isCritical = criticalIds && criticalIds.has(task.id);
      return { task, x, y, w, idx, isCritical };
    });
  }, [flatTasks, getTaskX, getTaskWidth, criticalIds]);

  const depLines = useMemo(() => {
    const lines = [];
    const taskMap = new Map(tasks.map((t) => [t.id, t]));
    const rowMap = new Map();
    flatTasks.forEach((t, i) => rowMap.set(t.id, i));

    for (const task of flatTasks) {
      if (!task.dependencies || !Array.isArray(task.dependencies)) continue;
      for (const dep of task.dependencies) {
        const predTask = taskMap.get(dep.taskId);
        if (!predTask) continue;
        const predIdx = rowMap.get(dep.taskId);
        const taskIdx = rowMap.get(task.id);
        if (predIdx === undefined || taskIdx === undefined) continue;

        const predY = HEADER_HEIGHT + predIdx * ROW_HEIGHT + BAR_HEIGHT / 2;
        const taskY = HEADER_HEIGHT + taskIdx * ROW_HEIGHT + BAR_HEIGHT / 2;

        let predX, taskX;
        switch (dep.type) {
          case 'FS':
            predX = getTaskX(predTask.end) + getTaskWidth(predTask.start, predTask.end, predTask.milestone);
            taskX = getTaskX(task.start);
            break;
          case 'FF':
            predX = getTaskX(predTask.end) + getTaskWidth(predTask.start, predTask.end, predTask.milestone);
            taskX = getTaskX(task.end) + getTaskWidth(task.start, task.end, task.milestone);
            break;
          case 'SS':
            predX = getTaskX(predTask.start);
            taskX = getTaskX(task.start);
            break;
          case 'SF':
            predX = getTaskX(predTask.start);
            taskX = getTaskX(task.end) + getTaskWidth(task.start, task.end, task.milestone);
            break;
          default:
            predX = getTaskX(predTask.end) + getTaskWidth(predTask.start, predTask.end, predTask.milestone);
            taskX = getTaskX(task.start);
        }

        if (dep.lag) {
          predX += dep.lag * dayWidth;
        }

        const isCritical = criticalIds && criticalIds.has(task.id) && criticalIds.has(dep.taskId);

        lines.push({
          key: `${dep.taskId}-${task.id}-${dep.type}`,
          x1: predX,
          y1: predY,
          x2: taskX,
          y2: taskY,
          isCritical,
        });
      }
    }
    return lines;
  }, [flatTasks, tasks, getTaskX, getTaskWidth, dayWidth, criticalIds]);

  const gridColor = isDark ? '#1F1F1F' : '#EDEDEB';
  const gridColorStrong = isDark ? '#252525' : '#E5E5E3';
  const weekendFill = isDark ? '#111111' : '#FAFAF8';
  const headerBg = isDark ? '#0D0D0D' : '#FAFAF8';
  const headerBorder = isDark ? '#252525' : '#E5E5E3';
  const headerText = isDark ? '#90909A' : '#666670';
  const rowEven = isDark ? '#0D0D0D' : '#FAFAF8';
  const rowOdd = isDark ? '#0A0A0A' : '#FFFFFF';
  const todayStroke = '#D93838';
  const depLine = isDark ? '#4A4A4A' : '#C5C5C0';
  const depLineCritical = '#D93838';
  const depArrow = isDark ? '#4A4A4A' : '#C5C5C0';
  const depArrowCritical = '#D93838';
  const summaryBar = isDark ? '#ECECEC' : '#374151';
  const summaryBarEdge = isDark ? '#D4D4D4' : '#1F2937';
  const barBgDefault = '#E0E7FF';
  const barBgDarkDefault = '#1E3A5F';
  const barProgressDefault = '#6366F1';
  const barProgressDarkDefault = '#60A5FA';
  const barStrokeDefault = '#4F46E5';
  const barStrokeDarkDefault = '#3B82F6';
  const barText = isDark ? '#ECECEC' : '#374151';
  const milestoneDefault = isDark ? '#ECECEC' : '#1E1E1E';
  const milestoneStroke = isDark ? '#D4D4D4' : '#374151';

  return (
    <div
      ref={containerRef}
      className="overflow-auto flex-1 relative bg-white dark:bg-[#0D0D0D]"
      style={{ height: '100%' }}
      onScroll={handleScroll}
    >
      <svg
        width={timelineWidth}
        height={fullHeight}
        className="block"
        style={{ minWidth: '100%' }}
      >
        {/* Grid lines */}
        {gridLines.map((x, i) => (
          <line
            key={`grid-${i}`}
            x1={x}
            y1={0}
            x2={x}
            y2={fullHeight}
            stroke={i % (viewMode === 'Month' ? 1 : viewMode === 'Week' ? 4 : 7) === 0 ? gridColorStrong : gridColor}
            strokeWidth={1}
          />
        ))}

        {/* Today line */}
        {todayOffset > 0 && todayOffset < totalDays * dayWidth && (
          <line
            x1={todayOffset}
            y1={0}
            x2={todayOffset}
            y2={fullHeight}
            stroke={todayStroke}
            strokeWidth={1.5}
            strokeDasharray="4 4"
            opacity={0.8}
          />
        )}

        {/* Weekend shading */}
        {Array.from({ length: Math.ceil(totalDays) }, (_, i) => {
          const d = new Date(earliest + 'T00:00:00');
          d.setDate(d.getDate() + i);
          const day = d.getDay();
          if (day === 0 || day === 6) {
            return (
              <rect
                key={`weekend-${i}`}
                x={i * dayWidth}
                y={0}
                width={dayWidth}
                height={fullHeight}
                fill={weekendFill}
              />
            );
          }
          return null;
        })}

        {/* Header */}
        <rect x={0} y={0} width={timelineWidth} height={HEADER_HEIGHT} fill={headerBg} />
        <line x1={0} y1={HEADER_HEIGHT} x2={timelineWidth} y2={HEADER_HEIGHT} stroke={headerBorder} strokeWidth={1} />

        {/* Header dates */}
        {headerDates.map((d, i) => (
          <g key={`hdr-${i}`}>
            <text
              x={d.x + 6}
              y={HEADER_HEIGHT / 2 + 4}
              fontSize={11}
              fill={headerText}
              fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
              fontWeight={500}
            >
              {d.label}
            </text>
          </g>
        ))}

        {/* Row backgrounds */}
        {flatTasks.map((task, idx) => {
            const y = HEADER_HEIGHT + idx * ROW_HEIGHT;
            return (
            <rect
              key={`row-${task.id}`}
              x={0}
              y={y}
              width={timelineWidth}
              height={ROW_HEIGHT}
              fill={idx % 2 === 0 ? rowEven : rowOdd}
            />
          );
        })}

        {/* Dependency lines */}
        {depLines.map((line) => (
          <g key={line.key}>
            <line
              x1={line.x1}
              y1={line.y1}
              x2={line.x2}
              y2={line.y2}
              stroke={line.isCritical ? depLineCritical : depLine}
              strokeWidth={line.isCritical ? 2 : 1.5}
            />
            <polygon
              points={`${line.x2},${line.y2} ${line.x2 - 8},${line.y2 - 4} ${line.x2 - 8},${line.y2 + 4}`}
              fill={line.isCritical ? depArrowCritical : depArrow}
            />
          </g>
        ))}

        {/* Task bars */}
        {taskRows.map(({ task, x, y, w, isCritical }) => {
          const isSummary = tasks.some((t) => t.parentId === task.id);
          const progress = task.progress || 0;
          const progressWidth = task.milestone ? 0 : (w * progress) / 100;

          if (task.milestone) {
            const cx = x + w / 2;
            const cy = y + BAR_HEIGHT / 2;
            const size = 10;
            return (
              <g key={`bar-${task.id}`} className="cursor-pointer">
                <polygon
                  points={`${cx},${cy - size} ${cx + size},${cy} ${cx},${cy + size} ${cx - size},${cy}`}
                  fill={isCritical ? '#D93838' : (task.color || milestoneDefault)}
                  stroke={isCritical ? '#B91C1C' : (task.color ? '#374151' : milestoneStroke)}
                  strokeWidth={1.5}
                  onClick={() => onTaskClick?.(task)}
                  onDoubleClick={() => onTaskDoubleClick?.(task)}
                />
              </g>
            );
          }

          const baselineBar =
            task.baselineStart && task.baselineEnd && !task.milestone
              ? (() => {
                  const bx = getTaskX(task.baselineStart);
                  const bw = getTaskWidth(task.baselineStart, task.baselineEnd, false);
                  return (
                    <rect
                      x={bx}
                      y={y + 16}
                      width={bw}
                      height={BAR_HEIGHT - 24}
                      rx={2}
                      fill="none"
                      stroke={isDark ? '#606060' : '#94A3B8'}
                      strokeWidth={1.5}
                      strokeDasharray="4 3"
                      opacity={0.7}
                    />
                  );
                })()
              : null;

          if (isSummary) {
            return (
              <g key={`bar-${task.id}`} className="cursor-pointer">
                {baselineBar}
                <rect
                  x={x}
                  y={y + 4}
                  width={w}
                  height={BAR_HEIGHT - 8}
                  rx={0}
                  fill={summaryBar}
                  onClick={() => onTaskClick?.(task)}
                  onDoubleClick={() => onTaskDoubleClick?.(task)}
                />
                <rect x={x} y={y + 4} width={w} height={4} rx={2} fill={summaryBarEdge} />
                <rect x={x} y={y + BAR_HEIGHT - 12} width={w} height={4} rx={2} fill={summaryBarEdge} />
              </g>
            );
          }

          const barFill = isCritical
            ? (isDark ? '#7F1D1D' : '#FECACA')
            : (task.color ? task.color + (isDark ? '40' : '30') : (isDark ? barBgDarkDefault : barBgDefault));
          const barProgress = isCritical
            ? '#D93838'
            : (task.color || (isDark ? barProgressDarkDefault : barProgressDefault));
          const barStroke = isCritical
            ? '#B91C1C'
            : (task.color || (isDark ? barStrokeDarkDefault : barStrokeDefault));

          return (
            <g key={`bar-${task.id}`} className="cursor-pointer">
              {baselineBar}

              <rect
                x={x}
                y={y + 4}
                width={w}
                height={BAR_HEIGHT - 8}
                rx={4}
                fill={barFill}
                onClick={() => onTaskClick?.(task)}
                onDoubleClick={() => onTaskDoubleClick?.(task)}
              />
              {progressWidth > 0 && (
                <rect
                  x={x}
                  y={y + 4}
                  width={progressWidth}
                  height={BAR_HEIGHT - 8}
                  rx={4}
                  fill={barProgress}
                  onClick={() => onTaskClick?.(task)}
                  onDoubleClick={() => onTaskDoubleClick?.(task)}
                />
              )}
              <rect
                x={x}
                y={y + 4}
                width={w}
                height={BAR_HEIGHT - 8}
                rx={4}
                fill="none"
                stroke={barStroke}
                strokeWidth={isCritical ? 2 : 1}
                onClick={() => onTaskClick?.(task)}
                onDoubleClick={() => onTaskDoubleClick?.(task)}
              />
              {w > 60 && progress > 0 && (
                <text
                  x={x + Math.min(progressWidth + 4, w - 4)}
                  y={y + BAR_HEIGHT / 2 + 1}
                  fontSize={10}
                  fill={progress > 50 ? '#FFFFFF' : barText}
                  fontFamily="'Geist Mono', monospace"
                  fontWeight={500}
                  textAnchor={progress > 50 ? 'end' : 'start'}
                  onClick={() => onTaskClick?.(task)}
                  onDoubleClick={() => onTaskDoubleClick?.(task)}
                >
                  {progress}%
                </text>
              )}
              {w > 100 && (
                <text
                  x={x + progressWidth + 8}
                  y={y + BAR_HEIGHT / 2 + 1}
                  fontSize={11}
                  fill={barText}
                  fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
                  fontWeight={500}
                  onClick={() => onTaskClick?.(task)}
                  onDoubleClick={() => onTaskDoubleClick?.(task)}
                  clipPath={`url(#clip-${task.id})`}
                >
                  {task.name.length > w / 7 ? task.name.slice(0, Math.floor(w / 7)) + '...' : task.name}
                </text>
              )}
            </g>
          );
        })}

        <defs>
          {flatTasks.map((task) => (
            <clipPath key={`clip-${task.id}`} id={`clip-${task.id}`}>
              <rect x={0} y={0} width={timelineWidth} height={fullHeight} />
            </clipPath>
          ))}
        </defs>
      </svg>
    </div>
  );
}
