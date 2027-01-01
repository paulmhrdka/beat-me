<script lang="ts">
  import { BUILT_IN_PATTERNS } from '../domain/patterns'
  import { newBlock, tempoText, totalMinutes, type Block, type Session } from '../domain/sessions'
  import type { Metronome } from '../metronome.svelte'
  import ConfirmSheet from '../ui/ConfirmSheet.svelte'
  import Icon from '../ui/Icon.svelte'
  import Sheet from '../ui/Sheet.svelte'
  import { wide } from '../ui/wide'
  import BlockEditor from './BlockEditor.svelte'

  let { metronome, title, session, onclose }: {
    metronome: Metronome
    title: string
    /** The starting point. Nothing is stored until Save. */
    session: Session
    onclose: () => void
  } = $props()

  // svelte-ignore state_referenced_locally
  let draft = $state.raw(session)
  let editing = $state.raw<{ title: string; block: Block } | null>(null)
  /** On desktop a block is always open, next to the list. */
  const open = $derived(editing ?? (wide.current && draft.blocks[0] ? { title: 'Edit block', block: draft.blocks[0] } : null))
  const openIndex = $derived(draft.blocks.findIndex((block) => block.id === open?.block.id))
  let menu = $state<number | null>(null)
  let discarding = $state(false)
  let problem = $state('')
  let dragging = $state<string | null>(null)
  let list = $state<HTMLElement>()

  function setBlocks(blocks: Block[]) {
    draft = { ...draft, blocks }
    menu = null
    if (!blocks.some((block) => block.id === editing?.block.id)) editing = null
  }

  function move(from: number, to: number) {
    const blocks = [...draft.blocks]
    blocks.splice(to, 0, ...blocks.splice(from, 1))
    setBlocks(blocks)
  }

  function drag(event: PointerEvent) {
    if (!dragging || !list) return
    const { top, height } = list.getBoundingClientRect()
    const count = draft.blocks.length
    const to = Math.min(count - 1, Math.max(0, Math.floor(((event.clientY - top) / height) * count)))
    const from = draft.blocks.findIndex((block) => block.id === dragging)
    if (from !== to) move(from, to)
  }

  function saveBlock(block: Block) {
    const exists = draft.blocks.some((b) => b.id === block.id)
    setBlocks(exists ? draft.blocks.map((b) => (b.id === block.id ? block : b)) : [...draft.blocks, block])
    if (!wide.current) editing = null
  }

  function addBlock() {
    const block = newBlock(metronome.pattern ?? BUILT_IN_PATTERNS[0]!, metronome.settings)
    if (wide.current) setBlocks([...draft.blocks, block])
    editing = { title: 'New block', block }
  }

  let next = () => {}

  /** Continues with `then`, after asking if there are unsaved changes. */
  export function leave(then: () => void) {
    if (draft === session) return then()
    next = then
    discarding = true
  }

  async function save() {
    const name = draft.name.trim()
    problem = !name ? 'Enter a name to save the session.' : draft.blocks.length === 0 ? 'Add a block to save the session.' : ''
    if (problem) return
    await metronome.saveSession({ ...draft, name })
    onclose()
  }
</script>

<!-- On the window, because moving a row can end the browser's own tracking of the finger. -->
<svelte:window onpointermove={drag} onpointerup={() => (dragging = null)} onpointercancel={() => (dragging = null)} />

