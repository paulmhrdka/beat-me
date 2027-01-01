<script lang="ts">
  import { subdivisionsFor, type Subdivision } from '../domain/metronome'
  import { MAX_NOTES, MIN_NOTES, groupNotes, resizeNotes, type Pattern } from '../domain/patterns'
  import type { Note } from '../engine/timeline'
  import type { Metronome } from '../metronome.svelte'
  import ConfirmSheet from '../ui/ConfirmSheet.svelte'
  import Icon from '../ui/Icon.svelte'
  import Select from '../ui/Select.svelte'
  import { wide } from '../ui/wide'

  let { metronome, title, pattern, onclose }: {
    metronome: Metronome
    title: string
    /** The starting point. Nothing is stored until Save. */
    pattern: Pattern
    onclose: () => void
  } = $props()

  // The editor works on a copy, so later changes to the prop do not matter.
  // svelte-ignore state_referenced_locally
  let draft = $state.raw(pattern)
  let selected = $state(0)
  let asking = $state<'discard' | 'delete' | null>(null)
  let nameMissing = $state(false)

  const notes = $derived(draft.groups.flat())
  const note = $derived(notes[selected]!)
  const saved = $derived(metronome.customPatterns.some((p) => p.id === draft.id))

  function change(notes: Note[], subdivision: Subdivision = draft.subdivision) {
    draft = { ...draft, subdivision, groups: groupNotes(notes, subdivision) }
    selected = Math.min(selected, notes.length - 1)
    if (metronome.preview) metronome.playPreview(draft)
  }

  function changeNote(part: Partial<Note>) {
    change(notes.map((other, i) => (i === selected ? { ...other, ...part } : other)))
  }

  let next = () => {}

  function finish(then: () => void) {
    if (metronome.playing) metronome.toggle()
    then()
  }

  /** Continues with `then`, after asking if there are unsaved changes. */
  export function leave(then: () => void) {
    if (draft === pattern) return finish(then)
    next = then
    asking = 'discard'
  }

  async function save() {
    const name = draft.name.trim()
    nameMissing = !name
    if (nameMissing) return
    await metronome.savePattern({ ...draft, name })
    finish(onclose)
  }

  async function remove() {
    await metronome.deletePattern(draft.id)
    finish(onclose)
  }
</script>

