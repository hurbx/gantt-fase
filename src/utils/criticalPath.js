import { daysBetween } from './calendar';

export function calculateCriticalPath(tasks) {
  if (!tasks.length) return { criticalIds: new Set(), totalDuration: 0 };

  const taskMap = new Map(tasks.map((t) => [t.id, t]));

  const forwardPass = new Map();
  const visited = new Set();

  function calculateEarlyTimes(taskId) {
    if (visited.has(taskId)) return forwardPass.get(taskId).earlyFinish;
    visited.add(taskId);

    const task = taskMap.get(taskId);
    if (!task) return 0;

    let earlyStart = new Date(task.start + 'T00:00:00');

    if (task.dependencies && task.dependencies.length > 0) {
      let maxEarlyFinish = 0;
      for (const dep of task.dependencies) {
        const predFinish = calculateEarlyTimes(dep.taskId);
        const adjustedFinish = dep.lag
          ? predFinish + dep.lag * 86400000
          : predFinish;
        if (adjustedFinish > maxEarlyFinish) {
          maxEarlyFinish = adjustedFinish;
        }
      }
      if (maxEarlyFinish > earlyStart.getTime()) {
        earlyStart = new Date(maxEarlyFinish);
      }
    }

    const duration = task.milestone
      ? 0
      : Math.max(1, daysBetween(task.start, task.end));
    const earlyFinish = new Date(earlyStart);
    earlyFinish.setDate(earlyFinish.getDate() + duration);

    forwardPass.set(taskId, {
      earlyStart: earlyStart.getTime(),
      earlyFinish: earlyFinish.getTime(),
    });

    return earlyFinish.getTime();
  }

  const leafTasks = tasks.filter((t) => {
    const isDepOf = tasks.some((other) =>
      other.dependencies &&
      other.dependencies.some((d) => d.taskId === t.id)
    );
    return !isDepOf;
  });

  let projectEndTime = 0;
  const endDates = [];

  leafTasks.forEach((t) => {
    const finish = calculateEarlyTimes(t.id);
    endDates.push(finish);
    if (finish > projectEndTime) {
      projectEndTime = finish;
    }
  });

  tasks.forEach((t) => {
    if (!visited.has(t.id)) {
      calculateEarlyTimes(t.id);
    }
  });

  const criticalIds = new Set();

  function markCritical(taskId, lateFinish) {
    const task = taskMap.get(taskId);
    if (!task) return;

    const fwd = forwardPass.get(taskId);
    if (!fwd) return;

    const slack = lateFinish - fwd.earlyFinish;

    if (Math.abs(slack) <= 86400000) {
      criticalIds.add(taskId);

      if (task.dependencies && task.dependencies.length > 0) {
        for (const dep of task.dependencies) {
          markCritical(dep.taskId, fwd.earlyStart);
        }
      }
    }
  }

  if (projectEndTime > 0) {
    leafTasks.forEach((t) => {
      markCritical(t.id, projectEndTime);
    });
  }

  const totalDuration = projectEndTime > 0
    ? Math.ceil((projectEndTime - new Date(tasks[0].start + 'T00:00:00').getTime()) / 86400000)
    : 0;

  return {
    criticalIds,
    totalDuration,
    projectEnd: projectEndTime
      ? new Date(projectEndTime).toISOString().slice(0, 10)
      : null,
  };
}
