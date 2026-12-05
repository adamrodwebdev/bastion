/** Build target set by vite.config.js (`define`): 'web', 'crazygames', 'poki' or 'playgama'. */
declare const __TARGET__: string;

/** The game's version from package.json, set by vite.config.js (`define`). */
declare const __APP_VERSION__: string;

/** Vue single-file components, compiled by Vite. */
declare module '*.vue' {
  const component: import('vue').Component;
  export default component;
}
