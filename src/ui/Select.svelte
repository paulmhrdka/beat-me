<script lang="ts" generics="T extends string">
  import Icon from './Icon.svelte'

  let { label, value, options, onchange }: {
    label: string
    value: T
    options: readonly T[]
    onchange: (value: T) => void
  } = $props()
</script>

<div>
  <select aria-label={label} {value} onchange={(event) => onchange(event.currentTarget.value as T)}>
    {#each options as option (option)}
      <option>{option}</option>
    {/each}
  </select>
  <Icon name="unfold" size={16} />
</div>

<style>
  div {
    position: relative;
    display: flex;
    align-items: center;
    color: var(--text-3);
  }
  div > :global(span) {
    position: absolute;
    right: 12px;
    pointer-events: none;
  }
  select {
    appearance: none;
    width: 100%;
    height: 48px;
    padding: 0 36px 0 14px;
    border: 1px solid var(--border);
    border-radius: 12px;
    background: var(--raised);
    color: var(--text);
    /* Below 16px, iOS zooms the page when a field gets focus. */
    font-size: 16px;
  }
</style>
