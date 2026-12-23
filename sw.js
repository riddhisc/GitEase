// GitEase service worker: caches the whole app so it works offline.
// Bump VERSION (and package.json) whenever any cached file changes; the page then offers a one-click "Reload to update".
// tests/pwa.test.mjs fails if a file under engine/, lessons/, finder/, ui/ or i18n/ is missing from PRECACHE.
const VERSION='gitease-10.0.0';
const PRECACHE=[
  "./",
  "index.html",
  "styles.css",
  "favicon.svg",
  "manifest.webmanifest",
  "assets/apple-touch-icon.png",
  "assets/icon-192.png",
  "assets/icon-512.png",
  "assets/icon-maskable-512.png",
  "engine/render.js",
  "engine/scene-items.js",
  "engine/git/commands.js",
  "engine/git/extras.js",
  "engine/git/graph.js",
  "engine/git/repo.js",
  "engine/git/shell.js",
  "engine/git/text.js",
  "lessons/basics.js",
  "lessons/challenges.js",
  "lessons/cheatsheet.js",
  "lessons/collab.js",
  "lessons/further.js",
  "lessons/everyday.js",
  "lessons/examples.js",
  "lessons/github.js",
  "lessons/guide.js",
  "lessons/index.js",
  "lessons/level0.js",
  "lessons/predict.js",
  "lessons/presets.js",
  "lessons/progress-data.js",
  "lessons/quizzes.js",
  "lessons/rescue.js",
  "lessons/routes.js",
  "lessons/tools.js",
  "finder/intents.js",
  "finder/matcher.js",
  "finder/misses.js",
  "finder/suggest.js",
  "finder/hindi.js",
  "lessons/onboarding.js",
  "ui/onboard.js",
  "ui/print.js",
  "ui/dom.js",
  "ui/finder-ui.js",
  "ui/i18n.js",
  "ui/keys.js",
  "ui/main.js",
  "ui/nav.js",
  "ui/player.js",
  "ui/profile.js",
  "ui/progress.js",
  "ui/pwa.js",
  "ui/quiz.js",
  "ui/reference.js",
  "ui/rescue.js",
  "ui/router.js",
  "ui/sandbox.js",
  "ui/store.js",
  "ui/tabs.js",
  "ui/theme.js",
  "ui/watch.js",
  "i18n/hi-content.js",
  "i18n/hi.js"
];

self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(PRECACHE.map(u=>new Request(u,{cache:'reload'})))))});   // no skipWaiting here: the page asks for it
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting()});
// Cache first, then the network (and remember what it returns). Only same-origin GET requests are handled.
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith(caches.open(VERSION).then(c=>c.match(r,{ignoreSearch:true})).then(hit=>hit||fetch(r).then(res=>{if(res.ok){const copy=res.clone();caches.open(VERSION).then(c=>c.put(r,copy))}return res}).catch(()=>r.mode==='navigate'?caches.match('index.html',{cacheName:VERSION}):Response.error())));
});
