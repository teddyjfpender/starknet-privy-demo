<script lang="ts">
  import '../app.css';
  import PrivyProviderBridge from '@/lib/components/PrivyProviderBridge.svelte';
  import ToastHost from '@/lib/components/ToastHost.svelte';
  import NavBar from '@/lib/components/NavBar.svelte';
</script>

<PrivyProviderBridge />
<NavBar />
<ToastHost />
<slot />
