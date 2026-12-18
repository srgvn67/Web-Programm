import {
  registerApplication,
  start,
  navigateToUrl,
  addErrorHandler,
  getAppStatus,
  LOAD_ERROR,
} from 'single-spa';
import './style.css';

// Чтобы добавить микрофронтенд, достаточно новой записи здесь и ссылки в меню.
const microfrontends = [
  {
    name: 'react-app',
    route: '/react',
    url: import.meta.env.VITE_REACT_URL || 'http://localhost:3001/react-app.js',
  },
  {
    name: 'vue-app',
    route: '/vue',
    url: import.meta.env.VITE_VUE_URL || 'http://localhost:3002/vue-app.js',
  },
];

// /react и /react/... подходят, /reactive — нет
const matches = (route, path) => path === route || path.startsWith(route + '/');

for (const mf of microfrontends) {
  registerApplication({
    name: mf.name,
    // код загружается только при первом переходе на маршрут
    app: () => import(/* @vite-ignore */ mf.url),
    activeWhen: (location) => matches(mf.route, location.pathname),
  });
}

const status = document.getElementById('status');

addErrorHandler((error) => {
  console.error(error);
  const failed = getAppStatus(error.appOrParcelName) === LOAD_ERROR;
  status.textContent = failed
    ? `Не удалось загрузить «${error.appOrParcelName}». Проверьте, что он запущен, и обновите страницу.`
    : `Ошибка в микрофронтенде «${error.appOrParcelName}».`;
  status.hidden = false;
});

// Переходы по меню без перезагрузки страницы
document.getElementById('menu').addEventListener('click', (event) => {
  const link = event.target.closest('a');
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  navigateToUrl(link.getAttribute('href'));
});

// Собственные страницы оркестратора и подсветка пункта меню
function renderShell() {
  const path = window.location.pathname;
  const current = microfrontends.find((mf) => matches(mf.route, path));

  status.hidden = true;
  document.getElementById('home').hidden = path !== '/';
  document.getElementById('not-found').hidden = path === '/' || Boolean(current);

  for (const link of document.querySelectorAll('#menu a')) {
    const active = link.getAttribute('href') === (current ? current.route : path);
    link.classList.toggle('active', active);
  }
}

window.addEventListener('single-spa:before-routing-event', renderShell);
renderShell();
start({ urlRerouteOnly: true });
