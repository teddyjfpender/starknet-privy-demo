<script lang="ts">
  import { fade } from 'svelte/transition';
  import { toastStore, dismissToast, type ToastMessage } from '@/lib/stores/toast';
  import { derived } from 'svelte/store';

  const toasts = derived(toastStore, ($store) => $store);

  const variantMap: Record<NonNullable<ToastMessage['variant']>, string> = {
    info: 'border-slate-300 bg-white',
    success: 'border-emerald-300 bg-emerald-50',
    error: 'border-rose-300 bg-rose-50'
  };
</script>

<div class="fixed bottom-6 right-6 flex flex-col gap-3 z-50 pointer-events-none">
  {#each $toasts as toast (toast.id)}
    <div
      class={`pointer-events-auto card-surface max-w-sm border-l-4 shadow-xl ${
        toast.variant ? variantMap[toast.variant] : 'border-slate-300'
      }`}
      in:fade={{ duration: 150 }}
      out:fade={{ duration: 150 }}
    >
      {#if toast.title}
        <h3 class="text-sm font-semibold text-slate-800">{toast.title}</h3>
      {/if}
      <p class="mt-1 text-sm text-slate-700">{toast.message}</p>
      {#if toast.link}
        <a
          class="mt-3 inline-flex text-sm font-semibold text-starknet-blue hover:underline"
          href={toast.link.href}
          target="_blank"
          rel="noreferrer"
        >
          {toast.link.label}
        </a>
      {/if}
      <button
        class="mt-4 text-xs text-slate-500 hover:text-slate-700"
        type="button"
        on:click={() => dismissToast(toast.id)}
      >
        Dismiss
      </button>
    </div>
  {/each}
</div>
