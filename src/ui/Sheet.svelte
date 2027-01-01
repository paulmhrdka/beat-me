<script lang="ts">
  import type { Snippet } from 'svelte'

  let { title, onclose, children }: { title: string; onclose: () => void; children: Snippet } = $props()

  function open(dialog: HTMLDialogElement) {
    dialog.showModal()
    // Otherwise the first button looks selected.
    dialog.focus()
  }
</script>

<!-- A tap on the dark area lands on the dialog itself. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog {@attach open} tabindex="-1" aria-label={title} {onclose} onclick={(event) => event.target === event.currentTarget && onclose()}>
  <div>
    <h2>{title}</h2>
    {@render children()}
  </div>
</dialog>

<style>
  dialog {
    width: 100%;
    max-width: 480px;
    max-height: 85dvh;
    margin: auto auto 0;
    padding: 0;
    border: 1px solid var(--border);
    border-bottom: 0;
    border-radius: 24px 24px 0 0;
    background: var(--surface);
    color: var(--text);
    outline: none;
    overscroll-behavior: contain;
  }
  dialog::backdrop {
    background: rgb(0 0 0 / 0.6);
  }
  div {
    display: grid;
    gap: 2px;
    padding: 20px 12px calc(env(safe-area-inset-bottom) + 12px);
  }
  h2 {
    padding: 0 12px 8px;
    font-size: 18px;
    font-weight: 600;
  }
  @media (min-width: 1000px) {
    dialog {
      max-width: 440px;
      margin: auto;
      border-bottom: 1px solid var(--border);
      border-radius: 20px;
    }
  }
</style>
