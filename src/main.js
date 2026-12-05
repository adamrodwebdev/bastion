/**
 * @file Entry point: starts the services, creates the Vue app and mounts it on #app.
 */

import { createApp } from 'vue';
import App from './App.vue';
import { services } from './services/index.js';
import { store, actions, t } from './store.js';
import './styles/main.css';

// Build target on the root element: portal-specific layout rules (see main.css).
document.documentElement.dataset.target = typeof __TARGET__ === 'string' ? __TARGET__ : 'web';

// Playgama first starts its SDK and loads the saves from it, before the game loads or
// paints anything (its required startup order); then the player's language is loaded
// (one small file), then the app starts. Elsewhere preparePortal does nothing.
const ready = services.preparePortal().catch(() => {});

// Parchment, wood, iron and cloth are painted (in a worker) while the language loads.
// The first screen waits for them a little, never long, so they do not pop in just
// after it appears.
const textures = ready.then(() => services.textures.paint());
const texturesOrTimeout = () => Promise.race([textures, new Promise((resolve) => setTimeout(resolve, 150))]);

// The portal's loading bar (Playgama) follows these steps; game_ready ends it once the
// first screen is mounted and can be played (connectPortal).
ready
  .then(() => services.ads.loadingProgress(40))
  .then(() => services.bootstrap())
  .then(() => services.ads.loadingProgress(70))
  .then(texturesOrTimeout)
  .then(() => {
    services.ads.loadingProgress(90);
    actions.init();
    const app = createApp(App);
    app.config.globalProperties.$t = t;
    app.config.globalProperties.$store = store;
    app.config.globalProperties.$actions = actions;
    app.mount('#app');
    // The static SEO text below the app is for crawlers and no-JS visitors: hide it once the game runs.
    document.documentElement.classList.add('app-ready');
    // Portal SDK (CrazyGames / Poki: loaded after the first paint; Playgama: already
    // started), then its pause state, followed by the game screens.
    services
      .connectPortal()
      .then((ads) => {
        store.portalPaused = ads.portalPaused;
        ads.on('portalPause', (paused) => (store.portalPaused = paused));
      })
      .catch(() => {});
  });
