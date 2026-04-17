const express = require('express');
const fs = require('fs').promises;
const path = require('path');

const app = express();
const TASKS_FILE = path.join(__dirname, 'tasks.json');

async function readTasks() {
  const data = await fs.readFile(TASKS_FILE, 'utf8');
  return JSON.parse(data);
}

async function writeTasks(tasks) {
  await fs.writeFile(TASKS_FILE, JSON.stringify(tasks, null, 2));
}

app.use(express.json());
app.use(express.static('public'));

app.get('/api/tasks', async (req, res) => {
  try {
    res.json(await readTasks());
  } catch {
    res.status(500).json({ error: 'Failed to read tasks' });
  }
});

app.post('/api/tasks', async (req, res) => {
  const { name, subject, estimatedTime, dueBy } = req.body;
  if (!name) return res.status(400).json({ error: 'Name is required' });
  try {
    const tasks = await readTasks();
    const task = {
      id: crypto.randomUUID(),
      name,
      subject: subject || '',
      estimatedTime: estimatedTime || '',
      dueBy: dueBy || '',
      completed: false,
      createdAt: new Date().toISOString()
    };
    tasks.push(task);
    await writeTasks(tasks);
    res.status(201).json(task);
  } catch {
    res.status(500).json({ error: 'Failed to create task' });
  }
});

app.patch('/api/tasks/:id', async (req, res) => {
  try {
    const tasks = await readTasks();
    const task = tasks.find(t => t.id === req.params.id);
    if (!task) return res.status(404).json({ error: 'Task not found' });
    task.completed = !task.completed;
    await writeTasks(tasks);
    res.json(task);
  } catch {
    res.status(500).json({ error: 'Failed to update task' });
  }
});

// clear-all must be registered before /:id
app.delete('/api/tasks', async (req, res) => {
  try {
    await writeTasks([]);
    res.json({ message: 'All tasks deleted' });
  } catch {
    res.status(500).json({ error: 'Failed to clear tasks' });
  }
});

app.delete('/api/tasks/:id', async (req, res) => {
  try {
    const tasks = await readTasks();
    const index = tasks.findIndex(t => t.id === req.params.id);
    if (index === -1) return res.status(404).json({ error: 'Task not found' });
    tasks.splice(index, 1);
    await writeTasks(tasks);
    res.json({ message: 'Task deleted' });
  } catch {
    res.status(500).json({ error: 'Failed to delete task' });
  }
});

async function init() {
  try {
    await fs.access(TASKS_FILE);
  } catch {
    await writeTasks([]);
  }
  app.listen(3000, () => console.log('TaskTracker running at http://localhost:3000'));
}

init();
