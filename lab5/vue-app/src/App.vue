<template>
  <div class="todo-app">
    <h1>Список задач</h1>
    <p>Лабораторная работа №4: Vue и JSONPlaceholder</p>

    <form @submit.prevent="addTodo">
      <input v-model.trim="newTitle" placeholder="Что нужно сделать?">
      <button type="submit" :disabled="!newTitle || saving">Добавить</button>
    </form>

    <div class="filters">
      <button v-for="f in filters" :key="f.value" :class="{ active: filter === f.value }" @click="filter = f.value">
        {{ f.label }}
      </button>
    </div>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-if="loading">Загрузка…</p>
    <button v-else-if="!loaded" @click="loadTodos">Повторить загрузку</button>

    <template v-else>
      <p v-if="!filteredTodos.length">Задач нет.</p>
      <ul>
        <li v-for="todo in filteredTodos" :key="todo.id">
          <label :class="{ done: todo.completed }">
            <input type="checkbox" :checked="todo.completed" @change="toggleTodo(todo, $event)">
            {{ todo.title }}
          </label>
          <button class="danger" @click="removeTodo(todo)">Удалить</button>
        </li>
      </ul>
      <p>Осталось выполнить: {{ activeCount }} из {{ todos.length }}</p>
    </template>
  </div>
</template>

<script>
const API = 'https://jsonplaceholder.typicode.com/todos';

// Сервер хранит названия на псевдолатыни, поэтому подставляем русские по id
const TITLES = [
  'Купить продукты', 'Сделать лабораторную по веб-программированию', 'Позвонить родителям',
  'Прочитать главу учебника', 'Убраться в комнате', 'Оплатить интернет',
  'Подготовиться к экзамену', 'Сходить на тренировку', 'Отправить отчёт преподавателю',
  'Приготовить ужин', 'Полить цветы', 'Записаться к врачу',
  'Повторить JavaScript', 'Разобрать почту', 'Постирать вещи',
  'Вернуть книгу в библиотеку', 'Купить тетради', 'Сделать резервную копию файлов',
  'Выгулять собаку', 'Составить план на неделю'
];

async function request(url, method = 'GET', data) {
  const options = { method };
  if (data) {
    options.headers = { 'Content-Type': 'application/json; charset=UTF-8' };
    options.body = JSON.stringify(data);
  }
  const response = await fetch(url, options);
  if (!response.ok) throw new Error('Ошибка HTTP ' + response.status);
  return response.json();
}

export default {
  data() {
    return {
      todos: [],
      newTitle: '',
      filter: 'all',
      filters: [
        { value: 'all', label: 'Все' },
        { value: 'active', label: 'Активные' },
        { value: 'done', label: 'Выполненные' }
      ],
      loading: false,
      loaded: false,
      saving: false,
      error: '',
      nextId: 201
    };
  },
  computed: {
    filteredTodos() {
      if (this.filter === 'active') return this.todos.filter(t => !t.completed);
      if (this.filter === 'done') return this.todos.filter(t => t.completed);
      return this.todos;
    },
    activeCount() {
      return this.todos.filter(t => !t.completed).length;
    }
  },
  methods: {
    async loadTodos() {
      this.loading = true;
      this.error = '';
      try {
        const data = await request(API + '?_limit=20');
        this.todos = data.map((t, i) => ({ ...t, title: TITLES[i] }));
        this.loaded = true;
      } catch (e) {
        this.error = 'Не удалось загрузить задачи. Проверьте интернет.';
      } finally {
        this.loading = false;
      }
    },
    async addTodo() {
      if (!this.newTitle || this.saving) return;
      this.saving = true;
      this.error = '';
      const todo = { title: this.newTitle, completed: false, userId: 1 };
      try {
        await request(API, 'POST', todo);
        // Сервер не сохраняет запись, поэтому добавляем её в список сами
        this.todos.unshift({ ...todo, id: this.nextId++, local: true });
        this.newTitle = '';
        this.filter = 'all';
      } catch (e) {
        this.error = 'Не удалось добавить задачу.';
      } finally {
        this.saving = false;
      }
    },
    async toggleTodo(todo, event) {
      const completed = event.target.checked;
      this.error = '';
      todo.completed = completed;
      try {
        if (!todo.local) await request(`${API}/${todo.id}`, 'PATCH', { completed });
      } catch (e) {
        todo.completed = !completed;
        this.error = 'Не удалось изменить задачу.';
      }
    },
    async removeTodo(todo) {
      this.error = '';
      try {
        if (!todo.local) await request(`${API}/${todo.id}`, 'DELETE');
        this.todos = this.todos.filter(t => t.id !== todo.id);
      } catch (e) {
        this.error = 'Не удалось удалить задачу.';
      }
    }
  },
  mounted() {
    this.loadTodos();
  }
};
</script>

<!-- Стили лаб. №4, изолированы в корне .todo-app (глобальные body и * убраны) -->
<style>
.todo-app { font-family: system-ui, sans-serif; color: #1f2937; background: #f3f4f6; max-width: 600px; margin: 0 auto; padding: 16px; box-sizing: border-box; }
.todo-app * { box-sizing: border-box; }
.todo-app form, .todo-app .filters { display: flex; gap: 8px; margin-bottom: 12px; }
.todo-app form input { flex: 1; padding: 8px; border: 1px solid #d1d5db; border-radius: 6px; font: inherit; }
.todo-app button { padding: 6px 12px; border: 0; border-radius: 6px; background: #42b883; color: #fff; cursor: pointer; }
.todo-app button:disabled { opacity: .5; cursor: default; }
.todo-app .filters button { background: #9ca3af; }
.todo-app .filters button.active { background: #35495e; }
.todo-app button.danger { background: #dc2626; }
.todo-app ul { list-style: none; padding: 0; }
.todo-app li { display: flex; justify-content: space-between; align-items: center; gap: 8px; background: #fff; padding: 10px; border-radius: 8px; margin-bottom: 8px; }
.todo-app .done { text-decoration: line-through; color: #6b7280; }
.todo-app .error { color: #dc2626; }
</style>
