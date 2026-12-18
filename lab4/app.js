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

Vue.createApp({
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
}).mount('#app');
