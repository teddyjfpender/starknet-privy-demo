<script lang="ts">
  import { privyState } from '@/lib/stores/privy';
  import { get } from 'svelte/store';
  import { onMount } from 'svelte';

  let userLabel: string | null = null;
  $: ready = $privyState.ready;
  $: authed = $privyState.authenticated;
  $: user = $privyState.user;
  $: userLabel = user?.email?.address || user?.id || null;

  function handleLogin() {
    const { login } = get(privyState);
    login?.();
  }

  async function handleLogout() {
    const { logout } = get(privyState);
    await logout?.();
  }
</script>

<nav class="sticky top-0 z-40 border-b border-slate-200/70 bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/70">
  <div class="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-4">
    <div class="flex items-center gap-3">
      <div class="h-6 w-6 rounded bg-gradient-to-br from-blue-500 to-indigo-500"></div>
      <span class="text-sm font-semibold text-slate-800">Starknet Ready Wallet</span>
      <span class="ml-2 rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">Sepolia</span>
    </div>

    <div class="flex items-center gap-3">
      {#if ready && authed}
        <div class="hidden sm:block rounded-xl border border-slate-200 bg-white px-3 py-1 text-xs text-slate-600">
          <span class="uppercase tracking-wide text-slate-400">Signed in</span>
          <span class="mx-2">•</span>
          <span class="font-medium">{userLabel}</span>
        </div>
        <button class="btn-secondary" on:click={handleLogout} aria-label="Logout">Logout</button>
      {:else}
        <button class="btn-primary" on:click={handleLogin} aria-label="Login">Login</button>
      {/if}
    </div>
  </div>
</nav>

<style>
  .btn-primary { @apply px-3 py-1.5 rounded-lg bg-starknet-blue text-white text-sm font-medium hover:bg-blue-800; }
  .btn-secondary { @apply px-3 py-1.5 rounded-lg bg-white text-slate-900 text-sm font-medium border border-slate-200 hover:bg-slate-50; }
</style>

