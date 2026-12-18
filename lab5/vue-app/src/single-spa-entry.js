import { h, createApp } from 'vue';
import singleSpaVue from 'single-spa-vue';
import App from './App.vue';

const lifecycles = singleSpaVue({
  createApp,
  appOptions: {
    el: '#mf-vue',
    render: () => h(App),
  },
});

export const { bootstrap, mount, unmount } = lifecycles;
