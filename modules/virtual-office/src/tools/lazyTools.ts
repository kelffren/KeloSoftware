// Code-split loaders for the heavy floating tools. Each one becomes its own chunk, fetched on first open.
export const loadTelevision = () => import('../keloTv/KeloTv').then(m => m.KeloTv);
export const loadRadio = () => import('../radio/RadioWindow').then(m => m.RadioWindow);
export const loadWebBrowser = () => import('../webBrowser/WebBrowserWindow').then(m => m.WebBrowserWindow);
