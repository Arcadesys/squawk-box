const fs = require('fs').promises;
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const TODOS_FILE = path.join(__dirname, 'todos.json');

class TodoManager {
  async load() {
    try {
      const data = await fs.readFile(TODOS_FILE, 'utf8');
      return JSON.parse(data);
    } catch (err) {
      return { todos: [] };
    }
  }

  async save(data) {
    await fs.writeFile(TODOS_FILE, JSON.stringify(data, null, 2));
  }

  async add({ title, contact, action, when, context }) {
    const data = await this.load();
    const todo = {
      id: uuidv4(),
      title,
      contact: contact || null,
      action,
      when: when || null,
      context: context || '',
      status: 'pending',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    data.todos.push(todo);
    await this.save(data);
    return todo;
  }

  async list(status = null) {
    const data = await this.load();
    if (status) {
      return data.todos.filter(t => t.status === status);
    }
    return data.todos;
  }

  async get(id) {
    const data = await this.load();
    return data.todos.find(t => t.id === id);
  }

  async update(id, updates) {
    const data = await this.load();
    const todo = data.todos.find(t => t.id === id);
    if (!todo) return null;
    
    Object.assign(todo, updates, { updated_at: new Date().toISOString() });
    await this.save(data);
    return todo;
  }

  async delete(id) {
    const data = await this.load();
    const index = data.todos.findIndex(t => t.id === id);
    if (index === -1) return false;
    
    data.todos.splice(index, 1);
    await this.save(data);
    return true;
  }

  async markDone(id) {
    return this.update(id, { status: 'completed' });
  }
}

module.exports = new TodoManager();
