<script lang="ts">
  import type { Metronome } from '../metronome.svelte'
  import Icon from './Icon.svelte'
  import { TABS, type Tab } from './TabBar.svelte'

  let { metronome, current, bare, ontab, onsettings }: {
    metronome: Metronome
    /** Null in Settings. */
    current: Tab | null
    /** Only the name, during a session and its questions. */
    bare: boolean
    ontab: (tab: Tab) => void
    onsettings: () => void
  } = $props()

  const settings = $derived(metronome.settings)
</script>

<header>
  <h1>BeatMe</h1>
  {#if !bare}
    <nav>
      {#each TABS as tab (tab.id)}
        <button aria-current={tab.id === current ? 'page' : undefined} onclick={() => ontab(tab.id)}>{tab.name}</button>
      {/each}
    </nav>
    <div>
      <button class="round" aria-label="Click sound" aria-pressed={settings.clickOn} onclick={() => metronome.update({ clickOn: !settings.clickOn })}><Icon name="click" /></button>
      <button class="round" aria-label="Hand sounds" aria-pressed={settings.handsOn} onclick={() => metronome.update({ handsOn: !settings.handsOn })}><Icon name="hands" /></button>
      <button class="round" aria-label="Settings" aria-current={current === null ? 'page' : undefined} onclick={onsettings}><Icon name="settings" /></button>
    </div>
  {/if}
</header>

<style>
  header {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    height: var(--bar);
    padding: env(safe-area-inset-top) 32px 0;
    border-bottom: 1px solid var(--border);
  }
  h1 {
    font-size: 20px;
    font-weight: 600;
  }
  nav {
    display: flex;
    gap: 4px;
    padding: 4px;
    border-radius: 16px;
    background: var(--surface);
  }
  nav button {
    min-height: 40px;
    padding: 0 18px;
    border-radius: 12px;
    background: none;
    color: var(--text-3);
  }
  nav [aria-current] {
    background: var(--raised);
    color: var(--text);
  }
  div {
    display: flex;
    justify-content: end;
    gap: 8px;
  }
  div [aria-current] {
    background: var(--selected);
    color: var(--text);
  }
</style>
