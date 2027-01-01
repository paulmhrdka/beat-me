<script lang="ts">
  import { withPattern } from '../domain/metronome'
  import { BUILT_IN_PATTERNS, isCustom, type Pattern } from '../domain/patterns'
  import type { Metronome } from '../metronome.svelte'
  import ConfirmSheet from '../ui/ConfirmSheet.svelte'
  import Icon from '../ui/Icon.svelte'
  import Notes from '../ui/Notes.svelte'
  import Sheet from '../ui/Sheet.svelte'

  let { metronome, onchoose, onedit, onduplicate, onnew }: {
    metronome: Metronome
    onchoose: () => void
    onedit: (pattern: Pattern) => void
    onduplicate: (pattern: Pattern) => void
    onnew: () => void
  } = $props()

  const custom = $derived(metronome.customPatterns)
  let menu = $state.raw<Pattern | null>(null)
  let deleting = $state.raw<Pattern | null>(null)

  function choose(pattern: Pattern) {
    metronome.update(withPattern(metronome.settings, pattern))
    onchoose()
  }

  async function remove(pattern: Pattern) {
    await metronome.deletePattern(pattern.id)
    deleting = null
  }
</script>

{#snippet list(patterns: Pattern[])}
  <ul>
    {#each patterns as pattern (pattern.id)}
      <li>
        <button class="choose" aria-current={pattern.id === metronome.settings.patternId} onclick={() => choose(pattern)}>
          <span class="about">
            <span class="name">{pattern.name}</span>
            <Notes {pattern} />
            <small>{pattern.groups.flat().length} notes · {pattern.subdivision}</small>
          </span>
          {#if pattern.id === metronome.settings.patternId}<Icon name="check" size={24} />{/if}
        </button>
        <button class="more" aria-label="More for {pattern.name}" onclick={() => (menu = pattern)}><Icon name="more" size={24} /></button>
      </li>
    {/each}
  </ul>
{/snippet}

<main class="page tabbed">
  <header>
    <h1>Patterns</h1>
    <p>{BUILT_IN_PATTERNS.length + custom.length} patterns · {custom.length} custom</p>
  </header>
  <button class="control new" onclick={onnew}><Icon name="add" />New pattern</button>
  <h2>Built-in</h2>
  {@render list(BUILT_IN_PATTERNS)}
  {#if custom.length > 0}
    <h2>Custom</h2>
    {@render list(custom)}
  {/if}
</main>

{#if menu}
  {const pattern = $derived(menu)}
  <Sheet title={pattern.name} onclose={() => (menu = null)}>
      {#if isCustom(pattern)}<button class="menu-item" onclick={() => onedit(pattern)}>Edit</button>{/if}
      <button class="menu-item" onclick={() => onduplicate(pattern)}>Duplicate</button>
      {#if isCustom(pattern)}
        <button class="menu-item delete" onclick={() => ((deleting = pattern), (menu = null))}>Delete</button>
      {/if}
  </Sheet>
{/if}
{#if deleting}
  {const pattern = $derived(deleting)}
  <ConfirmSheet title="Delete {pattern.name}?" text="Your past log entries for this pattern stay in Progress." confirm="Delete pattern" cancel="Keep pattern" onconfirm={() => remove(pattern)} onclose={() => (deleting = null)} />
{/if}

<style>
  h1 {
    font-size: 26px;
    font-weight: 600;
  }
  header p {
    color: var(--text-2);
  }
  .new {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
  }
  h2 {
    margin-top: 4px;
    color: var(--text-3);
    font-size: 14px;
    font-weight: 500;
  }
  ul {
    margin-top: -8px;
    padding: 0;
    list-style: none;
  }
  li {
    display: flex;
    border-bottom: 1px solid var(--border);
  }
  li button {
    background: none;
    text-align: left;
  }
  .choose {
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: space-between;
    padding: 10px 0;
  }
  .about {
    display: grid;
    gap: 2px;
  }
  .name {
    font-size: 16px;
    font-weight: 600;
  }
  small {
    color: var(--text-3);
    font-size: 13px;
  }
  .more {
    display: grid;
    place-items: center end;
    width: 48px;
    color: var(--text-2);
  }
</style>
