<script lang="ts">
  import { BUILT_IN_PATTERNS, type Pattern } from '../domain/patterns'
  import type { Metronome } from '../metronome.svelte'
  import Icon from './Icon.svelte'

  let { metronome, selected, onchoose, onnone }: {
    metronome: Metronome
    selected: string | null
    onchoose: (pattern: Pattern) => void
    /** Offers "No pattern". */
    onnone?: () => void
  } = $props()
</script>

{#snippet row(name: string, detail: string, subdivision: string, chosen: boolean, choose: () => void)}
  <button class={{ chosen }} aria-current={chosen} onclick={choose}>
    <span class="name">{name}<small>{detail}</small></span>
    <small>{subdivision}</small>
    {#if chosen}<Icon name="check" />{/if}
  </button>
{/snippet}

{#if onnone}{@render row('No pattern', 'Beat click only', '', selected === null, onnone)}{/if}
{#each [...BUILT_IN_PATTERNS, ...metronome.customPatterns] as pattern (pattern.id)}
  {@render row(
    pattern.name,
    pattern.groups.map((group) => group.map((note) => note.hand).join('')).join(' '),
    pattern.subdivision,
    pattern.id === selected,
    () => onchoose(pattern),
  )}
{/each}

<style>
  button {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 56px;
    padding: 8px 12px;
    border-radius: 12px;
    background: none;
    text-align: left;
  }
  button:active,
  .chosen {
    background: var(--raised);
  }
  .name {
    display: grid;
    flex: 1;
  }
  small {
    color: var(--text-3);
    font-size: 13px;
  }
  .name small {
    letter-spacing: 0.06em;
  }
</style>
