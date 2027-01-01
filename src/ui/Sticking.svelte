<script lang="ts">
  import { prefersReducedMotion } from 'svelte/motion'
  import { phraseAt, secondsPerTick, type Note } from '../engine/timeline'
  import type { Pattern } from '../domain/patterns'
  import type { Metronome } from '../metronome.svelte'

  let { metronome, pattern }: { metronome: Metronome; pattern: Pattern | null } = $props()

  const startsOn = $derived(pattern?.groups[0]![0]!.hand === 'L' ? 'left' : 'right')
  const gap = $derived(metronome.gap)
  const cycle = $derived(gap ? gap.sounding + gap.silent : 1)
  const place = $derived(metronome.bar % cycle)

  const setup = $derived(metronome.heard ?? metronome.ready)
  const now = $derived(phraseAt(Math.max(0, metronome.tick), setup))
  const next = $derived(metronome.countingIn ? now : phraseAt(now.start + now.ticks, setup))
  // The line moves evenly, or in whole beats with Reduce Motion.
  const played = $derived.by(() => {
    if (!metronome.heard) return 0
    const beats = (metronome.tick - now.start) / setup.beatTicks + (prefersReducedMotion.current ? 1 : metronome.beatPart)
    return (beats * setup.beatTicks) / now.ticks
  })
  const noteSeconds = $derived(setup.noteTicks * secondsPerTick(metronome.heard ? metronome.bpm : setup.bpm))
  // With Reduce Motion, fast notes light in equal groups, so the light moves about 4 times a second at most.
  const together = $derived(
    prefersReducedMotion.current ? ([1, 2, 3, 4, 6].find((n) => now.columns % n === 0 && n * noteSeconds >= 0.24) ?? now.columns) : 1,
  )
  // Notes stay lit until the next ones, so nothing blinks between them.
  const current = $derived(
    metronome.heard && Math.floor((metronome.tick - now.start + metronome.beatPart * setup.beatTicks) / setup.noteTicks / together),
  )
</script>

{#snippet letters(notes: Note[], lit: number | null = null)}
  {#each notes as { hand, level }, i (i)}
    <span class={['hit', hand === 'R' ? 'right' : 'left', level, Math.floor(i / together) === lit && 'current']}>{level === 'ghost' ? `(${hand})` : hand}</span>
  {/each}
{/snippet}

<div class="sticking">
  {#if metronome.countingIn || (!pattern && !metronome.cueHidden)}
    <div class="stage count">
      <strong>{(metronome.beat ?? 0) + 1}</strong>
      <span>{!metronome.countingIn ? 'Beat' : pattern ? `Count-in, starts on ${startsOn}` : 'Count-in'}</span>
    </div>
  {:else if metronome.cueHidden && gap}
    <div class="stage silent">
      <b>Silent bar</b>
      <span>Keep playing, sound returns {cycle - place === 1 ? 'next bar' : `in ${cycle - place} bars`}</span>
      <div class="cycle">
        {#each { length: cycle }, i}<i class={{ now: i === place }}></i>{/each}
      </div>
    </div>
  {:else}
    <div class={['stage', metronome.heard && 'live']} style:--columns={now.columns} aria-hidden="true">
      <!-- New letters for each phrase, so none fades from the color of the one before it. -->
      {#key now.start}
        <div class="notes" style:--fade="{Math.min(noteSeconds, 0.25)}s">{@render letters(now.notes, current)}</div>
      {/key}
      <div class="line" style:width="{(now.notes.length / now.columns) * 100}%"><div style:transform="scaleX({played})"></div></div>
    </div>
  {/if}
  {#if pattern}
    <div class={['next', metronome.cueHidden && 'hidden']} aria-hidden="true">Next <div>{@render letters(next.notes)}</div></div>
  {/if}
</div>

<style>
  .sticking {
    --letter: 104px;
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 16px;
    min-height: 196px;
  }
  .stage {
    display: flex;
    flex: 1;
    flex-direction: column;
    justify-content: center;
    container-type: inline-size;
  }
  .count,
  .silent {
    align-items: center;
    color: var(--text-2);
  }
  .count strong {
    color: var(--text);
    font-size: var(--letter);
    font-weight: 600;
    line-height: 1;
  }
  .silent {
    gap: 8px;
  }
  .silent b {
    color: var(--text);
    font-size: 36px;
    font-weight: 600;
    line-height: 1.1;
  }
  .cycle {
    display: flex;
    gap: 4px;
    width: 180px;
    margin-top: 4px;
  }
  i {
    flex: 1;
    height: 8px;
    border-radius: 4px;
    background: var(--selected);
  }
  i.now {
    border: 2px solid var(--text);
    background: none;
  }
  .notes {
    display: grid;
    grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
    align-content: end;
    align-items: baseline;
    /* A beat of ghost notes only is as tall as any other. */
    min-height: 1em;
    /* Fills the column each note has. */
    font-size: min(120cqw / var(--columns), var(--letter));
    font-weight: 600;
    line-height: 1;
  }
  .hit {
    position: relative;
    display: flex;
    justify-content: center;
  }
  .notes .accent {
    color: var(--right);
  }
  .notes .accent.left {
    color: var(--left);
  }
  .notes .accent::before {
    content: '>';
    position: absolute;
    bottom: 100%;
    font-size: 24px;
    line-height: 20px;
  }
  .ghost {
    color: var(--text-3);
  }
  .notes .ghost {
    font-size: 0.58em;
  }
  /* While playing, color marks the current note. Accents keep their mark. */
  .live .notes .hit {
    color: var(--text-3);
    transition: color var(--fade) ease-out;
  }
  /* Lights at once, to stay in time with the sound. */
  .live .notes .current {
    transition: none;
  }
  .live .notes .right.current {
    color: var(--right);
  }
  .live .notes .left.current {
    color: var(--left);
  }
  .line {
    height: 4px;
    margin-top: 12px;
    background: linear-gradient(var(--selected), var(--selected)) center / 100% 2px no-repeat;
  }
  .line div {
    height: 100%;
    background: var(--text);
    transform-origin: left;
  }
  .next {
    display: flex;
    align-items: baseline;
    gap: 16px;
    color: var(--text-3);
    font-size: 14px;
  }
  .next div {
    display: flex;
    gap: 14px;
    font-size: 24px;
    font-weight: 600;
    line-height: 1;
  }
  .next .accent {
    color: var(--text);
  }
  .hidden {
    visibility: hidden;
  }
  @media (max-width: 999px) and (max-height: 740px) {
    .sticking {
      --letter: max(10vh, 56px);
      gap: 8px;
      min-height: 124px;
    }
    .silent {
      gap: 4px;
    }
    .silent b {
      font-size: 24px;
    }
    .cycle {
      margin-top: 0;
    }
    .line {
      margin-top: 4px;
    }
    .next div {
      font-size: 20px;
    }
  }
  @media (max-width: 999px) and (max-height: 500px) and (orientation: landscape) {
    .sticking {
      --letter: 84px;
    }
  }
  @media (min-width: 1000px) {
    .sticking {
      --letter: min(200px, 20vh);
      gap: 24px;
      max-height: 400px;
    }
    .line {
      margin-top: 16px;
    }
    .notes .accent::before {
      font-size: 32px;
      line-height: 24px;
    }
    .next div {
      gap: 20px;
      font-size: 32px;
    }
  }
</style>
