<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { browser } from '$app/environment';
  import { get } from 'svelte/store';
  import { privyState } from '@/lib/stores/privy';
  import { STORAGE_KEYS } from '@/lib/utils/storage';
  import { formatStarknetAddress, txExplorerUrl, addressExplorerUrl } from '@/lib/utils/format';
  import { API_BASE, DEFAULT_COUNTER_ADDRESS } from '@/lib/config/env';
  import { pushToast } from '@/lib/stores/toast';
  import { Button } from 'bits-ui';

  const baseApi = API_BASE;
  const defaultCounterAddress = DEFAULT_COUNTER_ADDRESS;

  let creating = false;
  let deploying = false;
  let increasing = false;
  let fetchingWallets = false;

  let walletId: string | null = null;
  let walletAddress: string | null = null;
  let publicKey: string | null = null;
  let txHash: string | null = null;
  let errorMessage: string | null = null;
  let deployed = false;
  let walletList: Array<{ id: string; address: string; publicKey?: string }> | null = null;

  let counterValue: string | null = null;
  let lastPollKey = '';
  let pollTimer: ReturnType<typeof setInterval> | null = null;
  let lastUserId: string | null = null;

  const loginMethodsLabel = 'Login to continue.';

  const privy = privyState;

  $: ready = $privy.ready;
  $: authenticated = $privy.authenticated;
  $: currentUser = $privy.user;
  $: currentUserId = currentUser?.id ?? null;
  $: userLabel = currentUser?.email?.address || currentUser?.id || '';
  $: hasWallet = Boolean(walletId || walletAddress || publicKey);
  $: formattedAddress = formatStarknetAddress(walletAddress);
  function syncLocalStateForUser(userId: string) {
    if (!browser) return;
    const storedUser = window.localStorage.getItem(STORAGE_KEYS.userId);
    if (storedUser && storedUser !== userId) {
      clearLocalState();
    }
    window.localStorage.setItem(STORAGE_KEYS.userId, userId);
    const id = window.localStorage.getItem(STORAGE_KEYS.walletId);
    const addr = window.localStorage.getItem(STORAGE_KEYS.walletAddress);
    const pk = window.localStorage.getItem(STORAGE_KEYS.publicKey);
    walletId = id;
    walletAddress = addr;
    publicKey = pk;
    updateDeployedFlag();
  }

  function updateDeployedFlag() {
    if (!browser) {
      deployed = false;
      return;
    }
    const stored = window.localStorage.getItem(STORAGE_KEYS.deployedWalletId);
    deployed = Boolean(walletId && stored && stored === walletId);
  }

  function persistValue(key: string, value: string | null) {
    if (!browser) return;
    if (value) {
      window.localStorage.setItem(key, value);
    }
  }

  function clearLocalState() {
    if (browser) {
      window.localStorage.removeItem(STORAGE_KEYS.walletId);
      window.localStorage.removeItem(STORAGE_KEYS.walletAddress);
      window.localStorage.removeItem(STORAGE_KEYS.publicKey);
      window.localStorage.removeItem(STORAGE_KEYS.deployedWalletId);
      window.localStorage.removeItem(STORAGE_KEYS.userId);
    }
    walletId = null;
    walletAddress = null;
    publicKey = null;
    txHash = null;
    walletList = null;
    deployed = false;
    counterValue = null;
    errorMessage = null;
  }

  function stopCounterPolling() {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  async function pollCounter(contractAddress: string, userAddress: string) {
    try {
      const resp = await fetch(
        `${baseApi}/privy/counter?contract=${encodeURIComponent(contractAddress)}&user=${encodeURIComponent(userAddress)}&t=${Date.now()}`
      );
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) throw new Error(data?.error || 'Failed to read counter');
      counterValue = data?.decimal ?? null;
    } catch (error: any) {
      counterValue = null;
    }
  }

  function startCounterPolling(contractAddress: string, userAddress: string) {
    stopCounterPolling();
    pollCounter(contractAddress, userAddress);
    pollTimer = setInterval(() => pollCounter(contractAddress, userAddress), 1000);
  }

  $: if (browser) {
    const key = `${authenticated}-${defaultCounterAddress}-${formattedAddress}`;
    if (key !== lastPollKey) {
      lastPollKey = key;
      stopCounterPolling();
      if (authenticated && defaultCounterAddress && formattedAddress) {
        startCounterPolling(defaultCounterAddress, formattedAddress);
      } else {
        counterValue = null;
      }
    }
  } else {
    lastPollKey = '';
    stopCounterPolling();
  }

  onDestroy(() => {
    stopCounterPolling();
  });

  $: if (ready) {
    if (authenticated && currentUserId) {
      if (lastUserId !== currentUserId) {
        syncLocalStateForUser(currentUserId);
        lastUserId = currentUserId;
        if (!walletId || !publicKey) {
          fetchWallets();
        }
      }
    } else if (lastUserId) {
      clearLocalState();
      lastUserId = null;
    }
  }

  $: if (browser && walletId) {
    persistValue(STORAGE_KEYS.walletId, walletId);
    updateDeployedFlag();
  }

  $: if (browser && walletAddress) {
    persistValue(STORAGE_KEYS.walletAddress, walletAddress);
  }

  $: if (browser && publicKey) {
    persistValue(STORAGE_KEYS.publicKey, publicKey);
  }

  async function fetchWallets(force = false) {
    try {
      if (!ready || !authenticated || !currentUserId) return;
      if (!force && (walletId || walletAddress || publicKey)) return;
      if (fetchingWallets) return;
      fetchingWallets = true;
      errorMessage = null;
      const resp = await fetch(
        `${baseApi}/privy/user-wallets?userId=${encodeURIComponent(currentUserId)}&t=${Date.now()}`
      );
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) throw new Error(data?.error || 'Failed to fetch wallets');
      const list = Array.isArray(data.wallets) ? data.wallets : [];
      walletList = list;
      if (list.length > 0) {
        const withPublicKey = list.find((wallet) => wallet.publicKey) || list[0];
        if (withPublicKey?.id) walletId = withPublicKey.id;
        if (withPublicKey?.address)
          walletAddress = formatStarknetAddress(withPublicKey.address);
        if (withPublicKey?.publicKey) publicKey = withPublicKey.publicKey;
        if (!withPublicKey?.publicKey && withPublicKey?.id) {
          try {
            const resp2 = await fetch(`${baseApi}/privy/public-key`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ walletId: withPublicKey.id })
            });
            const data2 = await resp2.json().catch(() => ({}));
            if (resp2.ok) {
              if (data2?.wallet?.public_key || data2?.wallet?.publicKey) {
                publicKey = data2.wallet.public_key || data2.wallet.publicKey;
              }
              if (data2?.wallet?.address) {
                walletAddress = formatStarknetAddress(data2.wallet.address);
              }
            }
          } catch (error) {
            // noop
          }
        }
      }
    } catch (error: any) {
      errorMessage = error?.message || 'Failed to fetch wallets';
    } finally {
      fetchingWallets = false;
    }
  }

  async function createWallet() {
    try {
      errorMessage = null;
      txHash = null;
      creating = true;
      const body = { ownerId: currentUserId, chainType: 'starknet' };
      const resp = await fetch(`${baseApi}/privy/create-wallet`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) throw new Error(data?.error || 'Create wallet failed');
      const wallet = data.wallet || {};
      walletId = wallet.id || null;
      walletAddress = formatStarknetAddress(wallet.address) || null;
      publicKey = wallet.public_key || wallet.publicKey || null;
      if (walletId) persistValue(STORAGE_KEYS.walletId, walletId);
      updateDeployedFlag();
    } catch (error: any) {
      errorMessage = error?.message || 'Create wallet failed';
    } finally {
      creating = false;
    }
  }

  async function deployWallet() {
    try {
      errorMessage = null;
      txHash = null;
      deploying = true;
      const id = walletId;
      if (!id) {
        errorMessage = 'No walletId found. Create a wallet first.';
        deploying = false;
        return;
      }
      const { getAccessToken } = get(privy);
      let userJwt: string | null | undefined = undefined;
      try {
        userJwt = await getAccessToken?.();
      } catch (error) {
        // ignore
      }
      if (!userJwt) {
        errorMessage = 'Unable to retrieve user session. Please re-login and try again.';
        deploying = false;
        return;
      }
      const resp = await fetch(`${baseApi}/privy/deploy-wallet`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userJwt}`
        },
        body: JSON.stringify({ walletId: id })
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) throw new Error(data?.error || 'Deploy failed');
      const deployedAddress = formatStarknetAddress(data?.address) || null;
      txHash = data?.transactionHash || null;
      if (deployedAddress) walletAddress = deployedAddress;
      if (data?.publicKey) publicKey = data.publicKey;
      if (browser) window.localStorage.setItem(STORAGE_KEYS.deployedWalletId, id);
      updateDeployedFlag();
      if (txHash) {
        pushToast({
          message: 'Wallet deployed successfully.',
          variant: 'success',
          link: { href: txExplorerUrl(txHash), label: `${txHash.slice(0, 10)}…` }
        });
      } else if (deployedAddress) {
        pushToast({
          message: 'Wallet deployed successfully.',
          variant: 'success',
          link: { href: addressExplorerUrl(deployedAddress), label: `${deployedAddress.slice(0, 10)}…` }
        });
      }
    } catch (error: any) {
      errorMessage = error?.message || 'Deploy failed';
    } finally {
      deploying = false;
    }
  }

  async function increaseCounter() {
    let toastId: string | undefined;
    try {
      errorMessage = null;
      increasing = true;
      toastId = pushToast({ message: 'Submitting transaction…', variant: 'info', timeout: 0 });
      if (!walletId) {
        const msg = 'No walletId found. Create or select a wallet first.';
        errorMessage = msg;
        pushToast({ id: toastId, message: msg, variant: 'error', timeout: 5000 });
        return;
      }
      const { getAccessToken } = get(privy);
      let userJwt: string | null | undefined = undefined;
      try {
        userJwt = await getAccessToken?.();
      } catch (error) {
        // ignore
      }
      if (!userJwt) {
        const msg = 'Unable to retrieve user session. Please re-login and try again.';
        errorMessage = msg;
        pushToast({ id: toastId, message: msg, variant: 'error', timeout: 5000 });
        return;
      }
      const resp = await fetch(`${baseApi}/privy/increase-counter`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userJwt}`
        },
        body: JSON.stringify({ walletId, contractAddress: defaultCounterAddress, wait: true })
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) throw new Error(data?.error || 'Increase counter failed');
      const txHash = data?.transactionHash;
      if (txHash) {
        pushToast({
          id: toastId,
          message: 'Counter increased.',
          variant: 'success',
          link: { href: txExplorerUrl(txHash), label: `${txHash.slice(0, 10)}…` },
          timeout: 6000
        });
      } else {
        pushToast({ id: toastId, message: 'Counter increased.', variant: 'success', timeout: 4000 });
      }
    } catch (error: any) {
      const msg = error?.message || 'Increase counter failed';
      errorMessage = msg;
      pushToast({ id: toastId, message: msg, variant: 'error', timeout: 5000 });
    } finally {
      increasing = false;
    }
  }

  async function handleLogout() {
    try {
      clearLocalState();
    } catch (error) {
      // ignore
    }
    const { logout } = get(privy);
    await logout?.();
  }

  function handleLogin() {
    const { login } = get(privy);
    login?.();
  }
