import { useCallback, useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import useGantts from '../hooks/useGantts';
import { loadGantt } from '../lib/storage';
import GanttView from '../components/GanttView';

export default function GanttDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { getById, update, gantts, loading } = useGantts();
  const [directGantt, setDirectGantt] = useState(null);
  const [directLoading, setDirectLoading] = useState(false);

  useEffect(() => {
    if (loading) return;
    const found = getById(id);
    if (!found) {
      setDirectLoading(true);
      loadGantt(id).then((g) => {
        setDirectGantt(g);
        setDirectLoading(false);
      });
    }
  }, [id, getById, loading]);

  const gantt = getById(id) || directGantt;

  if (loading || directLoading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="text-sm text-muted dark:text-[#90909A]">Cargando proyecto...</p>
      </div>
    );
  }

  if (!gantt) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="text-gray-500">Proyecto no encontrado.</p>
        <button
          onClick={() => navigate('/')}
          className="mt-4 text-indigo-600 hover:underline text-sm"
        >
          Volver al inicio
        </button>
      </div>
    );
  }

  return <GanttDetailContent gantt={gantt} update={update} />;
}

function GanttDetailContent({ gantt, update }) {
  const tasks = gantt.tasks || [];

  const handleUpdate = useCallback((projectId, updates) => {
    update(projectId, updates);
  }, [update]);

  return (
    <div className="max-w-full mx-auto px-4 py-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">{gantt.name}</h2>
          <p className="text-xs text-gray-400 mt-0.5">
            {tasks.length} tarea{tasks.length !== 1 ? 's' : ''} &middot; Vista: {gantt.viewMode}
          </p>
        </div>
      </div>

      <GanttView
        gantt={gantt}
        onUpdate={handleUpdate}
      />
    </div>
  );
}
