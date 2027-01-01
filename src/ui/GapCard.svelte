<script lang="ts">
  import type { Gap } from '../engine/timeline'
  import NumberField from './NumberField.svelte'
  import Toggle from './Toggle.svelte'

  let { on, gap, onchange }: { on: boolean; gap: Gap; onchange: (change: { gapOn?: boolean; gap?: Gap }) => void } = $props()
</script>

<section class="card">
  <div class="card-title">
    <h2>Gap click</h2>
    <Toggle label="Gap click" checked={on} onchange={(gapOn) => onchange({ gapOn })} />
  </div>
  <div class="fields">
    <NumberField label="Sounding bars" min={1} max={8} value={gap.sounding} onchange={(sounding) => onchange({ gap: { ...gap, sounding } })} />
    <NumberField label="Silent bars" min={1} max={8} value={gap.silent} onchange={(silent) => onchange({ gap: { ...gap, silent } })} />
  </div>
</section>

<style>
  .fields {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }
</style>
