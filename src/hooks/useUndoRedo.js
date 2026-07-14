import { useState, useCallback, useEffect, useRef } from 'react';
import { loadHistory, saveHistory } from '../lib/storage';

export default function useUndoRedo(projectId, tasks, setTasks) {
  const [history, setHistory] = useState({ past: [], future: [] });
  const ignoreNextRef = useRef(false);
  const loadedRef = useRef(false);

  useEffect(() => {
    loadHistory(projectId).then((h) => {
      setHistory(h);
      loadedRef.current = true;
    });
  }, [projectId]);

  useEffect(() => {
    if (!loadedRef.current) return;
    saveHistory(projectId, history);
  }, [history, projectId]);

  const pushState = useCallback(() => {
    if (ignoreNextRef.current) {
      ignoreNextRef.current = false;
      return;
    }
    setHistory((prev) => ({
      past: [...prev.past.slice(-49), JSON.parse(JSON.stringify(tasks))],
      future: [],
    }));
  }, [tasks]);

  const undo = useCallback(() => {
    setHistory((prev) => {
      if (prev.past.length === 0) return prev;
      const past = [...prev.past];
      const previous = past.pop();
      ignoreNextRef.current = true;
      setTasks(previous);
      return {
        past,
        future: [JSON.parse(JSON.stringify(tasks)), ...prev.future],
      };
    });
  }, [tasks, setTasks]);

  const redo = useCallback(() => {
    setHistory((prev) => {
      if (prev.future.length === 0) return prev;
      const future = [...prev.future];
      const next = future.shift();
      ignoreNextRef.current = true;
      setTasks(next);
      return {
        past: [...prev.past, JSON.parse(JSON.stringify(tasks))],
        future,
      };
    });
  }, [tasks, setTasks]);

  return { pushState, undo, redo, canUndo: history.past.length > 0, canRedo: history.future.length > 0 };
}
