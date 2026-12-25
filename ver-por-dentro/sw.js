// Guarda as páginas já abertas para funcionarem sem internet. Página: primeiro a rede, para nunca ficar velha. Arquivo com impressão digital no nome: primeiro o guardado.
const NOME = 'vpd-1', LIMITE = 360, ESPERA = 4000
const casa = self.registration.scope, interessa = (u) => u.startsWith(casa)
const sem = (u) => u.split(/[?#]/)[0]
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('vpd-') && k !== NOME) await caches.delete(k); await self.clients.claim() })()))
const poe = async (u, r) => { if (r.ok && r.type === 'basic' && !r.redirected) await (await caches.open(NOME)).put(sem(u), r.clone()); return r }
self.addEventListener('message', (e) => e.waitUntil((async () => {
  const c = await caches.open(NOME); await Promise.allSettled([casa, ...(e.data?.guardar ?? [])].filter(interessa).map(async (u) => { if (!(await c.match(sem(u)))) await poe(u, await fetch(u)) }))
  const k = await c.keys(); for (const x of k.slice(0, Math.max(0, k.length - LIMITE))) if (/\/assets\//.test(x.url)) await c.delete(x) // versões antigas saem primeiro
})()))
self.addEventListener('fetch', (e) => {
  const q = e.request, u = q.url; if (q.method !== 'GET' || !interessa(u)) return
  const guardado = async () => (await caches.open(NOME)).match(sem(u))
  if (q.mode === 'navigate') e.respondWith((async () => {
    const rede = fetch(q).then((r) => poe(u, r)), tarde = new Promise((ok) => setTimeout(ok, ESPERA)); rede.catch(() => {})
    try { const r = await Promise.race([rede, tarde]); if (r) return r } catch { /* sem rede */ }
    return (await guardado()) ?? rede.catch(async () => (await (await caches.open(NOME)).match(casa)) ?? Response.error())
  })())
  else if (/\/assets\//.test(u)) e.respondWith(guardado().then((r) => r ?? fetch(q).then((r) => poe(u, r))))
  else e.respondWith(guardado().then((r) => { const rede = fetch(q).then((x) => poe(u, x)); if (r) { e.waitUntil(rede.catch(() => {})); return r } return rede }))
})
