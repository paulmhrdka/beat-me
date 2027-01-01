<script lang="ts">
  import type { Pattern } from '../domain/patterns'
  import type { Metronome } from '../metronome.svelte'
  import PatternList from '../ui/PatternList.svelte'
  import Sheet from '../ui/Sheet.svelte'

  let { metronome, selected, onchoose, onnone, onclose }: {
    metronome: Metronome
    selected: string | null
    onchoose: (pattern: Pattern) => void
    /** Offers "No pattern". */
    onnone?: () => void
    onclose: () => void
  } = $props()
</script>

<Sheet title="Pattern" {onclose}>
  <PatternList {metronome} {selected} onchoose={(pattern) => (onchoose(pattern), onclose())} onnone={onnone && (() => (onnone(), onclose()))} />
</Sheet>
