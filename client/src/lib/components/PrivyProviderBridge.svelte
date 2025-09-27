<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { browser } from '$app/environment';
  import { resetPrivyState } from '@/lib/stores/privy';
  import { env } from '$env/dynamic/public';

  let container: HTMLDivElement | null = null;
  let root: import('react-dom/client').Root | null = null;

  const appId = env.PUBLIC_PRIVY_APP_ID ?? 'demo-app-id';
  const loginMethods = (env.PUBLIC_PRIVY_LOGIN_METHODS ?? 'email')
    .split(',')
    .map((method) => method.trim())
    .filter(Boolean);

  onMount(async () => {
    if (!browser || !container) return;
    // Ensure browser polyfills exist before loading React/Privy
    await import('@/lib/polyfills');
    // Mute Privy analytics noise in dev (does not affect functionality)
    if (import.meta.env.DEV) {
      await import('../dev/mute-privy-analytics');
    }

    const [{ createRoot }, React, privyModule] = await Promise.all([
      import('react-dom/client'),
      import('react'),
      import('@/lib/privy/PrivyBridgeReact')
    ]);

    root = createRoot(container);
    root.render(
      React.createElement(privyModule.PrivyBridge, {
        appId,
        loginMethods
      })
    );
  });

  onDestroy(() => {
    resetPrivyState();
    root?.unmount();
    root = null;
  });
</script>

<div class="hidden" aria-hidden="true" bind:this={container}></div>
