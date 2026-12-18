// Packlist service worker: offline shell + background reminder checks.
importScripts("core.js");
const C = self.PackCore;

const SHELL = "packlist-shell-v1";
const FILES = ["./", "index.html", "app.css", "core.js", "app.js", "manifest.webmanifest", "icons/icon.svg", "icons/icon-192.png", "icons/badge.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("packlist-shell-") && k !== SHELL).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Network first for our own files so updates land; cache when offline.
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (url.origin !== location.origin) {
    // Fonts: cache first.
    if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
      e.respondWith(caches.open(SHELL).then(async (c) => {
        const hit = await c.match(e.request);
        if (hit) return hit;
        const res = await fetch(e.request);
        c.put(e.request, res.clone());
        return res;
      }));
    }
    return;
  }
  e.respondWith(
    fetch(e.request)
      .then((res) => { const copy = res.clone(); caches.open(SHELL).then((c) => c.put(e.request, copy)); return res; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match("index.html")))
  );
});

async function readJson(url) {
  const r = await (await caches.open("packlist-data")).match(url);
  return r ? r.json() : null;
}

async function check() {
  const state = await readJson("./__state.json");
  if (!state || !state.reminders) return;
  const sent = (await readJson("./__sent.json")) || {};
  let changed = false;
  for (const d of C.dueReminders(state, new Date(), 180)) {
    if (sent[d.key]) continue;
    sent[d.key] = Date.now();
    changed = true;
    const n = C.buildNotice(state, d.reminder, d.firedOn);
    if (n) {
      await self.registration.showNotification(n.title, {
        body: n.body, tag: n.tag, renotify: true,
        icon: "icons/icon-192.png", badge: "icons/badge.png", data: { day: n.day },
      });
    }
  }
  if (changed) {
    await (await caches.open("packlist-data")).put("./__sent.json", new Response(JSON.stringify(sent)));
  }
}

self.addEventListener("periodicsync", (e) => {
  if (e.tag === "packlist-check") e.waitUntil(check());
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const day = (e.notification.data && e.notification.data.day) || "";
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of all) {
      if ("focus" in c) { c.postMessage({ openDay: day }); return c.focus(); }
    }
    return self.clients.openWindow("./?d=" + day);
  })());
});
