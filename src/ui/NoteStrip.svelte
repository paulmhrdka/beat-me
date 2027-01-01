<script lang="ts">
  import type { Note } from '../engine/timeline'

  let { groups, current }: { groups: Note[][]; current: number | null } = $props()

  // Whole groups, up to 8 notes a row.
  const rows = $derived.by(() => {
    const rows: { start: number; notes: Note[] }[][] = []
    let start = 0
    let room = 0
    for (const notes of groups) {
      if (notes.length > room) {
        rows.push([])
        room = 8
      }
      rows.at(-1)!.push({ start, notes })
      start += notes.length
      room -= notes.length
    }
    return rows
  })
</script>

<div aria-hidden="true">
  {#each rows as row (row[0]!.start)}
    <div class="row">
      {#each row as group (group.start)}
        <div class="group">
          {#each group.notes as note, i (i)}
            <div class={['note', note.hand === 'R' ? 'right' : 'left', note.level, group.start + i === current && 'current']}>
              {note.level === 'ghost' ? `(${note.hand})` : note.hand}
            </div>
          {/each}
        </div>
      {/each}
    </div>
  {/each}
</div>

<style>
  .row {
    display: flex;
    justify-content: center;
    gap: 14px;
  }
  .group {
    display: flex;
    gap: 4px;
  }
  .note {
    position: relative;
    display: grid;
    place-items: center;
    /* 8 notes and their gaps fit on the narrowest phones. */
    width: min(36px, calc((100vw - 104px) / 8));
    aspect-ratio: 1;
    margin-top: 16px;
    border-radius: 50%;
    font-weight: 600;
  }
  .accent::before {
    content: '>';
    position: absolute;
    top: -18px;
    font-size: 14px;
    line-height: 16px;
  }
  .right {
    background: var(--right-dim);
  }
  .left {
    background: var(--left-dim);
  }
  .current {
    color: var(--bg);
  }
  .current::before {
    color: var(--text);
  }
  .right.current {
    background: var(--right);
  }
  .left.current {
    background: var(--left);
  }
  @media (max-width: 999px) and (max-height: 500px) and (orientation: landscape) {
    .note {
      width: 28px;
    }
  }
  @media (min-width: 1000px) {
    .row {
      gap: 24px;
    }
    .group {
      gap: 8px;
    }
    .note {
      width: 48px;
    }
  }
</style>
