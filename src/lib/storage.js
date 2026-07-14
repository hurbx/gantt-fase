import { getToken } from '../context/AuthContext';

const API = '/api/projects';

async function request(url, options = {}) {
  const token = getToken();
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(url, { ...options, headers });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Error ${res.status}`);
  }
  return res.json();
}

export async function loadGantts() {
  try {
    return await request(API);
  } catch {
    return [];
  }
}

export async function loadGantt(id) {
  try {
    return await request(`${API}/${id}`);
  } catch {
    return null;
  }
}

export async function saveGantt(gantt) {
  await request(`${API}/${gantt.id}`, {
    method: 'PUT',
    body: JSON.stringify(gantt),
  });
}

export async function createGantt(gantt) {
  await request(API, {
    method: 'POST',
    body: JSON.stringify(gantt),
  });
}

export async function deleteGantt(id) {
  await request(`${API}/${id}`, { method: 'DELETE' });
}

export async function loadHistory(projectId) {
  try {
    return await request(`${API}/${projectId}/history`);
  } catch {
    return { past: [], future: [] };
  }
}

export async function saveHistory(projectId, history) {
  await request(`${API}/${projectId}/history`, {
    method: 'PUT',
    body: JSON.stringify(history),
  });
}
