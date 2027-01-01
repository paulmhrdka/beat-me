<script lang="ts">
  let { label, value, min, max, prefix = '', onchange }: {
    label: string
    value: number
    min: number
    max: number
    prefix?: string
    onchange: (value: number) => void
  } = $props()

  const text = $derived(`${prefix}${value}`)

  function commit(input: HTMLInputElement) {
    const typed = input.value.replace(/\D/g, '')
    if (typed) onchange(Math.min(max, Math.max(min, Number(typed))))
    input.value = text
  }
</script>

<label>
  <input
    inputmode="numeric"
    maxlength="4"
    autocomplete="off"
    value={text}
    onfocus={(event) => event.currentTarget.select()}
    onblur={(event) => commit(event.currentTarget)}
    onkeydown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
  />
  {label}
</label>

<style>
  label {
    display: grid;
    justify-items: center;
    padding: 8px 4px;
    border-radius: 12px;
    background: var(--sunken);
    color: var(--text-2);
    font-size: 13px;
    text-align: center;
  }
  input {
    width: 100%;
    height: 30px;
    padding: 0;
    border: 0;
    border-radius: 8px;
    background: none;
    color: var(--text);
    font-size: 22px;
    font-weight: 600;
    text-align: center;
  }
</style>
