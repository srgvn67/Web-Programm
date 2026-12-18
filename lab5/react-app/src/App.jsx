import './style.css'
import { useState, useEffect } from 'react'

const URL = 'https://jsonplaceholder.typicode.com/todos'

// Сервер отдаёт названия на латыни, поэтому подставляем свои русские
const titles = [
  'Купить продукты', 'Сделать лабораторную работу', 'Позвонить маме',
  'Сходить в спортзал', 'Прочитать главу книги', 'Убраться в комнате',
  'Выучить конспект по математике', 'Оплатить интернет', 'Приготовить ужин',
  'Постирать вещи', 'Записаться к врачу', 'Подготовить доклад',
  'Погулять с собакой', 'Починить велосипед', 'Написать другу',
]

function App() {
  const [todos, setTodos] = useState([])   // список задач
  const [text, setText] = useState('')     // текст в поле ввода
  const [filter, setFilter] = useState('all') // all | active | done

  // при открытии страницы загружаем первые 15 задач с сервера
  useEffect(() => {
    fetch(URL + '?_limit=15')
      .then((res) => res.json())
      .then((data) =>
        setTodos(data.map((t, i) => ({ ...t, title: titles[i] })))
      )
  }, [])

  // добавить задачу (POST)
  function addTodo(e) {
    e.preventDefault()
    if (text === '') return
    fetch(URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: text, completed: false, userId: 1 }),
    })
      .then((res) => res.json())
      // сервер всегда возвращает id = 201, поэтому делаем свой id
      .then((newTodo) => setTodos([{ ...newTodo, id: Date.now() }, ...todos]))
    setText('')
  }

  // отметить выполненной / невыполненной (PATCH)
  function toggleTodo(todo) {
    fetch(URL + '/' + todo.id, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ completed: !todo.completed }),
    })
    // на сервере ничего не сохраняется, поэтому меняем список сами
    setTodos(todos.map((t) => (t.id === todo.id ? { ...t, completed: !t.completed } : t)))
  }

  // удалить задачу (DELETE)
  function deleteTodo(id) {
    fetch(URL + '/' + id, { method: 'DELETE' })
    setTodos(todos.filter((t) => t.id !== id))
  }

  // применяем фильтр
  const shown = todos.filter((t) => {
    if (filter === 'active') return !t.completed
    if (filter === 'done') return t.completed
    return true
  })

  return (
    <div className="app">
      <h1>Мои задачи</h1>

      <form onSubmit={addTodo}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Новая задача" />
        <button>Добавить</button>
      </form>

      <div className="filters">
        <button onClick={() => setFilter('all')}>Все</button>
        <button onClick={() => setFilter('active')}>Активные</button>
        <button onClick={() => setFilter('done')}>Выполненные</button>
      </div>

      <ul>
        {shown.map((todo) => (
          <li key={todo.id} className={todo.completed ? 'done' : ''}>
            <input type="checkbox" checked={todo.completed} onChange={() => toggleTodo(todo)} />
            <span>{todo.title}</span>
            <button onClick={() => deleteTodo(todo.id)}>✕</button>
          </li>
        ))}
      </ul>

      <p>Всего задач: {todos.length}, выполнено: {todos.filter((t) => t.completed).length}</p>
    </div>
  )
}

export default App