<main class="page">
  <header>
    {#if !wide.current}<button class="round" aria-label="Back" onclick={() => leave(onclose)}><Icon name="back" /></button>{/if}
    <h1>{title}</h1>
  </header>

  <label class="name">
    Name
    <input maxlength="40" autocomplete="off" value={draft.name} aria-invalid={nameMissing} oninput={(event) => (draft = { ...draft, name: event.currentTarget.value })} />
  </label>
  {#if nameMissing}<p class="missing" role="alert">Enter a name to save the pattern.</p>{/if}

  <div class="row">
    <span>Number of notes</span>
    <div class="stepper">
      <button class="control" aria-label="Remove a note" disabled={notes.length <= MIN_NOTES} onclick={() => change(resizeNotes(notes, notes.length - 1))}><Icon name="remove" /></button>
      <output>{notes.length}</output>
      <button class="control" aria-label="Add a note" disabled={notes.length >= MAX_NOTES} onclick={() => change(resizeNotes(notes, notes.length + 1))}><Icon name="add" /></button>
    </div>
  </div>

  <p>{wide.current ? 'Click' : 'Tap'} a note to edit it</p>
  <div class="grid">
    {#each notes as { hand, level }, i (i)}
      <button
        class={[hand === 'R' ? 'right' : 'left', level, metronome.noteIndex === i && 'current']}
        aria-label="Note {i + 1}: {hand === 'R' ? 'right' : 'left'}, {level}"
        aria-pressed={i === selected}
        onclick={() => (selected = i)}
      >
        {level === 'ghost' ? `(${hand})` : hand}
      </button>
    {/each}
  </div>

  <div class={['segments', 'hands', note.hand]} role="group" aria-label="Hand">
    <button aria-pressed={note.hand === 'L'} onclick={() => changeNote({ hand: 'L' })}>Left</button>
    <button aria-pressed={note.hand === 'R'} onclick={() => changeNote({ hand: 'R' })}>Right</button>
  </div>
  <div class="segments" role="group" aria-label="Loudness">
    <button aria-pressed={note.level === 'ghost'} onclick={() => changeNote({ level: 'ghost' })}>Ghost</button>
    <button aria-pressed={note.level === 'normal'} onclick={() => changeNote({ level: 'normal' })}>Normal</button>
    <button aria-pressed={note.level === 'accent'} onclick={() => changeNote({ level: 'accent' })}>Accent</button>
  </div>

  <div class="row">
    <span>Suggested subdivision</span>
    <div class="subdivision">
      <Select label="Suggested subdivision" value={draft.subdivision} options={subdivisionsFor('4/4')} onchange={(subdivision) => change(notes, subdivision)} />
    </div>
  </div>

  <div class="actions">
    <button class="control preview" onclick={() => (metronome.playing ? metronome.toggle() : metronome.playPreview(draft))}>
      <Icon name={metronome.playing ? 'stop' : 'play'} />{metronome.playing ? 'Stop preview' : 'Play preview'}
    </button>
    {#if saved}
      <button class="control delete" aria-label="Delete pattern" onclick={() => (asking = 'delete')}><Icon name="trash" /></button>
    {/if}
  </div>
  <button class="primary" onclick={save}>Save pattern</button>
</main>

{#if asking === 'delete'}
  <ConfirmSheet title="Delete {pattern.name}?" text="Your past log entries for this pattern stay in Progress." confirm="Delete pattern" cancel="Keep pattern" onconfirm={remove} onclose={() => (asking = null)} />
{:else if asking === 'discard'}
  <ConfirmSheet title="Discard changes?" text="Your changes to this pattern are not saved." confirm="Discard changes" cancel="Keep editing" onconfirm={() => finish(next)} onclose={() => (asking = null)} />
{/if}

<style>
  header,
  .row,
  .stepper,
  .actions,
  .preview {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  h1 {
    font-size: 22px;
    font-weight: 600;
  }
  .name {
    display: grid;
    gap: 4px;
    color: var(--text-2);
    font-size: 14px;
  }
  input {
    height: 48px;
    padding: 0 16px;
    border: 1px solid var(--border);
    border-radius: 12px;
    background: var(--raised);
    color: var(--text);
    font-size: 16px;
  }
  p {
    color: var(--text-2);
    font-size: 14px;
  }
  .missing {
    color: var(--danger);
  }
  .row {
    justify-content: space-between;
  }
  .stepper .control {
    width: 48px;
  }
  .stepper output {
    min-width: 24px;
    font-size: 20px;
    font-weight: 600;
    text-align: center;
  }
  :disabled {
    opacity: 0.4;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 8px;
  }
  .grid button {
    position: relative;
    height: 64px;
    border-radius: 12px;
    font-size: 26px;
    font-weight: 600;
  }
  .grid .accent::before {
    content: '>';
    position: absolute;
    top: 3px;
    left: 0;
    width: 100%;
    font-size: 14px;
    line-height: 14px;
  }
  .grid [aria-pressed='true'] {
    box-shadow: inset 0 0 0 2px var(--text);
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
  .right.current {
    background: var(--right);
  }
  .left.current {
    background: var(--left);
  }
  .hands [aria-pressed='true'] {
    background: var(--right);
    color: var(--bg);
  }
  .hands.L [aria-pressed='true'] {
    background: var(--left);
  }
  .subdivision {
    width: 140px;
  }
  .preview {
    flex: 1;
    justify-content: center;
    gap: 8px;
  }
  .delete {
    width: 48px;
    color: var(--danger);
  }
</style>
