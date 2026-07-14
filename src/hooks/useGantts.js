import { useState, useEffect, useCallback } from 'react';
import { loadGantts, saveGantt, deleteGantt, createGantt as apiCreateGantt } from '../lib/storage';

export default function useGantts() {
  const [gantts, setGantts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadGantts().then((data) => {
      setGantts(data);
      setLoading(false);
    });
  }, []);

  const refresh = useCallback(async () => {
    const data = await loadGantts();
    setGantts(data);
  }, []);

  const create = useCallback(async (name) => {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const today = new Date().toISOString().slice(0, 10);
    const endDate = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);

    const newGantt = {
      id,
      name,
      createdAt: now,
      updatedAt: now,
      viewMode: 'Week',
      tasks: [
        {
          id: '1',
          name: 'Fase 1: Planificación',
          start: today,
          end: endDate,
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
        },
      ],
    };
    await apiCreateGantt(newGantt);
    setGantts((prev) => [...prev, newGantt]);
    return id;
  }, []);

  const rename = useCallback(async (id, name) => {
    const updatedAt = new Date().toISOString();
    await saveGantt({ id, name, updatedAt });
    setGantts((prev) =>
      prev.map((g) => (g.id === id ? { ...g, name, updatedAt } : g))
    );
  }, []);

  const remove = useCallback(async (id) => {
    await deleteGantt(id);
    setGantts((prev) => prev.filter((g) => g.id !== id));
  }, []);

  const getById = useCallback((id) => {
    return gantts.find((g) => g.id === id) || null;
  }, [gantts]);

  const update = useCallback(async (id, updates) => {
    const updatedAt = new Date().toISOString();
    await saveGantt({ id, ...updates, updatedAt });
    setGantts((prev) =>
      prev.map((g) =>
        g.id === id ? { ...g, ...updates, updatedAt } : g
      )
    );
  }, []);

  return { gantts, loading, create, rename, remove, getById, update, refresh };
}
