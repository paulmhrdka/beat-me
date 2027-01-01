<script lang="ts">
  let { label, value, min, max, onchange }: {
    label: string
    value: number
    min: number
    max: number
    onchange: (value: number) => void
  } = $props()
</script>

<input
  type="range"
  aria-label={label}
  {min}
  {max}
  {value}
  style:--fill="{((value - min) / (max - min)) * 100}%"
  oninput={(event) => onchange(event.currentTarget.valueAsNumber)}
/>

<style>
  input {
    --thumb: 24px;
    appearance: none;
    display: block;
    width: 100%;
    height: 32px;
    margin: 0;
    background: none;
  }
  input::-webkit-slider-runnable-track {
    height: 6px;
    border-radius: 3px;
    background: linear-gradient(var(--text) 0 0) 0 / var(--fill) 100% no-repeat, var(--raised);
  }
  input::-webkit-slider-thumb {
    appearance: none;
    width: var(--thumb);
    height: var(--thumb);
    margin-top: -9px;
    border-radius: 50%;
    background: var(--text);
  }
  input::-moz-range-track {
    height: 6px;
    border-radius: 3px;
    background: var(--raised);
  }
  input::-moz-range-progress {
    height: 6px;
    border-radius: 3px;
    background: var(--text);
  }
  input::-moz-range-thumb {
    width: var(--thumb);
    height: var(--thumb);
    border: 0;
    border-radius: 50%;
    background: var(--text);
  }
</style>
