// Lets the installed game start without a connection. tools/project.py puts this file in the place of the engine's own
// worker and fills in the two names below. The engine and the game's big file are kept by the page itself, in the cache
// living-water-files (PACKS in web/shell.html); caches.match looks there too.
//
// The page always comes from the network when there is one, so a new version shows at once. What it needs carries its
// own fingerprint in the address (index.js?1a2b3c), so an old page and a new one never mix their files, and what stayed
// the same is not loaded again.
const VERSION = '4d396abb48da';
const FILES = ["./", "loader/bar-empty.webp?41c98cc014", "loader/bar-full.webp?8833d01414", "loader/bold.woff2?7aeea0fce5", "loader/logo.webp?361a341952", "loader/tall-dry.webp?f14e1a1527", "loader/tall-river.webp?895b86c323", "loader/tall-sky.webp?ecb252ba41", "loader/wide-dry.webp?cead5370e4", "loader/wide-river.webp?bb18869778", "loader/wide-sky.webp?841de4922b", "sound/m_fount.mp3?3b74fef3fe", "sound/m_meadow.mp3?9543d6df81", "sound/m_river.mp3?c3ff5c352d", "sound/n_birds.mp3?3e83485222", "sound/n_stream.mp3?8a933e8bef", "sound/n_wind.mp3?53e47882f4", "index.js?33c94cb317", "index.144x144.png", "index.180x180.png", "index.512x512.png", "index.apple-touch-icon.png", "index.audio.position.worklet.js", "index.audio.worklet.js", "index.icon.png", "index.manifest.json"];                         // the page and its small files
const PAGE = 'living-water-page-' + VERSION;

self.addEventListener('install', (event) => {
	event.waitUntil(caches.open(PAGE).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
	event.waitUntil(caches.keys()
		// older versions of this page, and what the engine's own worker kept until version 0.40
		.then((names) => Promise.all(names.filter((n) => (n.startsWith('living-water-page-') && n !== PAGE) || n.startsWith('Living Water-sw-cache-') || n.startsWith('Gewohnheim-sw-cache-'))
			.map((n) => caches.delete(n))))
		.then(() => self.clients.claim()));
});

async function page(request) {
	const kept = async () => (await caches.open(PAGE)).match('./');
	try {
		const slow = new Promise((_, fail) => setTimeout(() => fail(new Error('slow network')), 5000));
		const answer = await Promise.race([fetch(request), slow]);
		return answer.ok ? answer : (await kept()) || answer;
	} catch (e) {
		return (await kept()) || fetch(request);
	}
}

self.addEventListener('fetch', (event) => {
	const url = new URL(event.request.url);
	if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
	if (event.request.mode === 'navigate') event.respondWith(page(event.request));
	else if (url.search) event.respondWith(caches.match(event.request).then((known) => known || fetch(event.request)));
	else if (!/\.pck\.gz$/.test(url.pathname)) event.respondWith(fetch(event.request).catch(async () => (await caches.match(event.request)) || Response.error()));
});
