<script lang="ts">
  import { MAX_BPM, MIN_BPM } from '../domain/metronome'
  import type { Trainer } from '../engine/timeline'
  import NumberField from './NumberField.svelte'

  let { trainer, onchange }: { trainer: Trainer; onchange: (trainer: Trainer) => void } = $props()

  function change(part: Partial<Trainer>) {
    const next = { ...trainer, ...part }
    onchange({ ...next, target: Math.max(next.start, next.target) })
  }
</script>

<div>
  <NumberField label="Start" min={MIN_BPM} max={MAX_BPM} value={trainer.start} onchange={(start) => change({ start })} />
  <NumberField label="Target" min={MIN_BPM} max={MAX_BPM} value={trainer.target} onchange={(target) => change({ target })} />
  <NumberField label="Step" prefix="+" min={1} max={50} value={trainer.step} onchange={(step) => change({ step })} />
  <NumberField label="Bars/step" min={1} max={32} value={trainer.bars} onchange={(bars) => change({ bars })} />
</div>

<style>
  div {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 8px;
  }
</style>
