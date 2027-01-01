<script lang="ts">
  import type { Pattern } from '../domain/patterns'
  import type { Metronome } from '../metronome.svelte'

  let { metronome, pattern }: { metronome: Metronome; pattern: Pattern | null } = $props()

  const startsOn = $derived(pattern?.groups[0]![0]!.hand === 'L' ? 'left' : 'right')
  const gap = $derived(metronome.gap)
  const cycle = $derived(gap ? gap.sounding + gap.silent : 1)
  const place = $derived(metronome.bar % cycle)
</script>

{#if metronome.countingIn || (!pattern && !metronome.cueHidden)}
  <div class="pads count">
    <strong>{(metronome.beat ?? 0) + 1}</strong>
    <span>{!metronome.countingIn ? 'Beat' : pattern ? `Count-in, starts on ${startsOn}` : 'Count-in'}</span>
  </div>
{:else if metronome.cueHidden && gap}
  <div class="pads silent">
    <b>Silent bar</b>
    <span>Keep playing, sound returns {cycle - place === 1 ? 'next bar' : `in ${cycle - place} bars`}</span>
    <div class="cycle">
      {#each { length: cycle }, i}<i class={{ now: i === place }}></i>{/each}
    </div>
  </div>
{:else}
  <div class="pads" aria-hidden="true">
    {#each ['L', 'R'] as hand (hand)}
      <div class={['pad', metronome.lit === hand && [hand === 'L' ? 'left' : 'right', metronome.litLevel]]}>
        <strong>{hand}</strong>
        <span>{metronome.lit === hand ? { accent: 'Accent', normal: '', ghost: 'Ghost' }[metronome.litLevel] : ''}</span>
      </div>
    {/each}
  </div>
{/if}

<style>
  .pads {
    display: flex;
    flex: 1;
    gap: 12px;
    min-height: 120px;
    max-height: 340px;
  }
  .pad,
  .count,
  .silent {
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0;
    border: 1px solid var(--border);
    border-radius: 20px;
    background: var(--surface);
    color: var(--text-3);
  }
  strong {
    font-size: 100px;
    font-weight: 700;
    line-height: 1;
  }
  span {
    min-height: 20px;
  }
  .count,
  .silent {
    color: var(--text-2);
  }
  .count strong,
  .silent b {
    color: var(--text);
  }
  .silent {
    gap: 8px;
    border-style: dashed;
    border-color: var(--selected);
    background: none;
  }
  .silent b {
    font-size: 36px;
    font-weight: 600;
    line-height: 1.1;
  }
  .cycle {
    display: flex;
    gap: 6px;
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
  .right,
  .left {
    border-color: transparent;
    background: var(--right);
    color: var(--bg);
  }
  .left {
    background: var(--left);
  }
  .ghost {
    opacity: 0.6;
  }
  @media (max-width: 999px) and (max-height: 740px) {
    .pads {
      min-height: 64px;
    }
    .pad strong,
    .count strong {
      font-size: max(8vh, 52px);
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
  }
  @media (max-width: 999px) and (max-height: 500px) and (orientation: landscape) {
    .pad strong,
    .count strong {
      font-size: 68px;
    }
  }
  @media (min-width: 1000px) {
    .pads {
      gap: 16px;
    }
    strong {
      font-size: min(168px, 18vh);
    }
  }
</style>
