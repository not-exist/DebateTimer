<script lang="ts">
  import "../app.css";
  import { config } from "../lib/config.svelte";
  import { BACKGROUNDS } from "virtual:backgrounds";
  let { children } = $props();

  const bg = $derived(BACKGROUNDS.find((b) => b.id === config.preferences.background));
</script>

<div class="relative h-screen w-screen overflow-hidden bg-canvas text-ink">
  {#if bg?.kind === "html"}
    <iframe
      src={bg.src}
      title={`${bg.name}动态背景`}
      aria-hidden="true"
      tabindex="-1"
      sandbox="allow-scripts"
      data-background-id={bg.id}
      data-background-kind={bg.kind}
      class="pointer-events-none absolute inset-0 z-0 h-full w-full border-0"
      style:opacity={config.preferences.backgroundOpacity}
    ></iframe>
  {:else if bg}
    <img
      src={bg.src}
      alt=""
      aria-hidden="true"
      data-background-id={bg.id}
      data-background-kind={bg.kind}
      class="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover"
      style:opacity={config.preferences.backgroundOpacity}
    />
  {/if}
  <div class="relative z-10 h-full w-full">
    {@render children()}
  </div>
</div>
