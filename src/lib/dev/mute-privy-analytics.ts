// Dev-only helper to silence noisy analytics calls from the Privy SDK.
// This prevents console CORS/422 noise during local development without
// impacting functional API calls.
if (typeof window !== 'undefined' && import.meta.env.DEV) {
  const origFetch = window.fetch.bind(window);
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    try {
      const url = typeof input === 'string' ? input : (input as URL)?.toString?.();
      if (url && url.includes('auth.privy.io/api/v1/analytics_events')) {
        return Promise.resolve(new Response(null, { status: 204 }));
      }
    } catch {
      // fall through
    }
    return origFetch(input as any, init);
  };
}

