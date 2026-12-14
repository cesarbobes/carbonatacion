// Guarda la app entera en el móvil para que funcione sin internet. El motor (Python y OpenCV, lo que pesa)
// va aparte: al actualizar la app no se vuelve a descargar si no ha cambiado.
const GRUPOS = {"motor":{"version":"0fd8c09abb26","ficheros":["motor/cffi-2.0.0-cp314-cp314-pyemscripten_2026_0_wasm32.whl","motor/charset_normalizer-3.4.7-py3-none-any.whl","motor/numpy-2.4.6-cp314-cp314-pyemscripten_2026_0_wasm32.whl","motor/opencv_python-4.11.0.86-cp314-cp314-pyemscripten_2026_0_wasm32.whl","motor/pillow-12.2.0-cp314-cp314-pyemscripten_2026_0_wasm32.whl","motor/pillow_heif-1.3.0-cp314-cp314-pyemscripten_2026_0_wasm32.whl","motor/pycparser-3.0-py3-none-any.whl","motor/pyodide-lock.json","motor/pyodide.asm.mjs","motor/pyodide.asm.wasm","motor/pyodide.mjs","motor/python_stdlib.zip","motor/reportlab-5.1.3-py3-none-any.whl"]},"app":{"version":"b2c027df5131","ficheros":["apple-touch-icon.png","assets/index-BP8GztG5.css","assets/index-BQEwuwmL.js","assets/instrument-sans-latin-ext-wght-normal-B5bTHO_g.woff2","assets/instrument-sans-latin-wght-normal-BbzFLZTg.woff2","assets/motor.worker-Bkpd_4cJ.js","codigo.zip","favicon.svg","icono-192.png","icono-512.png","index.html","manifest.json"]}}
const cajas = Object.entries(GRUPOS).map(([g, { version, ficheros }]) => ({ nombre: `carbonatacion-${g}-${version}`, ficheros }))

self.addEventListener('install', (e) => e.waitUntil((async () => {
  for (const { nombre, ficheros } of cajas) {
    if (await caches.has(nombre)) {
      const ya = await (await caches.open(nombre)).keys()
      if (ya.length >= ficheros.length) continue
    }
    const c = await caches.open(nombre)
    // El motor puede salir de la caché del navegador (se acaba de bajar y sus nombres llevan versión).
    const modo = nombre.includes('-motor-') ? 'default' : 'reload'
    await Promise.all(ficheros.map(async (f) => {
      const r = await fetch(new Request(f, { cache: modo }))
      if (!r.ok) throw new Error(`${f}: ${r.status}`)
      await c.put(f, r)
    }))
  }
})()))

self.addEventListener('activate', (e) => e.waitUntil((async () => {
  const buenas = new Set(cajas.map((c) => c.nombre))
  for (const n of await caches.keys()) if (n.startsWith('carbonatacion-') && !buenas.has(n)) await caches.delete(n)
  await self.clients.claim()
})()))

self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET' || !u.href.startsWith(self.registration.scope)) return
  e.respondWith((async () => {
    const pedido = e.request.mode === 'navigate' ? new URL('index.html', self.registration.scope).href : e.request
    for (const { nombre } of cajas) {
      const r = await (await caches.open(nombre)).match(pedido, { ignoreSearch: true })
      if (r) return r
    }
    return fetch(e.request)
  })())
})
