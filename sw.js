// Funzionamento offline: interfaccia e librerie Firebase vengono salvate nella cache del dispositivo.
// I dati non passano mai da questo file: restano nel database locale e in Firestore.
const VERSIONE = "diario-v2";
const FILE = ["./", "./index.html", "./manifest.webmanifest", "./icons/icon-180.png", "./icons/icon-192.png", "./icons/icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSIONE).then(c => c.addAll(FILE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(chiavi => Promise.all(chiavi.filter(k => k !== VERSIONE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function salvaInCache(richiesta, rete) {
  if (rete.ok) caches.open(VERSIONE).then(c => c.put(richiesta, rete.clone()));
  return rete;
}

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);

  // Librerie Firebase: prima la cache, così l'app si apre anche senza rete
  if (url.origin === "https://www.gstatic.com" && url.pathname.startsWith("/firebasejs/")) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(rete => salvaInCache(e.request, rete))));
    return;
  }

  if (url.origin !== self.location.origin) return;

  // File del sito: prima la rete (così gli aggiornamenti arrivano subito), poi la cache se sei offline
  e.respondWith(
    fetch(e.request).then(rete => salvaInCache(e.request, rete))
      .catch(() => caches.match(e.request))
  );
});
