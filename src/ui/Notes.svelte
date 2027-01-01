<script lang="ts">
  import type { Pattern } from '../domain/patterns'

  let { pattern }: { pattern: Pattern } = $props()
</script>

<span class="notes">
  {#each pattern.groups.flat() as note, i (i)}<span class={[note.hand === 'R' ? 'right' : 'left', note.level]}>{note.hand}</span>{/each}
</span>

<style>
  .notes {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0 7px;
  }
  .right {
    color: var(--right);
  }
  .left {
    color: var(--left);
  }
  .accent {
    font-weight: 800;
  }
  .ghost {
    font-size: 12px;
    opacity: 0.7;
  }
</style>
