<script lang="ts">
  import { formatDay } from '../domain/progress'

  let { weeks }: { weeks: { week: number; bpm: number }[] } = $props()

  const LEFT = 40
  const RIGHT = 10
  const TOP = 10

  let width = $state(320)
  const large = $derived(width > 600)
  const height = $derived(large ? 240 : 136)
  const bottom = $derived(height - 28)
  let picked = $state<number | null>(null)

  const last = $derived(weeks.length - 1)
  const shown = $derived(weeks[picked ?? last] ?? weeks[last]!)
  const ticks = $derived.by(() => {
    const bpms = weeks.map((w) => w.bpm)
    const range = Math.max(...bpms) - Math.min(...bpms)
    const step = range <= 30 ? 10 : range <= 80 ? 20 : 50
    const low = Math.floor(Math.min(...bpms) / step) * step
    const high = Math.max(low + 2 * step, Math.ceil(Math.max(...bpms) / step) * step)
    return Array.from({ length: (high - low) / step + 1 }, (_, i) => low + i * step)
  })
  const points = $derived.by(() => {
    const first = weeks[0]!.week
    const time = weeks[last]!.week - first
    const [low, high] = [ticks[0]!, ticks.at(-1)!]
    return weeks.map(({ week, bpm }) => ({
      x: time === 0 ? (LEFT + width - RIGHT) / 2 : LEFT + 6 + ((week - first) / time) * (width - LEFT - RIGHT - 6),
      y: bottom - ((bpm - low) / (high - low)) * (bottom - TOP),
    }))
  })

  /** The last week, and earlier ones with room for their date. */
  const labelled = $derived.by(() => {
    const shown = [last]
    for (let i = last - 1; i >= 0; i--) if (points[shown[0]!]!.x - points[i]!.x >= 80) shown.unshift(i)
    return shown
  })

  function pick(event: PointerEvent & { currentTarget: SVGElement }) {
    const x = event.clientX - event.currentTarget.getBoundingClientRect().left
    const distance = (i: number) => Math.abs(points[i]!.x - x)
    picked = points.reduce((nearest, _, i) => (distance(i) < distance(nearest) ? i : nearest), 0)
  }
</script>

<p>Week of {formatDay(shown.week)}: <b>{shown.bpm} BPM</b></p>
<div bind:clientWidth={width}>
  <svg
    {width}
    {height}
    role="img"
    aria-label="Best clean BPM each week. {weeks.map((w) => `${formatDay(w.week)}: ${w.bpm}`).join(', ')}"
    onpointerdown={pick}
    onpointermove={pick}
  >
    {#each ticks as tick, i (tick)}
      {const y = $derived(bottom - (i / (ticks.length - 1)) * (bottom - TOP))}
      <line x1={LEFT} x2={width} y1={y} y2={y} />
      <text x="0" y={y + 4}>{tick}</text>
    {/each}
    <polyline points={points.map(({ x, y }) => `${x},${y}`).join(' ')} />
    {#each points as { x, y }, i (i)}
      <circle cx={x} cy={y} r={i === (picked ?? last) ? 6 : 4} />
    {/each}
    {#if large}
      {#each labelled as i (i)}<text x={points[i]!.x} y={height - 6} text-anchor={i === last ? 'end' : 'middle'} dx={i === last ? 10 : 0}>{formatDay(weeks[i]!.week)}</text>{/each}
    {:else}
      <text x={points[0]!.x} y={height - 6} text-anchor={last === 0 ? 'middle' : 'start'} dx={last === 0 ? 0 : -6}>{formatDay(weeks[0]!.week)}</text>
      {#if last > 0}<text x={width} y={height - 6} text-anchor="end">{formatDay(weeks[last]!.week)}</text>{/if}
    {/if}
  </svg>
</div>

<style>
  p {
    color: var(--text-2);
    font-size: 14px;
  }
  b {
    color: var(--text);
    font-weight: 600;
  }
  svg {
    display: block;
    overflow: visible;
    touch-action: pan-y;
  }
  line {
    stroke: var(--border);
  }
  text {
    fill: var(--text-3);
    font-size: 13px;
  }
  polyline {
    fill: none;
    stroke: var(--clean);
    stroke-linejoin: round;
    stroke-width: 2;
  }
  circle {
    fill: var(--clean);
    stroke: var(--surface);
    stroke-width: 2;
  }
</style>