</script>

<main class="min-h-screen px-4 py-10">
  {#if !ready}
    <section class="flex min-h-[50vh] items-center justify-center">
      <div class="text-lg font-semibold text-starknet-blue animate-pulse">Loading Privy…</div>
    </section>
  {:else if !authenticated}
    <section class="flex min-h-[60vh] items-center justify-center">
      <div class="card-surface max-w-md w-full text-center space-y-6">
        <header>
          <h1 class="text-2xl font-semibold text-slate-800">Welcome</h1>
          <p class="mt-2 text-sm text-slate-600">{loginMethodsLabel}</p>
        </header>
        <Button.Root class="btn-primary w-full" type="button" on:click={handleLogin}>
          Login with Privy
        </Button.Root>
      </div>
    </section>
  {:else}
    <div class="mx-auto flex w-full max-w-6xl flex-col gap-8">
      <section class="grid gap-8 md:grid-cols-2 items-start">
        <article class="card-surface flex flex-col items-center justify-center text-center space-y-6">
          <h2 class="text-lg font-semibold text-slate-700">Counter</h2>
          <div class="text-6xl font-bold text-starknet-blue drop-shadow">
            {counterValue ?? '0'}
          </div>
          <div class="arcade-ring">
            <button
              class="arcade-btn"
              on:click={increaseCounter}
              disabled={!walletId || !deployed || increasing}
              aria-label="Increase counter"
            >
              {#if increasing}
                ...
              {:else}
                Increase
              {/if}
            </button>
          </div>
          <p class="text-xs text-slate-500">
            {#if !walletId}
              Create a wallet to begin.
            {:else if !deployed}
              Deploy your wallet to enable transactions.
            {:else}
              Ready to transact!
            {/if}
          </p>
        </article>

        <article class="card-surface space-y-5">
          <header class="space-y-2">
            <h2 class="text-lg font-semibold text-slate-800">Wallet</h2>
            <div class="flex flex-wrap gap-2 text-xs">
              <span class={`rounded-full px-2 py-0.5 border ${hasWallet ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
                {hasWallet ? 'Created' : 'Not created'}
              </span>
              <span class={`rounded-full px-2 py-0.5 border ${deployed ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
                {deployed ? 'Deployed' : 'Not deployed'}
              </span>
            </div>
            <p class="text-sm text-slate-600">
              Create and deploy a Starknet wallet for the current Privy user.
            </p>
          </header>

          <div class="flex flex-wrap gap-3">
            <Button.Root
              class="btn-primary"
              type="button"
              on:click={createWallet}
              disabled={creating || hasWallet}
            >
              {#if creating}
                Creating…
              {:else if hasWallet}
                Wallet Exists
              {:else}
                Create Wallet
              {/if}
            </Button.Root>

            <Button.Root
              class="btn-secondary"
              type="button"
              on:click={deployWallet}
              disabled={deploying || !walletId || deployed}
            >
              {#if deploying}
                Deploying…
              {:else if deployed}
                Deployed
              {:else}
                Deploy Wallet
              {/if}
            </Button.Root>

            <Button.Root class="btn-secondary" type="button" on:click={clearLocalState}>
              Clear Local (Debug)
            </Button.Root>
          </div>

          <dl class="space-y-3 text-sm text-left">
            <div>
              <dt class="font-medium text-slate-600">Wallet ID</dt>
              <dd class="mt-1 font-mono break-all text-slate-800">{walletId ?? '-'}</dd>
            </div>
            <div>
              <dt class="font-medium text-slate-600">Address</dt>
              <dd class="mt-1 font-mono break-all">
                {#if formattedAddress}
                  <a
                    class="text-starknet-blue hover:underline"
                    href={addressExplorerUrl(formattedAddress)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {formattedAddress}
                  </a>
                {:else}
                  -
                {/if}
              </dd>
            </div>
            <div>
              <dt class="font-medium text-slate-600">Public Key</dt>
              <dd class="mt-1 font-mono break-all text-slate-800">{publicKey ?? '-'}</dd>
            </div>
            {#if txHash}
              <div>
                <dt class="font-medium text-slate-600">Last Transaction</dt>
                <dd class="mt-1 font-mono break-all">
                  <a
                    class="text-starknet-blue hover:underline"
                    href={txExplorerUrl(txHash)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {txHash}
                  </a>
                </dd>
              </div>
            {/if}
          </dl>

          {#if errorMessage}
            <div class="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {errorMessage}
            </div>
          {/if}
        </article>
      </section>
    </div>
  {/if}
</main>
