const STATUS_ORDER = ['todo', 'in-progress', 'done'];
const STORAGE_KEY = 'sprintdesk_tasks_v1';

const form = document.getElementById('task-form');
const titleInput = document.getElementById('task-title-input');
const prioritySelect = document.getElementById('task-priority-select');
const feedbackBar = document.getElementById('feedback-bar');
const totalCount = document.getElementById('total-count');

const columns = {
  todo: document.getElementById('col-todo'),
  'in-progress': document.getElementById('col-in-progress'),
  done: document.getElementById('col-done'),
};

const counts = {
  todo: document.getElementById('count-todo'),
  'in-progress': document.getElementById('count-in-progress'),
  done: document.getElementById('count-done'),
};

let tasks = [];

function setFeedback(message, kind = '') {
  feedbackBar.textContent = message;
  feedbackBar.className = `feedback ${kind}`.trim();
}

function clearElement(el) {
  while (el.firstChild) el.removeChild(el.firstChild);
}

function createTaskCard(task) {
  const card = document.createElement('article');
  card.className = `task-card status-${task.status}`;
  card.dataset.id = task.id;
  card.dataset.title = task.title;

  const titleEl = document.createElement('div');
  titleEl.className = 'task-title';
  titleEl.textContent = task.title;

  const meta = document.createElement('div');
  meta.className = 'task-meta';

  const prio = document.createElement('span');
  prio.className = `priority-badge prio-${task.priority}`;
  prio.textContent = task.priority;

  const actions = document.createElement('div');
  actions.className = 'card-actions';

  const idx = STATUS_ORDER.indexOf(task.status);
  if (idx > 0) {
    const leftBtn = document.createElement('button');
    leftBtn.type = 'button';
    leftBtn.className = 'btn-move-left';
    leftBtn.textContent = '<-';
    leftBtn.addEventListener('click', () => moveTask(task.id, STATUS_ORDER[idx - 1]));
    actions.appendChild(leftBtn);
  }
  if (idx < STATUS_ORDER.length - 1) {
    const rightBtn = document.createElement('button');
    rightBtn.type = 'button';
    rightBtn.className = 'btn-move-right';
    rightBtn.textContent = idx === 1 ? 'Done ->' : 'Start ->';
    rightBtn.addEventListener('click', () => moveTask(task.id, STATUS_ORDER[idx + 1]));
    actions.appendChild(rightBtn);
  }

  meta.appendChild(prio);
  meta.appendChild(actions);
  card.appendChild(titleEl);
  card.appendChild(meta);
  return card;
}

function renderBoard() {
  for (const status of STATUS_ORDER) {
    clearElement(columns[status]);
    const list = tasks.filter((t) => t.status === status);
    counts[status].textContent = String(list.length);
    for (const task of list) {
      columns[status].appendChild(createTaskCard(task));
    }
  }
  totalCount.textContent = `${tasks.length} Tasks`;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    // ignore storage quota error
  }
}

async function loadTasks() {
  const res = await fetch('/api/tasks');
  const data = await res.json();
  tasks = Array.isArray(data.tasks) ? data.tasks : [];
  renderBoard();
}

async function moveTask(id, nextStatus) {
  const res = await fetch(`/api/tasks/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: nextStatus }),
  });
  const data = await res.json();
  if (!res.ok) {
    setFeedback(data.error || 'Failed to move task.', 'error');
    return;
  }
  tasks = tasks.map((t) => (t.id === id ? data.task : t));
  renderBoard();
  setFeedback(`Moved "${data.task.title}" -> ${nextStatus.toUpperCase()} (persisted)`, 'ok');
}

form.addEventListener('submit', async (evt) => {
  evt.preventDefault();
  const title = titleInput.value.trim();
  const priority = prioritySelect.value;

  const res = await fetch('/api/tasks', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, priority }),
  });
  const data = await res.json();
  if (!res.ok) {
    setFeedback(`Blocked by Constitution #2: ${data.error}`, 'error');
    return;
  }
  tasks.unshift(data.task);
  titleInput.value = '';
  renderBoard();
  setFeedback(`Created "${data.task.title}" in To Do`, 'ok');
});

loadTasks();
