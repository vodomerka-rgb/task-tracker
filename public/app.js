const form = document.getElementById('task-form');
const tbody = document.getElementById('task-tbody');
const progressFill = document.getElementById('progress-fill');
const progressLabel = document.getElementById('progress-label');
const clearAllBtn = document.getElementById('clear-all');
const thead = document.querySelector('thead');

let currentSort = { col: null, dir: 'asc' };

function naturalCompare(a, b) {
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
}

function sortTasks(tasks) {
  const { col, dir } = currentSort;
  if (!col) return tasks;
  const flip = dir === 'desc' ? -1 : 1;

  // Compare primary sort values; empty string always sorts last regardless of direction.
  function cmpPrimary(av, bv) {
    if (!av && !bv) return 0;
    if (!av) return 1;
    if (!bv) return -1;
    return naturalCompare(av, bv) * flip;
  }

  // Compare ISO date strings; empty always last, always ascending (tie-break).
  function cmpDate(av, bv) {
    if (!av && !bv) return 0;
    if (!av) return 1;
    if (!bv) return -1;
    return av < bv ? -1 : av > bv ? 1 : 0;
  }

  return [...tasks].sort((a, b) => {
    let p;
    if (col === 'subject') {
      p = cmpPrimary(a.subject, b.subject);
      if (p !== 0) return p;
      p = cmpDate(a.dueBy, b.dueBy);
      if (p !== 0) return p;
      return naturalCompare(a.name, b.name);
    }
    if (col === 'dueBy') {
      if (!a.dueBy && !b.dueBy) return naturalCompare(a.name, b.name);
      if (!a.dueBy) return 1;
      if (!b.dueBy) return -1;
      p = (a.dueBy < b.dueBy ? -1 : a.dueBy > b.dueBy ? 1 : 0) * flip;
      if (p !== 0) return p;
      return naturalCompare(a.name, b.name);
    }
    if (col === 'estimatedTime') {
      p = cmpPrimary(a.estimatedTime, b.estimatedTime);
      if (p !== 0) return p;
      p = cmpDate(a.dueBy, b.dueBy);
      if (p !== 0) return p;
      return naturalCompare(a.name, b.name);
    }
    return 0;
  });
}

function updateSortHeaders() {
  document.querySelectorAll('th[data-sort]').forEach(th => {
    th.classList.remove('sort-asc', 'sort-desc');
    if (th.dataset.sort === currentSort.col) {
      th.classList.add(currentSort.dir === 'asc' ? 'sort-asc' : 'sort-desc');
    }
  });
}

async function loadTasks() {
  const res = await fetch('/api/tasks');
  const tasks = await res.json();
  renderTable(sortTasks(tasks));
  updateProgressBar(tasks);
}

function renderTable(tasks) {
  tbody.innerHTML = '';
  if (tasks.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="empty-state">No tasks yet. Add one above.</td></tr>';
    return;
  }
  for (const task of tasks) {
    const tr = document.createElement('tr');
    if (task.completed) tr.classList.add('completed');
    tr.innerHTML = `
      <td>${escapeHtml(task.name)}</td>
      <td>${escapeHtml(task.subject || '—')}</td>
      <td>${escapeHtml(task.estimatedTime || '—')}</td>
      <td>${escapeHtml(task.dueBy || '—')}</td>
      <td><span class="status-badge ${task.completed ? 'completed' : 'pending'}">${task.completed ? 'Completed' : 'Pending'}</span></td>
      <td class="actions">
        <button class="btn-sm" data-id="${task.id}" data-action="toggle">${task.completed ? 'Undo' : 'Complete'}</button>
        <button class="btn-sm btn-danger" data-id="${task.id}" data-action="delete">Delete</button>
      </td>
    `;
    tbody.appendChild(tr);
  }
}

function updateProgressBar(tasks) {
  const total = tasks.length;
  const done = tasks.filter(t => t.completed).length;
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  progressFill.style.width = `${pct}%`;
  progressLabel.textContent = `${done} / ${total} tasks completed — ${pct}%`;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

thead.addEventListener('click', (e) => {
  const th = e.target.closest('th[data-sort]');
  if (!th) return;
  const col = th.dataset.sort;
  currentSort = {
    col,
    dir: currentSort.col === col && currentSort.dir === 'asc' ? 'desc' : 'asc'
  };
  updateSortHeaders();
  loadTasks();
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  const res = await fetch('/api/tasks', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (res.ok) {
    form.reset();
    await loadTasks();
  }
});

tbody.addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-id]');
  if (!btn) return;
  const { id, action } = btn.dataset;
  if (action === 'toggle') {
    await fetch(`/api/tasks/${id}`, { method: 'PATCH' });
  } else if (action === 'delete') {
    await fetch(`/api/tasks/${id}`, { method: 'DELETE' });
  }
  await loadTasks();
});

clearAllBtn.addEventListener('click', async () => {
  if (!confirm('Delete all tasks? This cannot be undone.')) return;
  await fetch('/api/tasks', { method: 'DELETE' });
  await loadTasks();
});

loadTasks();
