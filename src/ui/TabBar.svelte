<script lang="ts" module>
  export type Tab = 'metronome' | 'patterns' | 'practice' | 'progress'

  export const TABS = [
    { id: 'metronome', name: 'Metronome', icon: 'hands' },
    { id: 'patterns', name: 'Patterns', icon: 'list' },
    { id: 'practice', name: 'Practice', icon: 'timer' },
    { id: 'progress', name: 'Progress', icon: 'progress' },
  ] as const
</script>

<script lang="ts">
  import Icon from './Icon.svelte'

  let { current, onchange }: { current: Tab; onchange: (tab: Tab) => void } = $props()
</script>

<nav>
  {#each TABS as tab (tab.id)}
    <button aria-current={tab.id === current ? 'page' : undefined} onclick={() => onchange(tab.id)}>
      <Icon name={tab.icon} />
      {tab.name}
    </button>
  {/each}
</nav>

<style>
  nav {
    position: fixed;
    right: 0;
    bottom: 0;
    left: 0;
    display: grid;
    grid-auto-columns: 1fr;
    grid-auto-flow: column;
    padding: 6px max(8px, calc(50% - 240px)) calc(env(safe-area-inset-bottom) + 6px);
    border-top: 1px solid var(--border);
    background: var(--bg);
  }
  button {
    display: grid;
    justify-items: center;
    align-content: center;
    gap: 2px;
    min-height: 46px;
    border-radius: 12px;
    background: none;
    color: var(--text-3);
    font-size: 12px;
  }
  [aria-current] {
    color: var(--text);
  }
</style>
