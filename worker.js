const FIREBASE_HOST = 'turnkey-scanner-pbpf3.firebaseapp.com';

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const target = `https://${FIREBASE_HOST}${url.pathname}${url.search}`;
    const headers = new Headers(request.headers);
    headers.delete('host');
    const init = { method: request.method, headers, redirect: 'manual' };
    if (!['GET', 'HEAD'].includes(request.method)) init.body = request.body;
    return fetch(target, init);
  },
};
