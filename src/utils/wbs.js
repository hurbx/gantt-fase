export function calculateWbs(tasks) {
  const rootTasks = tasks.filter((t) => !t.parentId).sort((a, b) => {
    const aIdx = tasks.indexOf(a);
    const bIdx = tasks.indexOf(b);
    return aIdx - bIdx;
  });

  const wbsMap = new Map();
  let counter = 1;

  function assignWbs(taskId, prefix) {
    const children = tasks.filter((t) => t.parentId === taskId).sort((a, b) => {
      const aIdx = tasks.indexOf(a);
      const bIdx = tasks.indexOf(b);
      return aIdx - bIdx;
    });

    let childCounter = 1;
    for (const child of children) {
      const wbs = prefix ? `${prefix}.${childCounter}` : `${childCounter}`;
      wbsMap.set(child.id, wbs);
      assignWbs(child.id, wbs);
      childCounter++;
    }
  }

  for (const root of rootTasks) {
    const wbs = `${counter}`;
    wbsMap.set(root.id, wbs);
    assignWbs(root.id, wbs);
    counter++;
  }

  return wbsMap;
}

export function flattenTree(tasks) {
  const result = [];
  const taskMap = new Map(tasks.map((t) => [t.id, t]));

  function walk(taskId, level) {
    const children = tasks.filter((t) => t.parentId === taskId).sort((a, b) => {
      const aIdx = tasks.indexOf(a);
      const bIdx = tasks.indexOf(b);
      return aIdx - bIdx;
    });

    for (const child of children) {
      result.push({ ...child, _level: level, _collapsed: child.collapsed || false });
      const parentDef = taskMap.get(child.parentId);
      const isCollapsed = parentDef && parentDef.collapsed;
      if (!isCollapsed && !child.collapsed) {
        walk(child.id, level + 1);
      }
    }
  }

  for (const task of tasks) {
    if (!task.parentId) {
      result.push({ ...task, _level: 0, _collapsed: task.collapsed || false });
      if (!task.collapsed) {
        walk(task.id, 1);
      }
    }
  }

  return result;
}

export function getDescendantIds(taskId, tasks) {
  const ids = new Set();
  const stack = [taskId];
  while (stack.length) {
    const current = stack.pop();
    const children = tasks.filter((t) => t.parentId === current);
    for (const child of children) {
      ids.add(child.id);
      stack.push(child.id);
    }
  }
  return ids;
}
