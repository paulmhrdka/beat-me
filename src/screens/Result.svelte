<script lang="ts">
  import { MAX_BPM, MIN_BPM } from '../domain/metronome'
  import type { Metronome, Question } from '../metronome.svelte'
  import Icon from '../ui/Icon.svelte'

  let { metronome, question }: { metronome: Metronome; question: Question } = $props()

  // Each question gets its own copy of this screen.
  // svelte-ignore state_referenced_locally
  let bpm = $state(question.lastBpm)
  const last = $derived(question.fullStep ? 'Last full step' : 'Last BPM')
</script>

<main class="page">
  <header>
    <h1>{question.title}</h1>
    <p>{question.detail}</p>
  </header>
  <div class="played">
    {question.pattern.name} · {question.subdivision}
    <div class="bpm">
      <button class="control" aria-label="1 BPM slower" disabled={bpm <= MIN_BPM} onclick={() => bpm--}><Icon name="remove" /></button>
      <output>{bpm}</output>
      <button class="control" aria-label="1 BPM faster" disabled={bpm >= MAX_BPM} onclick={() => bpm++}><Icon name="add" /></button>
    </div>
    <small>{bpm === question.lastBpm ? last : `${last} was ${question.lastBpm}`}</small>
  </div>
  <h2>Was it clean?</h2>
  <button class="primary clean" onclick={() => metronome.answer({ clean: true, bpm })}><Icon name="check" size={22} />Clean</button>
  <button class="control" onclick={() => metronome.answer({ clean: false, bpm })}>Not yet</button>
  <button class="skip" onclick={() => metronome.answer(null)}>Skip</button>
</main>

<style>
  h1 {
    font-size: 24px;
    font-weight: 600;
  }
  p,
  small {
    color: var(--text-2);
    font-size: 14px;
  }
  .played {
    display: grid;
    flex: 1;
    align-content: center;
    justify-items: center;
    gap: 4px;
    font-size: 17px;
  }
  .bpm {
    display: grid;
    grid-template-columns: 56px 1fr 56px;
    align-items: center;
    width: 100%;
  }
  .bpm .control {
    min-height: 56px;
  }
  output {
    font-size: 120px;
    font-weight: 700;
    line-height: 1.1;
    text-align: center;
  }
  :disabled {
    opacity: 0.4;
  }
  h2 {
    font-size: 20px;
    font-weight: 600;
    text-align: center;
  }
  .clean {
    background: var(--clean);
  }
  .control {
    min-height: 60px;
    border-radius: 16px;
    font-size: 17px;
    font-weight: 600;
  }
  .skip {
    min-height: 48px;
    background: none;
    color: var(--text-2);
  }
  @media (min-width: 1000px) {
    main {
      justify-content: center;
      max-width: 536px;
    }
    .played {
      flex: none;
      margin: 24px 0;
    }
  }
</style>
