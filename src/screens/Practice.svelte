<script lang="ts">
  import { totalMinutes, type Session } from '../domain/sessions'
  import type { Metronome } from '../metronome.svelte'
  import ConfirmSheet from '../ui/ConfirmSheet.svelte'
  import GapCard from '../ui/GapCard.svelte'
  import Icon from '../ui/Icon.svelte'
  import Sheet from '../ui/Sheet.svelte'
  import Toggle from '../ui/Toggle.svelte'
  import TrainerFields from '../ui/TrainerFields.svelte'
  import { wide } from '../ui/wide'

  let { metronome, onstart, onnew, onedit, onduplicate }: {
    metronome: Metronome
    onstart: () => void
    onnew: () => void
    onedit: (session: Session) => void
    onduplicate: (session: Session) => void
  } = $props()

  const settings = $derived(metronome.settings)
  let menu = $state.raw<Session | null>(null)
  let deleting = $state.raw<Session | null>(null)

  function start() {
    metronome.toggle()
    if (metronome.playing) onstart()
  }

  async function remove(session: Session) {
    await metronome.deleteSession(session.id)
    deleting = null
  }
</script>

<main class="page tabbed columns">
  <div class="column">
    <h1>{wide.current ? 'Practice one pattern' : 'Practice'}</h1>
    <section class="card">
      <div class="card-title">
        <h2>Speed trainer</h2>
        <Toggle label="Speed trainer" checked={settings.trainerOn} onchange={(trainerOn) => metronome.update({ trainerOn })} />
      </div>
      <TrainerFields trainer={settings.trainer} onchange={(trainer) => metronome.update({ trainer })} />
    </section>
    <GapCard on={settings.gapOn} gap={settings.gap} onchange={(change) => metronome.update(change)} />

    <button class="primary" onclick={start}>
      <Icon name={metronome.playing ? 'stop' : 'play'} size={26} />
      {metronome.playing ? 'Stop' : `Start ${metronome.pattern?.name ?? 'metronome'}`}
    </button>

  </div>

  <div class="column">
    <h3>Saved sessions</h3>
    {#each metronome.sessions as session (session.id)}
      <div class="session">
        <button class="about" onclick={() => onedit(session)}>
          {session.name}
          <small>{session.blocks.length} {session.blocks.length === 1 ? 'block' : 'blocks'} · {totalMinutes(session)} min</small>
        </button>
        <button class="play" aria-label="Start {session.name}" onclick={() => metronome.startSession(session)}><Icon name="play" size={26} /></button>
        <button class="more" aria-label="More for {session.name}" onclick={() => (menu = session)}><Icon name="more" size={24} /></button>
      </div>
    {:else}
      <p>No sessions yet. Put patterns in order and play them hands-free.</p>
    {/each}
    <button class="control new" onclick={onnew}><Icon name="add" />New session</button>
  </div>
</main>

{#if menu}
  {const session = $derived(menu)}
  <Sheet title={session.name} onclose={() => (menu = null)}>
    <button class="menu-item" onclick={() => onedit(session)}>Edit</button>
    <button class="menu-item" onclick={() => onduplicate(session)}>Duplicate</button>
    <button class="menu-item delete" onclick={() => ((deleting = session), (menu = null))}>Delete</button>
  </Sheet>
{/if}
{#if deleting}
  {const session = $derived(deleting)}
  <ConfirmSheet title="Delete {session.name}?" text="This cannot be undone." confirm="Delete session" cancel="Keep session" onconfirm={() => remove(session)} onclose={() => (deleting = null)} />
{/if}

<style>
  h1 {
    font-size: 26px;
    font-weight: 600;
  }
  h3 {
    margin-top: 4px;
    color: var(--text-2);
    font-size: 14px;
    font-weight: 500;
  }
  p {
    color: var(--text-3);
  }
  .session {
    display: flex;
    align-items: center;
    padding: 0 4px 0 0;
    border: 1px solid var(--border);
    border-radius: 16px;
    background: var(--surface);
  }
  .session button {
    background: none;
  }
  .about {
    display: grid;
    flex: 1;
    gap: 2px;
    padding: 14px 16px;
    font-size: 16px;
    font-weight: 600;
    text-align: left;
  }
  small {
    color: var(--text-2);
    font-size: 14px;
    font-weight: 500;
  }
  .session .play {
    display: grid;
    place-items: center;
    width: 48px;
    height: 48px;
    border-radius: 50%;
    background: var(--raised);
  }
  .more {
    display: grid;
    place-items: center;
    width: 48px;
    height: 48px;
    color: var(--text-2);
  }
  .new {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
  }
  @media (min-width: 1000px) {
    h1,
    h3 {
      margin: 0;
      color: var(--text);
      font-size: 22px;
      font-weight: 600;
    }
  }
</style>
