<script lang="ts">
  import { trainerStatus } from '../domain/metronome'
  import { formatTime, tempoText, totalMinutes, type Session } from '../domain/sessions'
  import type { Metronome } from '../metronome.svelte'
  import ConfirmSheet from '../ui/ConfirmSheet.svelte'
  import Icon from '../ui/Icon.svelte'
  import NoteStrip from '../ui/NoteStrip.svelte'
  import Pads from '../ui/Pads.svelte'
  import { shortcut } from '../ui/keys'
  import { wide } from '../ui/wide'

  let { metronome, session }: { metronome: Metronome; session: Session } = $props()

  const block = $derived(session.blocks[metronome.blockIndex]!)
  const next = $derived(session.blocks[metronome.blockIndex + 1])
  const step = $derived(block.trainerOn ? trainerStatus(block.trainer, metronome.bar) : null)
  let ending = $state(false)

  function press(event: KeyboardEvent) {
    if (metronome.sessionDone || shortcut(event) !== ' ') return
    event.preventDefault()
    metronome.toggle()
  }
</script>

<svelte:window onkeydown={press} />

{#if metronome.sessionDone}
  <main class="page done">
    <h1>Session complete</h1>
    <p>{session.name}</p>
    <button class="primary" onclick={() => metronome.closeSession()}>Done</button>
  </main>
{:else}
  <div class="panelled">
    {#if wide.current}
      <aside class="panel">
        <header>
          <h2>{session.name}</h2>
          <p>Block {metronome.blockIndex + 1} of {session.blocks.length} · {totalMinutes(session)} min</p>
        </header>
        <ol>
          {#each session.blocks as item, i (item.id)}
            <li aria-current={i === metronome.blockIndex ? 'step' : undefined}>
              <span>{item.pattern.name}<small>{item.subdivision} · {tempoText(item)}</small></span>
              {i < metronome.blockIndex ? 'Done' : `${item.minutes} min`}
            </li>
          {/each}
        </ol>
      </aside>
    {/if}
    <main class="page">
      {#if !wide.current}
        <header>
          <h1>{session.name}</h1>
          <p>Block {metronome.blockIndex + 1} of {session.blocks.length}</p>
        </header>
      {/if}
      <Pads {metronome} pattern={block.pattern} />
      <div class="strip">
        <NoteStrip groups={block.pattern.groups} current={metronome.noteIndex} />
        {block.pattern.name} · {block.subdivision}
      </div>
      <div class="numbers">
        <div>
          <strong>{metronome.bpm}</strong>
          <span>{step ? `BPM, ${step.next} in ${step.barsLeft} ${step.barsLeft === 1 ? 'bar' : 'bars'}` : 'BPM'}</span>
        </div>
        <div><strong role="timer">{formatTime(metronome.secondsLeft)}</strong><span>Left in block</span></div>
      </div>
      <div class="progress"><div style:width="{100 - (metronome.secondsLeft / (block.minutes * 60)) * 100}%"></div></div>
      {#if !wide.current}
        <p class="next">
          <span>Next</span><br />
          {next ? `${next.pattern.name} · ${next.subdivision} · ${tempoText(next)}` : 'Nothing, this is the last block'}
        </p>
      {/if}
      {#if metronome.stopReason && metronome.stopReason !== 'button'}
        <p role="status">{metronome.stopReason === 'could not start' ? 'The sound could not start. Tap Resume.' : 'Paused because the app was interrupted.'}</p>
      {/if}
      <div class="controls">
        <button class="control" onclick={() => (ending = true)}><Icon name="stop" size={24} />End</button>
        <button class="primary" onclick={() => metronome.toggle()}>
          <Icon name={metronome.playing ? 'pause' : 'play'} size={26} />
          {metronome.playing ? 'Pause' : 'Resume'}<kbd aria-hidden="true">Space</kbd>
        </button>
        <button class="control" onclick={() => metronome.skipBlock()}><Icon name="skip" size={24} />Skip</button>
      </div>
    </main>
  </div>
{/if}

{#if ending}
  <ConfirmSheet title="End this session?" text="You cannot resume it from here." confirm="End session" cancel="Keep playing" onconfirm={() => metronome.endSession()} onclose={() => (ending = false)} />
{/if}

<style>
  h1 {
    font-size: 20px;
    font-weight: 600;
  }
  p {
    color: var(--text-2);
    font-size: 14px;
  }
  .strip {
    display: grid;
    gap: 8px;
    padding: 8px 12px 12px;
    border-radius: 20px;
    background: var(--sunken);
    text-align: center;
  }
  .numbers {
    display: grid;
    grid-template-columns: 1fr 1fr;
    text-align: center;
  }
  strong {
    display: block;
    font-size: 52px;
    font-weight: 700;
    line-height: 1.05;
  }
  .numbers span {
    color: var(--text-2);
    font-size: 14px;
  }
  .progress {
    height: 6px;
    overflow: hidden;
    border-radius: 3px;
    background: var(--raised);
  }
  .progress div {
    height: 100%;
    background: var(--text);
  }
  .next span {
    color: var(--text-3);
  }
  .controls {
    display: grid;
    grid-template-columns: 72px 1fr 72px;
    gap: 12px;
  }
  .controls button {
    min-height: 72px;
  }
  .controls .control {
    align-content: center;
    gap: 2px;
    border-radius: 16px;
  }
  .done {
    justify-content: center;
    text-align: center;
  }
  .done .primary {
    margin-top: 24px;
  }
  @media (min-width: 1000px) {
    main:not(.done) {
      gap: 24px;
      max-width: 880px !important;
    }
    .panel p {
      padding: 2px 12px 0;
    }
    .strip {
      padding: 16px 16px 20px;
    }
    ol {
      display: grid;
      gap: 4px;
      padding: 0;
      list-style: none;
    }
    li {
      display: flex;
      align-items: center;
      justify-content: space-between;
      min-height: 56px;
      padding: 0 12px;
      border-radius: 12px;
      color: var(--text-2);
    }
    li small {
      display: block;
      color: var(--text-3);
      font-size: 13px;
    }
    li[aria-current] {
      background: var(--raised);
      color: var(--text);
    }
  }
</style>