<div class="columns">
  {#if !editing || wide.current}
    <main class="page">
      <header>
        <button class="round" aria-label="Back" onclick={() => leave(onclose)}><Icon name="back" /></button>
        <h1>{title}</h1>
      </header>

      <label class="name">
        Name
        <input maxlength="40" autocomplete="off" value={draft.name} oninput={(event) => (draft = { ...draft, name: event.currentTarget.value })} />
      </label>

      <div class="heading"><span>Blocks</span><span>{totalMinutes(draft)} min total</span></div>
      <ul bind:this={list}>
        {#each draft.blocks as block, i (block.id)}
          <li class={{ dragging: dragging === block.id, open: wide.current && i === openIndex }}>
            <span class="handle" aria-hidden="true" onpointerdown={(event) => { event.preventDefault(); dragging = block.id }}><Icon name="drag" size={24} /></span>
            <button class="about" onclick={() => (editing = { title: 'Edit block', block })}>
              {block.pattern.name}
              <small>{block.subdivision} · {tempoText(block)}</small>
            </button>
            <span>{block.minutes} min</span>
            <button class="more" aria-label="More for block {i + 1}, {block.pattern.name}" onclick={() => (menu = i)}><Icon name="more" size={24} /></button>
          </li>
        {/each}
      </ul>
      <button class="control add" onclick={addBlock}>Add block</button>

      {#if problem}<p role="alert">{problem}</p>{/if}
      <button class="primary" onclick={save}>Save session</button>
    </main>
  {/if}
  {#if open}
    {#key open.block.id}
      <BlockEditor
        {metronome}
        title={wide.current && openIndex >= 0 ? `Block ${openIndex + 1} of ${draft.blocks.length}` : open.title}
        block={open.block}
        inline={wide.current}
        onsave={saveBlock}
        onback={() => (editing = null)}
      />
    {/key}
  {:else if wide.current}
    <p class="empty">Add a block to choose its pattern, length and tempo here.</p>
  {/if}
</div>

{#if menu !== null}
  {const index = $derived(menu)}
  {const blocks = $derived(draft.blocks)}
  <Sheet title={blocks[index]!.pattern.name} onclose={() => (menu = null)}>
    {#if index > 0}<button class="menu-item" onclick={() => move(index, index - 1)}>Move up</button>{/if}
    {#if index < blocks.length - 1}<button class="menu-item" onclick={() => move(index, index + 1)}>Move down</button>{/if}
    <button class="menu-item" onclick={() => setBlocks(blocks.toSpliced(index + 1, 0, { ...blocks[index]!, id: crypto.randomUUID() }))}>Duplicate</button>
    <button class="menu-item delete" onclick={() => setBlocks(blocks.toSpliced(index, 1))}>Delete</button>
  </Sheet>
{/if}
{#if discarding}
  <ConfirmSheet title="Discard changes?" text="Your changes to this session are not saved." confirm="Discard changes" cancel="Keep editing" onconfirm={() => next()} onclose={() => (discarding = false)} />
{/if}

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
  .heading {
    display: flex;
    justify-content: space-between;
    color: var(--text-2);
    font-size: 14px;
  }
  ul {
    display: grid;
    padding: 0;
    list-style: none;
  }
  li {
    display: flex;
    align-items: center;
    height: 72px;
    margin-bottom: 8px;
    border: 1px solid var(--border);
    border-radius: 16px;
    background: var(--surface);
  }
  .open {
    border-color: var(--selected);
    background: var(--raised);
  }
  .dragging {
    border-color: var(--text-3);
    background: var(--raised);
  }
  .handle {
    display: grid;
    place-items: center;
    width: 48px;
    height: 100%;
    color: var(--text-3);
    cursor: grab;
    touch-action: none;
  }
  li button {
    background: none;
  }
  .about {
    display: grid;
    flex: 1;
    align-content: center;
    gap: 2px;
    height: 100%;
    font-size: 16px;
    font-weight: 600;
    text-align: left;
  }
  small {
    color: var(--text-2);
    font-size: 13px;
    font-weight: 500;
  }
  .more {
    display: grid;
    place-items: center;
    width: 48px;
    height: 100%;
    color: var(--text-2);
  }
  .add {
    min-height: 56px;
    border-radius: 16px;
    font-size: 16px;
    font-weight: 600;
  }
  p {
    color: var(--danger);
  }
  .primary {
    margin-top: auto;
  }
  .empty {
    align-self: center;
    color: var(--text-2);
    text-align: center;
  }
</style>
