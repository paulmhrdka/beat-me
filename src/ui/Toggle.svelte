<script lang="ts">
  let { label, checked, onchange }: { label: string; checked: boolean; onchange: (checked: boolean) => void } = $props()
</script>

<button role="switch" aria-checked={checked} aria-label={label} onclick={() => onchange(!checked)}><span></span></button>

<style>
  button {
    flex: none;
    width: 52px;
    height: 32px;
    padding: 4px;
    border-radius: 16px;
    background: var(--selected);
  }
  span {
    display: block;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    background: var(--text);
  }
  [aria-checked='true'] {
    background: var(--text);
  }
  [aria-checked='true'] span {
    background: var(--bg);
    transform: translateX(20px);
  }
  @media (prefers-reduced-motion: no-preference) {
    span {
      transition: transform 0.15s;
    }
  }
</style>
