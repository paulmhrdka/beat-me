<script lang="ts">
  import { registerSW } from 'virtual:pwa-register'
  import { Metronome } from './metronome.svelte'
  import type { Data } from './domain/backup'
  import type { Session } from './domain/sessions'
  import { withPattern } from './domain/metronome'
  import { BUILT_IN_PATTERNS, isCustom, resizeNotes, type Pattern } from './domain/patterns'
  import MetronomeScreen from './screens/Metronome.svelte'
  import PatternDetail from './screens/PatternDetail.svelte'
  import PatternEditor from './screens/PatternEditor.svelte'
  import Patterns from './screens/Patterns.svelte'
  import Practice from './screens/Practice.svelte'
  import Progress from './screens/Progress.svelte'
  import Result from './screens/Result.svelte'
  import SessionEditor from './screens/SessionEditor.svelte'
  import SessionPlayer from './screens/SessionPlayer.svelte'
  import SettingsScreen from './screens/Settings.svelte'
  import InstallSheet from './ui/InstallSheet.svelte'
  import Library from './ui/Library.svelte'
  import TabBar, { type Tab } from './ui/TabBar.svelte'
  import TopBar from './ui/TopBar.svelte'
  import { wide } from './ui/wide'

  let { data }: { data: Data } = $props()

  // svelte-ignore state_referenced_locally
  const metronome = new Metronome(data)
  let tab = $state<Tab>('metronome')
  let inSettings = $state(false)
  let editing = $state.raw<{ title: string; pattern: Pattern } | null>(null)
  let editingSession = $state.raw<{ title: string; session: Session } | null>(null)
  let patternEditor = $state<PatternEditor>()
  let sessionEditor = $state<SessionEditor>()
  /** The pattern open in the desktop Patterns tab. */
  let viewedId = $state<string | null>(null)
  const viewed = $derived(
    [...BUILT_IN_PATTERNS, ...metronome.customPatterns].find((p) => p.id === viewedId) ?? metronome.pattern ?? BUILT_IN_PATTERNS[0]!,
  )
  let updateReady = $state(false)
  /** iPhone only: true or false there, missing elsewhere. */
  let askToInstall = $state((navigator as { standalone?: boolean }).standalone === false)
  let error = $state('')

  const applyUpdate = registerSW({ onNeedRefresh: () => (updateReady = true) })
  const editor = $derived(editing !== null || editingSession !== null)
  const question = $derived(metronome.questions[0])
  // Updating reloads the page, so it waits until nothing is playing, being edited or waiting for an answer.
  $effect(() => {
    if (updateReady && !metronome.playing && !metronome.session && !editor && !question) void applyUpdate(true)
  })

  function edit(title: string, pattern: Pattern) {
    if (metronome.playing) metronome.toggle()
    tab = 'patterns'
    editing = { title, pattern }
  }

  function editSession(title: string, session: Session) {
    if (metronome.playing) metronome.toggle()
    editingSession = { title, session }
  }

  /** iOS can leave a field open when a button is tapped, and fields apply their number when they close. */
  function closeField(event: PointerEvent) {
    const field = document.activeElement
    if (field instanceof HTMLInputElement && event.target !== field) field.blur()
  }

  const newPattern = () => edit('New pattern', { id: newId(), name: '', groups: [resizeNotes([], 4)], subdivision: '1/16' })
  const duplicate = (pattern: Pattern) => edit('New pattern', { ...pattern, id: newId(), name: `${pattern.name} copy` })

  /** Leaves an open editor first, which may ask about unsaved changes. */
  function go(action: () => void) {
    const editor = patternEditor ?? sessionEditor
    if (!editor) return action()
    editor.leave(() => {
      editing = null
      editingSession = null
      action()
    })
  }

  function view(pattern: Pattern) {
    if (editing?.pattern.id === pattern.id) return
    go(() => {
      if (metronome.preview) metronome.toggle()
      viewedId = pattern.id
      if (isCustom(pattern)) edit('Edit pattern', pattern)
    })
  }

  // Ids start with the time, so items stay in the order they were made.
  const newId = () => `custom-${Date.now()}`
</script>

<!-- Shown on screen because the phone has no console. -->
<svelte:window
  onerror={(event) => event instanceof ErrorEvent && (error = event.message)}
  onpointerdown={closeField}
  onunhandledrejection={(event) => (error = String(event.reason))}
/>

{#if error}<p role="alert">Error: {error}</p>{/if}
{#if wide.current}
  <TopBar
    {metronome}
    current={inSettings ? null : tab}
    bare={metronome.session !== null || question !== undefined}
    ontab={(next) => go(() => ((inSettings = false), (tab = next)))}
    onsettings={() => go(() => (inSettings = true))}
  />
{/if}
{#if metronome.session}
  <SessionPlayer {metronome} session={metronome.session} />
{:else if question}
  {#key question}<Result {metronome} {question} />{/key}
{:else if editingSession}
  <SessionEditor bind:this={sessionEditor} {metronome} {...editingSession} onclose={() => (editingSession = null)} />
{:else if editing}
  <div class="panelled">
    {#if wide.current}<Library {metronome} selected={editing.pattern.id} onchoose={view} onnew={() => go(newPattern)} />{/if}
    {#key editing.pattern.id}
      <PatternEditor bind:this={patternEditor} {metronome} {...editing} onclose={() => ((viewedId = editing!.pattern.id), (editing = null))} />
    {/key}
  </div>
{:else if inSettings}
  <SettingsScreen {metronome} onback={() => (inSettings = false)} />
{:else}
  {#if tab === 'metronome'}
    <div class="panelled">
      {#if wide.current}
        <Library
          {metronome}
          selected={metronome.settings.patternId}
          onchoose={(pattern) => metronome.update(withPattern(metronome.settings, pattern))}
          onnone={() => metronome.update({ patternId: null })}
          onnew={newPattern}
        />
      {/if}
      <MetronomeScreen {metronome} onsettings={() => (inSettings = true)} />
    </div>
  {:else if tab === 'patterns' && wide.current}
    <div class="panelled">
      <Library {metronome} selected={viewed.id} onchoose={view} onnew={newPattern} />
      <PatternDetail
        {metronome}
        pattern={viewed}
        onuse={() => (metronome.update(withPattern(metronome.settings, viewed)), (tab = 'metronome'))}
        onedit={() => edit('Edit pattern', viewed)}
        onduplicate={() => duplicate(viewed)}
      />
    </div>
  {:else if tab === 'patterns'}
    <Patterns
      {metronome}
      onchoose={() => (tab = 'metronome')}
      onnew={newPattern}
      onedit={(pattern) => edit('Edit pattern', pattern)}
      onduplicate={duplicate}
    />
  {:else if tab === 'progress'}
    <Progress {metronome} onpractice={() => (tab = 'practice')} />
  {:else}
    <Practice
      {metronome}
      onstart={() => (tab = 'metronome')}
      onnew={() => editSession('New session', { id: newId(), name: '', blocks: [] })}
      onedit={(session) => editSession('Edit session', session)}
      onduplicate={(session) => editSession('New session', { ...session, id: newId(), name: `${session.name} copy` })}
    />
  {/if}
  {#if !wide.current}<TabBar current={tab} onchange={(next) => (tab = next)} />{/if}
{/if}

{#if askToInstall && !metronome.session && (editor || question)}
  <InstallSheet onclose={() => (askToInstall = false)} />
{/if}

<style>
  p {
    padding: calc(env(safe-area-inset-top) + 8px) 20px 8px;
    color: #e25b4f;
    text-align: center;
  }
</style>
