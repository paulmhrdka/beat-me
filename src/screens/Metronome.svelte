<script lang="ts">
  import type { Metronome } from '../metronome.svelte'
  import {
    MAX_BPM,
    MIN_BPM,
    SIGNATURES,
    TapTempo,
    clampBpm,
    nextBeatLevel,
    subdivisionsFor,
    trainerStatus,
    withPattern,
    withSignature,
  } from '../domain/metronome'
  import Icon from '../ui/Icon.svelte'
  import NoteStrip from '../ui/NoteStrip.svelte'
  import Pads from '../ui/Pads.svelte'
  import Select from '../ui/Select.svelte'
  import Slider from '../ui/Slider.svelte'
  import { shortcut } from '../ui/keys'
  import { wide } from '../ui/wide'
  import PatternPicker from './PatternPicker.svelte'

  let { metronome, onsettings }: { metronome: Metronome; onsettings: () => void } = $props()

  const settings = $derived(metronome.settings)
  const pattern = $derived(metronome.pattern)
  const trainer = $derived(settings.trainerOn ? settings.trainer : null)
  const step = $derived(trainer && trainerStatus(trainer, metronome.bar))
  const stopped = $derived(
    metronome.stopReason &&
      {
        'could not start': 'The sound could not start. Tap Start again.',
        'audio interrupted': 'Stopped because the sound was interrupted.',
        'left the app': 'Stopped because you left the app.',
        button: '',
        finished: '',
      }[metronome.stopReason],
  )
  const beatName = { accent: 'Accent', normal: 'Normal', muted: 'Muted' }
  const taps = new TapTempo()
  let picking = $state(false)

  function setBpm(bpm: number) {
    metronome.update({ bpm: clampBpm(bpm) })
  }

  function typeBpm(input: HTMLInputElement) {
    if (/^\d+$/.test(input.value.trim())) setBpm(Number(input.value))
    input.value = String(settings.bpm)
  }

  function tap(time: number) {
    const bpm = taps.tap(time)
    if (bpm) metronome.update({ bpm })
  }

  function press(event: KeyboardEvent) {
    const key = shortcut(event)
    if (key === ' ') metronome.toggle()
    else if (settings.trainerOn) return
    else if (key === 'ArrowUp') setBpm(settings.bpm + (event.shiftKey ? 5 : 1))
    else if (key === 'ArrowDown') setBpm(settings.bpm - (event.shiftKey ? 5 : 1))
    else if (key?.toLowerCase() === 't' && !event.repeat) tap(event.timeStamp)
    else return
    event.preventDefault()
  }

  function cycleBeat(index: number) {
    metronome.update({ beats: settings.beats.map((level, i) => (i === index ? nextBeatLevel(level) : level)) })
  }
</script>

