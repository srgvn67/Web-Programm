import React from 'react';
import ReactDOMClient from 'react-dom/client';
import singleSpaReact from 'single-spa-react';
import App from './App.jsx';

const lifecycles = singleSpaReact({
  React,
  ReactDOMClient,
  rootComponent: App,
  domElementGetter: () => document.getElementById('mf-react'),
  errorBoundary: () => <p>Ошибка в React-приложении</p>,
});

export const { bootstrap, mount, unmount } = lifecycles;
