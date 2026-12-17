var url = 'https://jsonplaceholder.typicode.com/todos';
var list = document.getElementById('list');
var message = document.getElementById('message');
var input = document.getElementById('text');

// отправка ajax запроса
function sendRequest(method, address, data, callback) {
  var xhr = new XMLHttpRequest();
  xhr.open(method, address);
  xhr.setRequestHeader('Content-Type', 'application/json');

  xhr.onload = function () {
    if (xhr.status === 200 || xhr.status === 201) {
      message.textContent = '';
      callback(JSON.parse(xhr.responseText));
    } else {
      message.textContent = 'Ошибка: ' + xhr.status;
    }
  };

  xhr.onerror = function () {
    message.textContent = 'Нет соединения';
  };

  xhr.send(data ? JSON.stringify(data) : null);
}

// добавление одного дела на страницу
function addItem(todo) {
  var li = document.createElement('li');
  var span = document.createElement('span');
  var button = document.createElement('button');

  span.textContent = todo.title;
  button.textContent = 'Удалить';

  button.onclick = function () {
    sendRequest('DELETE', url + '/' + todo.id, null, function () {
      li.remove();
    });
  };

  li.appendChild(span);
  li.appendChild(button);
  list.appendChild(li);
}

document.getElementById('form').onsubmit = function (event) {
  event.preventDefault();
  var title = input.value.trim();
  if (title === '') {
    return;
  }

  sendRequest('POST', url, { title: title, completed: false }, function (todo) {
    addItem(todo);
    input.value = '';
  });
};

// загрузка первых 10 дел
sendRequest('GET', url + '?_limit=10', null, function (todos) {
  todos.forEach(addItem);
});
