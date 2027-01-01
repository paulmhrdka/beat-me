<script lang="ts" module>
  import add from '@material-symbols/svg-400/rounded/add.svg?raw'
  import addBox from '@material-symbols/svg-400/rounded/add_box.svg?raw'
  import back from '@material-symbols/svg-400/rounded/arrow_back.svg?raw'
  import check from '@material-symbols/svg-400/rounded/check.svg?raw'
  import chevron from '@material-symbols/svg-400/rounded/chevron_right.svg?raw'
  import click from '@material-symbols/svg-400/rounded/music_note.svg?raw'
  import drag from '@material-symbols/svg-400/rounded/drag_indicator.svg?raw'
  import hands from '@material-symbols/svg-400/rounded/graphic_eq.svg?raw'
  import list from '@material-symbols/svg-400/rounded/list_alt.svg?raw'
  import more from '@material-symbols/svg-400/rounded/more_vert.svg?raw'
  import pause from '@material-symbols/svg-400/rounded/pause-fill.svg?raw'
  import play from '@material-symbols/svg-400/rounded/play_arrow-fill.svg?raw'
  import progress from '@material-symbols/svg-400/rounded/monitoring.svg?raw'
  import remove from '@material-symbols/svg-400/rounded/remove.svg?raw'
  import restore from '@material-symbols/svg-400/rounded/restore_page.svg?raw'
  import settings from '@material-symbols/svg-400/rounded/settings.svg?raw'
  import share from '@material-symbols/svg-400/rounded/ios_share.svg?raw'
  import skip from '@material-symbols/svg-400/rounded/skip_next-fill.svg?raw'
  import stop from '@material-symbols/svg-400/rounded/stop-fill.svg?raw'
  import tap from '@material-symbols/svg-400/rounded/touch_app.svg?raw'
  import timer from '@material-symbols/svg-400/rounded/timer.svg?raw'
  import trash from '@material-symbols/svg-400/rounded/delete.svg?raw'
  import unfold from '@material-symbols/svg-400/rounded/unfold_more.svg?raw'

  const icons = { add, addBox, back, check, chevron, click, drag, hands, list, more, pause, play, progress, remove, restore, settings, share, skip, stop, tap, timer, trash, unfold }
</script>

<script lang="ts">
  let { name, size = 20 }: { name: keyof typeof icons; size?: number } = $props()
</script>

<span aria-hidden="true" style:width="{size}px" style:height="{size}px">{@html icons[name]}</span>

<style>
  span {
    display: block;
    flex: none;
  }
  span :global(svg) {
    display: block;
    width: 100%;
    height: 100%;
    fill: currentColor;
  }
</style>
