<script lang="ts">
  import Sheet from './Sheet.svelte'

  let { title, text, confirm, cancel, onconfirm, onclose }: {
    title: string
    text: string
    confirm: string
    cancel: string
    onconfirm: () => void
    onclose: () => void
  } = $props()
</script>

<Sheet {title} {onclose}>
  <div>
    <p>{text}</p>
    <button class="primary danger" onclick={onconfirm}>{confirm}</button>
    <button class="control" onclick={onclose}>{cancel}</button>
  </div>
</Sheet>

<style>
  div {
    display: grid;
    gap: 12px;
    padding: 0 12px;
  }
  p {
    margin-bottom: 8px;
    color: var(--text-2);
  }
  .control {
    min-height: 56px;
    border-radius: 16px;
  }
</style>
