// Simple service worker to handle dynamic import failures
self.addEventListener('fetch', event => {
    // Only handle GET requests
    if (event.request.method !== 'GET') return;

    // Handle JavaScript chunk requests
    if (event.request.url.includes('.js')) {
        event.respondWith(
            fetch(event.request)
                .catch(() => {
                    // If fetch fails, try to reload the page instead
                    // This handles cases where chunks are cached but no longer exist
                    if (event.request.destination === 'script') {
                        // Force page reload for failed script requests
                        return new Response('', {
                            status: 302,
                            headers: { 'Location': '/' }
                        });
                    }
                    throw new Error('Network error');
                })
        );
    }
});

// Clean up old caches
self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames.map(cacheName => {
                    // Delete old caches that might contain stale chunks
                    if (cacheName.includes('vite') || cacheName.includes('workbox')) {
                        return caches.delete(cacheName);
                    }
                })
            );
        })
    );
});
