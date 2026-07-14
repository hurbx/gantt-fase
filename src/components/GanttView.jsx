import { useState, useCallback, useEffect, useMemo } from 'react';
import TaskTable from './TaskTable';
import Timeline from './Timeline';
import Toolbar from './Toolbar';
import TaskInfoPanel from './TaskInfoPanel';
import { calculateCriticalPath } from '../utils/criticalPath';
import { autoSchedule } from '../utils/scheduling';
import { getDescendantIds } from '../utils/wbs';

export default function GanttView({ gantt, onUpdate }) {
  const tasks = useMemo(() => gantt.tasks || [], [gantt.tasks]);
  const [selectedTaskId, setSelectedTaskId] = useState(null);
  const [infoPanelTask, setInfoPanelTask] = useState(null);
  const [scrollY, setScrollY] = useState(0);
  const [undoStack, setUndoStack] = useState([]);
  const [redoStack, setRedoStack] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredTasks = useMemo(() => {
    if (!searchQuery.trim()) return tasks;
    const q = searchQuery.toLowerCase();
    return tasks.filter((t) =>
      t.name.toLowerCase().includes(q) ||
      t.id.toLowerCase().includes(q)
    );
  }, [tasks, searchQuery]);

  const criticalPath = useMemo(() => calculateCriticalPath(tasks), [tasks]);
  const criticalIds = criticalPath.criticalIds;
  const criticalCount = criticalIds.size;

  const displayTasks = searchQuery.trim() ? filteredTasks : tasks;
  const selectedTask = tasks.find((t) => t.id === selectedTaskId);

  const pushTasks = useCallback((newTasks, recordUndo = true) => {
    if (recordUndo) {
      setUndoStack((prev) => [...prev.slice(-49), JSON.parse(JSON.stringify(tasks))]);
      setRedoStack([]);
    }
    onUpdate(gantt.id, { tasks: newTasks });
  }, [gantt.id, onUpdate, tasks]);

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setRedoStack((prev) => [JSON.parse(JSON.stringify(tasks)), ...prev]);
    setUndoStack((prev) => prev.slice(0, -1));
    onUpdate(gantt.id, { tasks: previous });
    setSelectedTaskId(null);
    setInfoPanelTask(null);
  }, [undoStack, tasks, gantt.id, onUpdate]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    const next = redoStack[0];
    setUndoStack((prev) => [...prev, JSON.parse(JSON.stringify(tasks))]);
    setRedoStack((prev) => prev.slice(1));
    onUpdate(gantt.id, { tasks: next });
    setSelectedTaskId(null);
    setInfoPanelTask(null);
  }, [redoStack, tasks, gantt.id, onUpdate]);

  const handleSelectTask = useCallback((task) => {
    setSelectedTaskId(task.id);
  }, []);

  const handleDoubleClick = useCallback((task) => {
    setInfoPanelTask(task);
  }, []);

  const handleToggleCollapse = useCallback((taskId) => {
    const newTasks = tasks.map((t) =>
      t.id === taskId ? { ...t, collapsed: !t.collapsed } : t
    );
    pushTasks(newTasks);
  }, [tasks, pushTasks]);

  const handleViewModeChange = useCallback((mode) => {
    onUpdate(gantt.id, { viewMode: mode });
  }, [gantt.id, onUpdate]);

  const nextTaskId = useCallback(() => {
    const max = tasks.reduce((m, t) => Math.max(m, parseInt(t.id) || 0), 0);
    return String(max + 1);
  }, [tasks]);

  const handleAddTask = useCallback(() => {
    const today = new Date().toISOString().slice(0, 10);
    const end = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
    const newTask = {
      id: nextTaskId(),
      name: 'Nueva tarea',
      start: today,
      end,
      progress: 0,
      dependencies: [],
      parentId: null,
      milestone: false,
      collapsed: false,
      priority: 'medium',
      resources: [],
      notes: '',
      baselineStart: null,
      baselineEnd: null,
      color: null,
    };

    let newTasks;
    if (selectedTaskId && selectedTask) {
      const insertIdx = tasks.indexOf(selectedTask) + 1;
      newTasks = [...tasks];
      newTasks.splice(insertIdx, 0, newTask);
    } else {
      newTasks = [...tasks, newTask];
    }
    pushTasks(newTasks);
    setSelectedTaskId(newTask.id);
  }, [tasks, selectedTaskId, selectedTask, nextTaskId, pushTasks]);

  const handleAddChildTask = useCallback(() => {
    if (!selectedTaskId || !selectedTask) return;
    const today = new Date().toISOString().slice(0, 10);
    const end = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
    const newTask = {
      id: nextTaskId(),
      name: 'Nueva subtarea',
      start: today,
      end,
      progress: 0,
      dependencies: [],
      parentId: selectedTaskId,
      milestone: false,
      collapsed: false,
      priority: 'medium',
      resources: [],
      notes: '',
      baselineStart: null,
      baselineEnd: null,
      color: null,
    };

    const insertIdx = tasks.indexOf(selectedTask) + 1;
    const newTasks = [...tasks];
    newTasks.splice(insertIdx, 0, newTask);

    if (selectedTask.collapsed) {
      const parentIdx = newTasks.findIndex((t) => t.id === selectedTaskId);
      newTasks[parentIdx] = { ...newTasks[parentIdx], collapsed: false };
    }

    pushTasks(newTasks);
    setSelectedTaskId(newTask.id);
  }, [tasks, selectedTaskId, selectedTask, nextTaskId, pushTasks]);

  const handleAddMilestone = useCallback(() => {
    const today = new Date().toISOString().slice(0, 10);
    const newTask = {
      id: nextTaskId(),
      name: 'Hito',
      start: today,
      end: today,
      progress: 0,
      dependencies: [],
      parentId: null,
      milestone: true,
      collapsed: false,
      priority: 'medium',
      resources: [],
      notes: '',
      baselineStart: null,
      baselineEnd: null,
      color: null,
    };

    let newTasks;
    if (selectedTaskId && selectedTask) {
      const insertIdx = tasks.indexOf(selectedTask) + 1;
      newTasks = [...tasks];
      newTasks.splice(insertIdx, 0, newTask);
    } else {
      newTasks = [...tasks, newTask];
    }
    pushTasks(newTasks);
    setSelectedTaskId(newTask.id);
  }, [tasks, selectedTaskId, selectedTask, nextTaskId, pushTasks]);

  const handleIndent = useCallback(() => {
    if (!selectedTaskId) return;
    const idx = tasks.findIndex((t) => t.id === selectedTaskId);
    if (idx <= 0) return;
    const prev = tasks[idx - 1];
    const newTasks = tasks.map((t) =>
      t.id === selectedTaskId ? { ...t, parentId: prev.id } : t
    );
    pushTasks(newTasks);
  }, [tasks, selectedTaskId, pushTasks]);

  const handleOutdent = useCallback(() => {
    if (!selectedTaskId || !selectedTask) return;
    if (!selectedTask.parentId) return;
    const parent = tasks.find((t) => t.id === selectedTask.parentId);
    const newParentId = parent ? parent.parentId : null;
    const newTasks = tasks.map((t) =>
      t.id === selectedTaskId ? { ...t, parentId: newParentId } : t
    );
    pushTasks(newTasks);
  }, [tasks, selectedTaskId, selectedTask, pushTasks]);

  const handleMoveUp = useCallback(() => {
    if (!selectedTaskId) return;
    const idx = tasks.findIndex((t) => t.id === selectedTaskId);
    if (idx <= 0) return;
    const newTasks = [...tasks];
    [newTasks[idx - 1], newTasks[idx]] = [newTasks[idx], newTasks[idx - 1]];
    pushTasks(newTasks);
  }, [tasks, selectedTaskId, pushTasks]);

  const handleMoveDown = useCallback(() => {
    if (!selectedTaskId) return;
    const idx = tasks.findIndex((t) => t.id === selectedTaskId);
    if (idx >= tasks.length - 1) return;
    const newTasks = [...tasks];
    [newTasks[idx], newTasks[idx + 1]] = [newTasks[idx + 1], newTasks[idx]];
    pushTasks(newTasks);
  }, [tasks, selectedTaskId, pushTasks]);

  const handleDeleteTask = useCallback(() => {
    if (!selectedTaskId) return;
    const descendantIds = getDescendantIds(selectedTaskId, tasks);
    const allIdsToDelete = new Set([selectedTaskId, ...descendantIds]);

    const newTasks = tasks
      .filter((t) => !allIdsToDelete.has(t.id))
      .map((t) => ({
        ...t,
        dependencies: (t.dependencies || []).filter((d) => !allIdsToDelete.has(d.taskId)),
      }));

    pushTasks(newTasks);
    setSelectedTaskId(null);
    setInfoPanelTask(null);
  }, [tasks, selectedTaskId, pushTasks]);

  const handleAutoSchedule = useCallback(() => {
    const scheduled = autoSchedule(tasks);
    pushTasks(scheduled);
  }, [tasks, pushTasks]);

  const handleSetBaseline = useCallback(() => {
    const newTasks = tasks.map((t) => ({
      ...t,
      baselineStart: t.start,
      baselineEnd: t.end,
    }));
    pushTasks(newTasks);
  }, [tasks, pushTasks]);

  const handleTaskUpdate = useCallback((taskId, updates) => {
    const newTasks = tasks.map((t) =>
      t.id === taskId ? { ...t, ...updates } : t
    );
    pushTasks(newTasks);
  }, [tasks, pushTasks]);

  const handleExportCSV = useCallback(() => {
    import('../utils/export').then(({ exportToCSV }) => {
      exportToCSV(tasks, gantt.name);
    });
  }, [tasks, gantt.name]);

  const handleExportJSON = useCallback(() => {
    import('../utils/export').then(({ exportToJSON }) => {
      exportToJSON(tasks, gantt.name);
    });
  }, [tasks, gantt.name]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;

      const meta = e.metaKey || e.ctrlKey;

      if (meta && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if (meta && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
        e.preventDefault();
        handleRedo();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        handleDeleteTask();
      } else if (e.key === 'Tab' && selectedTaskId) {
        e.preventDefault();
        if (e.shiftKey) {
          handleOutdent();
        } else {
          handleIndent();
        }
      } else if (meta && e.key === 'ArrowUp') {
        e.preventDefault();
        handleMoveUp();
      } else if (meta && e.key === 'ArrowDown') {
        e.preventDefault();
        handleMoveDown();
      } else if (meta && e.key === 'Enter') {
        e.preventDefault();
        if (selectedTask) {
          setInfoPanelTask(selectedTask);
        }
      } else if (e.key === 'Escape') {
        setInfoPanelTask(null);
      } else if (e.key === 'ArrowUp' && !meta) {
        e.preventDefault();
        const idx = tasks.findIndex((t) => t.id === selectedTaskId);
        if (idx > 0) {
          setSelectedTaskId(tasks[idx - 1].id);
        }
      } else if (e.key === 'ArrowDown' && !meta) {
        e.preventDefault();
        const idx = tasks.findIndex((t) => t.id === selectedTaskId);
        if (idx < tasks.length - 1) {
          setSelectedTaskId(tasks[idx + 1].id);
        }
      } else if (e.key === 'n' && meta) {
        e.preventDefault();
        handleAddTask();
      } else if (meta && e.key === 'f') {
        e.preventDefault();
        document.querySelector('[placeholder="Buscar&hellip;"]')?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    handleUndo, handleRedo, handleDeleteTask, handleIndent, handleOutdent,
    handleMoveUp, handleMoveDown, handleAddTask, selectedTaskId, selectedTask,
    tasks,
  ]);

  return (
    <div className="flex flex-col bg-white dark:bg-[#0D0D0D] border border-whisper dark:border-[#252525] rounded-xl overflow-hidden transition-colors duration-300" style={{ height: 'calc(100vh - 140px)' }}>
      <Toolbar
        selectedTaskId={selectedTaskId}
        viewMode={gantt.viewMode}
        onViewModeChange={handleViewModeChange}
        onAddChildTask={handleAddChildTask}
        onAddMilestone={handleAddMilestone}
        onIndent={handleIndent}
        onOutdent={handleOutdent}
        onMoveUp={handleMoveUp}
        onMoveDown={handleMoveDown}
        onDeleteTask={handleDeleteTask}
        onAutoSchedule={handleAutoSchedule}
        onSetBaseline={handleSetBaseline}
        onExportCSV={handleExportCSV}
        onExportJSON={handleExportJSON}
        onUndo={handleUndo}
        onRedo={handleRedo}
        canUndo={undoStack.length > 0}
        canRedo={redoStack.length > 0}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        criticalCount={criticalCount}
        totalDuration={criticalPath.totalDuration}
      />

      <div className="flex flex-1 overflow-hidden">
        <TaskTable
          tasks={displayTasks}
          selectedTaskId={selectedTaskId}
          onSelectTask={handleSelectTask}
          onDoubleClick={handleDoubleClick}
          onToggleCollapse={handleToggleCollapse}
          onAddTask={handleAddTask}
          scrollY={scrollY}
          onScrollY={setScrollY}
        />

        <Timeline
          tasks={displayTasks}
          viewMode={gantt.viewMode}
          criticalIds={criticalIds}
          onTaskClick={handleSelectTask}
          onTaskDoubleClick={handleDoubleClick}
          scrollY={scrollY}
          onScrollY={setScrollY}
        />

        {infoPanelTask && (
          <TaskInfoPanel
            key={infoPanelTask.id}
            task={infoPanelTask}
            tasks={tasks}
            onUpdate={handleTaskUpdate}
            onClose={() => setInfoPanelTask(null)}
          />
        )}
      </div>
    </div>
  );
}
