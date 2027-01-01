<script lang="ts">
  import { BUILT_IN_PATTERNS, type Pattern } from '../domain/patterns'
  import type { Metronome } from '../metronome.svelte'
  import Icon from './Icon.svelte'
  import PatternList from './PatternList.svelte'

  let { metronome, selected, onchoose, onnone, onnew }: {
    metronome: Metronome
    selected: string | null
    onchoose: (pattern: Pattern) => void
    onnone?: () => void
    onnew: () => void
  } = $props()
</script>

<aside class="panel" aria-label="Pattern library">
  <h2>Patterns <small>{BUILT_IN_PATTERNS.length + metronome.customPatterns.length}</small></h2>
  <div><PatternList {metronome} {selected} {onchoose} {onnone} /></div>
  <button onclick={onnew}><Icon name="add" />New pattern</button>
</aside>

<style>
  h2 {
    display: flex;
    justify-content: space-between;
  }
  small {
    color: var(--text-3);
    font-weight: 500;
  }
  div {
    display: grid;
    flex: 1;
    align-content: start;
    gap: 2px;
    min-height: 0;
    overflow-y: auto;
  }
  button {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 44px;
    border: 1px dashed var(--selected);
    border-radius: 12px;
    background: none;
    color: var(--text-2);
  }
</style>
