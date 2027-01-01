import { expect, test } from '@playwright/test'

for (const [bpm, perBeat] of [[80, 4], [120, 4], [260, 4], [260, 8]] as const) {
  test(`rendered notes land within 2 ms for 10 minutes at ${bpm} BPM in 1/${perBeat * 4}`, async ({ page }) => {
    // Rendering 10 minutes of audio is slow on CI machines.
    test.setTimeout(120_000)
    await page.goto('/')
    const result = await page.evaluate(async ([bpm, perBeat]) => {
      const load = (path: string) => import(/* @vite-ignore */ path)
      const { Scheduler } = await load('/src/engine/scheduler.ts')
      const { bookSound, createSounds } = await load('/src/engine/sounds.ts')
      const seconds = 600
      const rate = 44100
      const setup = {
        beatTicks: 24,
        beats: ['accent', 'normal', 'normal', 'normal'],
        noteTicks: 24 / perBeat,
        pattern: [...'RLRRLRLL'].map((hand, i) => ({ hand, level: i % 4 ? 'normal' : 'accent' })),
        countInBars: 0,
        bpm,
        trainer: null,
        gap: null,
        bars: null,
        firstBar: 0,
        block: 0,
      }
      const booked: { event: unknown; time: number }[] = []
      const scheduler = new Scheduler([setup], 0.1, (event: unknown, time: number) => {
        booked.push({ event, time })
        return () => {}
      })
      for (let now = 0; now < seconds; now += 0.025) scheduler.pump(now)

      // Expected times come from the BPM alone, not from the engine.
      const step = 60 / bpm / perBeat
      const count = Math.floor((seconds - 0.1) / step)
      let worstMs = 0
      let missing = 0
      // One 10-minute render is very slow with thousands of sounds, so render it in pieces.
      const piece = 10
      const lead = 0.05
      for (let start = 0; start < seconds; start += piece) {
        const offset = start - lead
        const context = new OfflineAudioContext(1, (piece + 2 * lead) * rate, rate)
        const sounds = createSounds(context)
        for (const { event, time } of booked) {
          if (time >= start && time < start + piece) {
            bookSound(context, context.destination, sounds, 'Woodblock', event, time - offset)
          }
        }
        const data = (await context.startRendering()).getChannelData(0)
        for (let i = Math.max(0, Math.ceil((start - 0.1) / step)); i < count; i++) {
          const expected = 0.1 + i * step
          if (expected >= start + piece) break
          const from = Math.round((expected - offset - 0.01) * rate)
          const to = from + Math.round(0.02 * rate)
          let onset = from
          while (onset < to && Math.abs(data[onset]!) < 0.1) onset++
          if (onset === to) missing++
          else worstMs = Math.max(worstMs, Math.abs(onset / rate + offset - expected) * 1000)
        }
      }
      return { count, missing, worstMs }
    }, [bpm, perBeat] as const)
    console.log(`${bpm} BPM in 1/${perBeat * 4}: ${result.count} notes, worst error ${result.worstMs.toFixed(3)} ms`)
    expect(result.missing).toBe(0)
    expect(result.worstMs).toBeLessThan(2)
  })
}
