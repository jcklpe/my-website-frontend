<script setup lang="ts">
  import type { GutenbergBlock } from '~/types/wordpress';
  import {
    queryWordPressCaseStudiesFromContent,
    queryWordPressPostsFromContent,
  } from '~/utils/content-store';

  const props = defineProps<{
    block: GutenbergBlock;
  }>();

  const attrs = computed(() => (props.block.attributes ?? {}) as Record<string, unknown>);
  const kind = computed(() => String(attrs.value.kind ?? 'post'));
  const limit = computed(() => Math.max(1, Number(attrs.value.limit ?? 6) || 6));
  const sort = computed(() => String(attrs.value.sort ?? 'date_desc'));
  const view = computed<'list' | 'grid'>(() => (attrs.value.view === 'grid' ? 'grid' : 'list'));

  interface CollectionEntry {
    id: string;
    title: string;
    date: string;
    excerpt?: string | null;
    to: string;
  }

  const { data: entries } = await useAsyncData<CollectionEntry[]>(
    `collection-${props.block.clientId}-${kind.value}-${limit.value}-${sort.value}`,
    async () => {
      if (kind.value === 'caseStudy' || kind.value === 'case-study') {
        const list = await queryWordPressCaseStudiesFromContent();
        return list
          .map((item) => ({
            id: String(item.id),
            title: item.title,
            date: '',
            excerpt: item.excerpt,
            to: `/case-studies/${item.slug}`,
          }))
          .slice(0, limit.value);
      }
      const list = await queryWordPressPostsFromContent(limit.value);
      return list.map((item) => ({
        id: String(item.id),
        title: item.title,
        date: item.date,
        excerpt: item.excerpt,
        to: `/writing/${item.slug}`,
      }));
    },
  );
</script>

<template>
  <section class="collection-block" :class="`is-view-${view}`">
    <ul :class="view === 'grid' ? 'collection-grid' : 'collection-list'">
      <li v-for="entry in entries ?? []" :key="entry.id" class="collection-item">
        <NuxtLink :to="entry.to" class="collection-link">
          <strong class="collection-title">{{ entry.title }}</strong>
          <p v-if="entry.excerpt" class="collection-excerpt">{{ entry.excerpt }}</p>
        </NuxtLink>
      </li>
    </ul>
  </section>
</template>

<style scoped lang="scss">
  .collection-block {
    margin-block: var(--space-6);
  }
  .collection-list,
  .collection-grid {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: var(--space-4);
  }
  .collection-grid {
    grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
  }
  .collection-item {
    border: 1px solid var(--color-border);
    padding: var(--space-4);
    background: var(--color-paper);
  }
  .collection-link {
    text-decoration: none;
    color: inherit;
    display: grid;
    gap: var(--space-2);
  }
  .collection-excerpt {
    margin: 0;
    opacity: 0.85;
  }
</style>
