<script lang="ts">
  import '../app.css';
  import PrivyProviderBridge from '@/lib/components/PrivyProviderBridge.svelte';
  import ToastHost from '@/lib/components/ToastHost.svelte';
</script>

<PrivyProviderBridge />
<ToastHost />
<slot />
