<script lang="ts">
  import Icon from './Icon.svelte'
  import Sheet from './Sheet.svelte'

  let { onclose }: { onclose: () => void } = $props()
</script>

<Sheet title="Install Paradido first" {onclose}>
  <div>
    <p>Safari and the installed app may keep separate data. Install before you save patterns or practice.</p>
    <ol>
      <li><Icon name="share" size={24} />Tap Share in Safari</li>
      <li><Icon name="addBox" size={24} />Tap Add to Home Screen</li>
      <li><Icon name="tap" size={24} />Open Paradido from the new icon</li>
    </ol>
    <button class="control" onclick={onclose}>Not now</button>
  </div>
</Sheet>

<style>
  div {
    display: grid;
    gap: 12px;
    padding: 0 12px;
  }
  p {
    color: var(--text-2);
  }
  ol {
    padding: 0;
    list-style: none;
  }
  li {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 52px;
    border-bottom: 1px solid var(--border);
  }
  .control {
    min-height: 56px;
    border-radius: 16px;
  }
</style>
