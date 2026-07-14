import { flattenTree } from './wbs';
import { calculateWbs } from './wbs';

export function exportToCSV(tasks, projectName) {
  const flat = flattenTree(tasks);
  const wbsMap = calculateWbs(tasks);

  const headers = [
    'WBS', 'ID', 'Nombre', 'Inicio', 'Fin', 'Duración (días)',
    'Progreso %', 'Dependencias', 'Hito', 'Nivel', 'Recursos'
  ];

  const rows = flat.map((task) => {
    const start = task.start || '';
    const end = task.end || '';
    const duration = task.milestone ? 0 :
      Math.ceil((new Date(end + 'T00:00:00') - new Date(start + 'T00:00:00')) / 86400000);

    const deps = Array.isArray(task.dependencies)
      ? task.dependencies.map((d) => `${d.taskId}(${d.type}${d.lag ? '+' + d.lag : ''})`).join(';')
      : (task.dependencies || '');

    const resources = Array.isArray(task.resources)
      ? task.resources.join(', ')
      : (task.resources || '');

    return [
      wbsMap.get(task.id) || task.id,
      task.id,
      `"${task.name.replace(/"/g, '""')}"`,
      start,
      end,
      duration,
      task.progress || 0,
      `"${deps}"`,
      task.milestone ? 'Sí' : 'No',
      task._level || 0,
      `"${resources}"`
    ].join(',');
  });

  const csv = [headers.join(','), ...rows].join('\n');
  const BOM = '\uFEFF';
  const blob = new Blob([BOM + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${(projectName || 'proyecto').replace(/\s+/g, '_')}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportToJSON(tasks, projectName) {
  const blob = new Blob([JSON.stringify(tasks, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${(projectName || 'proyecto').replace(/\s+/g, '_')}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
