<script lang="ts">
  import type { Metronome } from '../metronome.svelte'
  import { CLICK_SOUNDS } from '../engine/sounds'
  import BackupCard from '../ui/BackupCard.svelte'
  import Icon from '../ui/Icon.svelte'
  import Select from '../ui/Select.svelte'
  import Slider from '../ui/Slider.svelte'
  import Toggle from '../ui/Toggle.svelte'

  let { metronome, onback }: { metronome: Metronome; onback: () => void } = $props()
  const settings = $derived(metronome.settings)
</script>

<main class="page">
  <header>
    <button class="round" aria-label="Back" onclick={onback}><Icon name="back" /></button>
    <h1>Settings</h1>
  </header>

  <h2>Sound</h2>
  <section>
    <div class="row">
      <span>Click sound</span>
      <div class="sound">
        <Select label="Click sound" value={settings.clickSound} options={CLICK_SOUNDS} onchange={(clickSound) => metronome.update({ clickSound })} />
      </div>
    </div>
    <div class="volume">
      <div class="row"><span>Click volume</span><small>{settings.clickOn ? `${settings.clickVolume}%` : 'Off'}</small></div>
      <Slider label="Click volume" min={0} max={100} value={settings.clickVolume} onchange={(clickVolume) => metronome.update({ clickVolume, clickOn: true })} />
    </div>
    <div class="volume">
      <div class="row"><span>Hand sound volume</span><small>{settings.handsOn ? `${settings.handVolume}%` : 'Off'}</small></div>
      <Slider label="Hand sound volume" min={0} max={100} value={settings.handVolume} onchange={(handVolume) => metronome.update({ handVolume, handsOn: true })} />
    </div>
  </section>

  <h2>Metronome</h2>
  <section>
    <span id="count-in">Count-in</span>
    <div class="segments" role="group" aria-labelledby="count-in">
      {#each [0, 1, 2] as bars (bars)}
        <button aria-pressed={settings.countInBars === bars} onclick={() => metronome.update({ countInBars: bars })}>
          {bars} {bars === 1 ? 'bar' : 'bars'}
        </button>
      {/each}
    </div>
    <div class="row">
      <span>Show L/R cue in silent bars</span>
      <Toggle label="Show L/R cue in silent bars" checked={settings.cueInSilentBars} onchange={(cueInSilentBars) => metronome.update({ cueInSilentBars })} />
    </div>
  </section>

  <h2>Backup</h2>
  <BackupCard {metronome} />
</main>

<style>
  header {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  h1 {
    font-size: 22px;
    font-weight: 600;
  }
  h2 {
    margin-top: 4px;
    color: var(--text-3);
    font-size: 14px;
    font-weight: 500;
  }
  section {
    display: grid;
    gap: 12px;
    padding: 16px;
    border: 1px solid var(--border);
    border-radius: 20px;
    background: var(--surface);
  }
  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .sound {
    width: 150px;
  }
  small {
    color: var(--text-2);
    font-size: 14px;
  }
</style>