{#snippet stepButton(amount: number)}
  <button class="control" aria-label="{amount > 0 ? 'Add' : 'Subtract'} {Math.abs(amount)} BPM" onclick={() => setBpm(settings.bpm + amount)}>
    {amount > 0 ? '+' : '−'}{Math.abs(amount)}
  </button>
{/snippet}

<svelte:window onkeydown={press} />

<main class="page tabbed">
  {#if !wide.current}
    <header>
      <h1>BeatMe</h1>
      <button class="round sound" aria-label="Click sound" aria-pressed={settings.clickOn} onclick={() => metronome.update({ clickOn: !settings.clickOn })}>
        <Icon name="click" />Click
      </button>
      <button class="round sound" aria-label="Hand sounds" aria-pressed={settings.handsOn} onclick={() => metronome.update({ handsOn: !settings.handsOn })}>
        <Icon name="hands" />Hand
      </button>
      <button class="round" aria-label="Settings" onclick={onsettings}><Icon name="settings" /></button>
    </header>
  {/if}

  <Pads {metronome} {pattern} />

  <button class="pattern" onclick={() => (picking = true)}>
    {#if pattern}<NoteStrip groups={pattern.groups} current={metronome.noteIndex} />{/if}
    <span class="caption">
      <span>{pattern ? `${pattern.name} · ${settings.subdivision}` : 'No pattern'}</span>
      <span class="change">{pattern ? 'Change' : 'Choose'}<Icon name="chevron" size={18} /></span>
    </span>
  </button>

  <div class="controls">
    <div class="speed">
      {#if trainer}
        <section class="trainer" aria-label="Speed trainer">
          <div>{step ? `In ${step.barsLeft} ${step.barsLeft === 1 ? 'bar' : 'bars'}` : 'Holding'}<b>{step ? step.next : trainer.target}</b></div>
          <div class="bpm"><strong>{metronome.playing && metronome.bpm ? metronome.bpm : trainer.start}</strong>BPM</div>
          <div>Target<b>{trainer.target}</b></div>
        </section>
        <div class="steps" aria-hidden="true">
          {#each { length: trainer.bars }, i}<i class={{ done: !step || (metronome.playing && !metronome.countingIn && i <= metronome.bar % trainer.bars) }}></i>{/each}
        </div>
      {:else}
        <section class="tempo" aria-label="Tempo">
          {@render stepButton(-5)}
          {@render stepButton(-1)}
          <label>
            <input
              inputmode="numeric"
              maxlength="3"
              autocomplete="off"
              aria-label="BPM"
              style:--digits={String(settings.bpm).length}
              value={settings.bpm}
              onfocus={(event) => event.currentTarget.select()}
              onblur={(event) => typeBpm(event.currentTarget)}
              onkeydown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
            />
            BPM
          </label>
          {@render stepButton(1)}
          {@render stepButton(5)}
        </section>
        <div class="slide"><Slider label="Tempo" min={MIN_BPM} max={MAX_BPM} value={settings.bpm} onchange={setBpm} /></div>
      {/if}
    </div>

    <div class="setup">
      <section class="choices">
        <div>
          <span>Time signature</span>
          <Select label="Time signature" value={settings.signature} options={SIGNATURES} onchange={(signature) => metronome.update(withSignature(settings, signature))} />
        </div>
        <div>
          <span>Subdivision</span>
          <Select label="Subdivision" value={settings.subdivision} options={subdivisionsFor(settings.signature)} onchange={(subdivision) => metronome.update({ subdivision })} />
        </div>
        <div>
          {#if !wide.current}<span>Tap</span>{/if}
          <!-- Pointer down is when the finger lands. A click comes later, and only counts from a keyboard. -->
          <button class="control" aria-label={wide.current ? undefined : 'Tap tempo'} disabled={settings.trainerOn} onpointerdown={(event) => tap(event.timeStamp)} onclick={(event) => event.detail === 0 && tap(event.timeStamp)}>
            <Icon name="tap" />{#if wide.current}Tap tempo<kbd aria-hidden="true">T</kbd>{/if}
          </button>
        </div>
      </section>

      <section class="beats" aria-label="Beats" style:--columns={settings.beats.length > 6 ? Math.ceil(settings.beats.length / 2) : settings.beats.length}>
        {#each settings.beats as level, i (i)}
          <button class={level} aria-label="Beat {i + 1}: {beatName[level]}" onclick={() => cycleBeat(i)}>
            <strong>{i + 1}</strong>
            {beatName[level]}
          </button>
        {/each}
      </section>

    </div>
  </div>

  {#if stopped}<p role="status">{stopped}</p>{/if}
  {#if metronome.tooShort}<p role="status">Practice for at least 1 minute to log it.</p>{/if}

  <button class="primary" onclick={() => metronome.toggle()}>
    <Icon name={metronome.playing ? 'stop' : 'play'} size={28} />
    {metronome.playing ? 'Stop' : 'Start'}<kbd aria-hidden="true">Space</kbd>
  </button>
</main>

{#if picking}
  <PatternPicker {metronome} selected={settings.patternId} onchoose={(pattern) => metronome.update(withPattern(settings, pattern))} onnone={() => metronome.update({ patternId: null })} onclose={() => (picking = false)} />
{/if}

<style>
  header {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  h1 {
    flex: 1;
    font-size: 18px;
    font-weight: 600;
  }
  .sound {
    display: flex;
    align-items: center;
    gap: 6px;
    width: auto;
    padding: 0 14px 0 12px;
    border-radius: 22px;
    font-size: 14px;
  }
  /* The line for a sound that is off stays on the icon. */
  .sound::after {
    top: 21px;
    left: 10px;
  }
  .controls {
    display: contents;
  }
  .speed,
  .setup {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
  }
  .pattern {
    display: grid;
    gap: 8px;
    padding: 8px 12px 10px;
    border-radius: 20px;
    background: var(--sunken);
    font-weight: 600;
  }
  .caption {
    display: flex;
    justify-content: space-between;
    font-weight: 500;
  }
  .change {
    display: flex;
    align-items: center;
    gap: 2px;
    color: var(--text-2);
  }
  .trainer {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    color: var(--text-2);
    font-size: 14px;
  }
  .trainer > div:last-child {
    text-align: right;
  }
  .trainer b {
    display: block;
    color: var(--text);
    font-size: 20px;
    font-weight: 600;
  }
  .bpm {
    text-align: center;
  }
  .bpm strong {
    display: block;
    color: var(--text);
    font-size: 64px;
    font-weight: 700;
    line-height: 60px;
  }
  .steps {
    display: flex;
    gap: 4px;
    padding: 13px 0;
  }
  .steps i {
    flex: 1;
    height: 6px;
    border-radius: 3px;
    background: var(--selected);
  }
  .steps .done {
    background: var(--text);
  }
  :disabled {
    opacity: 0.4;
  }
  .tempo {
    display: grid;
    grid-template-columns: 48px 48px minmax(0, 1fr) 48px 48px;
    align-items: center;
    gap: 8px;
  }
  .tempo label {
    display: grid;
    justify-items: center;
    color: var(--text-2);
    font-size: 13px;
  }
  .tempo input {
    width: 100%;
    height: 60px;
    border: 0;
    border-radius: 12px;
    padding: 0;
    background: none;
    color: var(--text);
    font-size: 64px;
    font-weight: 700;
    line-height: 60px;
    text-align: center;
  }
  .choices {
    display: grid;
    grid-template-columns: 1fr 1fr 80px;
    gap: 8px;
    color: var(--text-3);
    font-size: 13px;
  }
  .choices > div {
    display: grid;
    gap: 4px;
  }
  .choices button {
    color: var(--text);
  }
  .beats {
    display: grid;
    grid-template-columns: repeat(var(--columns), 1fr);
    gap: 8px;
  }
  .beats button {
    display: grid;
    align-content: center;
    min-height: 48px;
    border: 1px solid var(--border);
    border-radius: 12px;
    background: var(--raised);
    color: var(--text-2);
    font-size: 12px;
    line-height: 1.25;
  }
  .beats strong {
    color: var(--text);
    font-size: 16px;
    font-weight: 600;
  }
  .beats .accent {
    background: var(--selected);
    color: var(--text);
  }
  .beats .muted,
  .beats .muted strong {
    background: var(--sunken);
    color: var(--text-3);
  }
  p {
    color: var(--text-2);
    text-align: center;
  }
  .primary {
    /* Stays in reach when the page is taller than the screen. */
    position: sticky;
    bottom: var(--below);
    font-size: 20px;
  }
  /* Narrow phones: three digits still fit between the buttons. */
  @media (max-width: 389px) {
    .tempo {
      gap: 4px;
    }
    .tempo input {
      font-size: calc((100vw - 248px) / 2);
    }
  }
  /* Short phones: everything fits above the Start button. */
  @media (max-width: 999px) and (max-height: 740px) {
    main,
    .speed,
    .setup {
      gap: 8px;
    }
    .pattern {
      gap: 4px;
      padding-block: 4px 8px;
    }
    .tempo input {
      height: 52px;
      line-height: 52px;
    }
  }
  /* A phone on its side: what to play on the left, the controls on the right. */
  @media (max-width: 999px) and (max-height: 500px) and (orientation: landscape) {
    main {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      grid-template-rows: auto 1fr;
      column-gap: 16px;
      max-width: none;
      padding-right: max(20px, env(safe-area-inset-right));
      padding-left: max(20px, env(safe-area-inset-left));
    }
    header {
      grid-area: 1 / 2;
    }
    main > :global(.pads) {
      grid-area: 1 / 1 / 3 / 2;
    }
    .pattern,
    p,
    .primary {
      grid-column: 1;
    }
    .controls {
      display: grid;
      grid-area: 2 / 2 / span 3 / 3;
      align-content: space-between;
      gap: 4px;
    }
    .speed,
    .setup {
      gap: 4px;
    }
    .tempo {
      gap: 4px;
    }
    .tempo input {
      font-size: 48px;
      height: 44px;
      line-height: 44px;
    }
  }
  @media (min-width: 1000px) {
    main.page {
      gap: 24px;
      max-width: 880px !important;
    }
    .pattern {
      padding: 16px 16px 18px;
    }
    .caption {
      justify-content: center;
    }
    .change {
      display: none;
    }
    .controls {
      display: grid;
      grid-template-columns: 280px minmax(0, 1fr);
      gap: 24px;
    }
    .speed {
      grid-template-columns: repeat(4, 1fr);
      align-content: space-between;
      gap: 12px 8px;
    }
    .speed > * {
      grid-column: 1 / -1;
    }
    .tempo {
      display: contents;
    }
    .tempo label {
      display: flex;
      grid-column: 1 / -1;
      grid-row: 1;
      align-items: baseline;
      gap: 10px;
      font-size: 15px;
    }
    .tempo input {
      width: calc(var(--digits) * 1ch + 4px);
      height: 88px;
      font-size: 88px;
      line-height: 88px;
      text-align: left;
    }
    /* Room to type a longer number. */
    .tempo input:focus {
      width: 165px;
    }
    .slide {
      grid-row: 2;
    }
    .choices {
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }
    .choices > :last-child {
      grid-column: 1 / -1;
    }
    .choices button {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      font-size: 15px;
    }
  }
</style>
