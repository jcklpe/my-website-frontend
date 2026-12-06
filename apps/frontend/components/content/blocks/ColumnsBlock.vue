<script setup lang="ts">
  import type { GutenbergBlock } from '~/types/wordpress';
  import {
    extractAttribute,
    extractRootElement,
    removeWordPressFrontendClasses,
  } from '~/utils/block-html';
  import ColumnBlock from './ColumnBlock.vue';

  const props = defineProps<{
    block: GutenbergBlock;
    allBlocks: GutenbergBlock[];
  }>();

  const root = computed(() =>
    extractRootElement(props.block.renderedHtml, 'div'),
  );
  const sectionClass = computed(() =>
    removeWordPressFrontendClasses(
      extractAttribute(root.value?.attributes, 'class'),
    ),
  );
  const columns = computed(() =>
    props.allBlocks.filter(
      (candidateBlock) =>
        candidateBlock.name === 'core/column' &&
        candidateBlock.parentClientId === props.block.clientId,
    ),
  );
  const columnsStyle = computed(() => {
    const style: Record<string, string> = {};
    const widths = columns.value.map((col) => {
      const w = col.attributes?.width;
      return typeof w === 'string' && w.trim() ? w.trim() : null;
    });
    if (widths.some(Boolean)) {
      style['--columns-template'] = widths
        .map((w) => w ?? 'minmax(0, 1fr)')
        .join(' ');
    }
    const bg = props.block.attributes?.backgroundColor;
    if (typeof bg === 'string' && bg.trim()) {
      style['--media-text-surface'] = bg.trim();
    }
    return style;
  });
</script>

<template>
  <section class="columns-block" :class="sectionClass" :style="columnsStyle">
    <ColumnBlock
      v-for="column in columns"
      :key="column.clientId"
      :block="column"
      :all-blocks="allBlocks"
    />
  </section>
</template>

<style lang="scss" scoped>
  .columns-block {
    @include columns-block;
  }
</style>
