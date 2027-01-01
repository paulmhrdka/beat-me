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
    bottom: max(env(safe-area-inset-bottom), 12px);
    left: 0;
    display: grid;
    grid-auto-columns: 1fr;
    grid-auto-flow: column;
    max-width: 448px;
    margin: 0 auto;
    width: calc(100% - 32px);
    padding: 6px;
    border: 1px solid var(--border);
    border-radius: 30px;
    background: var(--raised);
  }
  button {
    display: grid;
    justify-items: center;
    align-content: center;
    gap: 2px;
    min-height: 46px;
    border-radius: 24px;
    background: none;
    color: var(--text-3);
    font-size: 12px;
  }
  [aria-current] {
    background: var(--sunken);
    color: var(--text);
  }
</style>
