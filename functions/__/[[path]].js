// Cloudflare Pages Function: serves Firebase's auth helper pages
// (/__/auth/* and /__/firebase/*) from YOUR domain by proxying them.
// This keeps Google sign-in same-origin, which fixes
// "Unable to process request due to missing initial state" on mobile.
const FIREBASE_HOST = 'turnkey-scanner-pbpf3.firebaseapp.com';

export async function onRequest({ request }) {
  const url = new URL(request.url);
  const target = `https://${FIREBASE_HOST}${url.pathname}${url.search}`;
  const headers = new Headers(request.headers);
  headers.delete('host');
  const init = { method: request.method, headers, redirect: 'manual' };
  if (!['GET', 'HEAD'].includes(request.method)) init.body = request.body;
  return fetch(target, init);
}
