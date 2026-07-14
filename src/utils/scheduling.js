import { dateAddDays, countWorkingDays } from './calendar';

export function calculateEndDate(startStr, duration, workingDays) {
  if (duration <= 0) return startStr;
  const start = new Date(startStr + 'T00:00:00');
  let remaining = duration;
  const current = new Date(start);
  while (remaining > 0) {
    current.setDate(current.getDate() + 1);
    if (workingDays.includes(current.getDay() || 7)) {
      remaining--;
    }
  }
  return current.toISOString().slice(0, 10);
}

export function getPredecessorDate(task, pred, type) {
  const predStart = pred.start;
  const predEnd = pred.end;

  switch (type) {
    case 'FS':
      return dateAddDays(predEnd, 1);
    case 'FF':
      return predEnd;
    case 'SS':
      return predStart;
    case 'SF':
      return dateAddDays(predStart, -1);
    default:
      return dateAddDays(predEnd, 1);
  }
}

export function autoSchedule(tasks, workingDays = [1, 2, 3, 4, 5]) {
  const taskMap = new Map(tasks.map((t) => [t.id, t]));
  const scheduled = tasks.map((t) => ({ ...t, dependencies: Array.isArray(t.dependencies) ? [...t.dependencies] : [] }));
  let changed = true;
  let iterations = 0;
  const maxIterations = 100;

  while (changed && iterations < maxIterations) {
    changed = false;
    iterations++;

    for (const task of scheduled) {
      if (task.milestone) continue;
      if (!task.dependencies || task.dependencies.length === 0) continue;

      let earliestStart = task.start;

      for (const dep of task.dependencies) {
        const predTask = taskMap.get(dep.taskId);
        if (!predTask) continue;

        const predRefDate = getPredecessorDate(task, predTask, dep.type);

        if (dep.lag) {
          const adjustedDate = dateAddDays(predRefDate, dep.lag);
          if (adjustedDate > earliestStart) {
            earliestStart = adjustedDate;
          }
        } else {
          if (predRefDate > earliestStart) {
            earliestStart = predRefDate;
          }
        }
      }

      if (earliestStart > task.start) {
        task.start = earliestStart;
        const duration = countWorkingDays(task.start, task.end) || 1;
        task.end = calculateEndDate(earliestStart, duration, workingDays);
        changed = true;
      }
    }
  }

  return scheduled;
}

export function canAutoSchedule(taskId, tasks, taskMap) {
  const task = taskMap.get(taskId);
  if (!task || !task.dependencies || task.dependencies.length === 0) return true;

  for (const dep of task.dependencies) {
    const pred = taskMap.get(dep.taskId);
    if (!pred) return true;
    if (pred.start >= task.start && dep.type === 'FS') return false;
  }

  return true;
}

export function detectCircularDependency(taskId, depTaskId, tasks) {
  const visited = new Set();
  const stack = [depTaskId];

  while (stack.length > 0) {
    const current = stack.pop();
    if (current === taskId) return true;
    if (visited.has(current)) continue;
    visited.add(current);

    const task = tasks.find((t) => t.id === current);
    if (task && task.dependencies) {
      for (const dep of task.dependencies) {
        stack.push(dep.taskId);
      }
    }
  }

  return false;
}
