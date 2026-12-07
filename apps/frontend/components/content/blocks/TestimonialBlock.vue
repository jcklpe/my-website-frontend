<script setup lang="ts">
  import type { GutenbergBlock } from '~/types/wordpress';
  import { resolveLinkHref } from '~/utils/content-graph';

  const props = defineProps<{
    block: GutenbergBlock;
    allBlocks: GutenbergBlock[];
  }>();

  const attrs = computed(() => (props.block.attributes ?? {}) as Record<string, unknown>);
  const fields = computed(() => (attrs.value.fields ?? {}) as Record<string, unknown>);
  const name = computed(() => String(fields.value.name ?? '').trim());
  const role = computed(() => String(fields.value.role ?? '').trim());
  const organization = computed(() => String(fields.value.organization ?? '').trim());
  const href = computed(() => resolveLinkHref(fields.value.link));
</script>

<template>
  <figure class="testimonial-block">
    <blockquote class="testimonial-quote">
      <BlockChildren :blocks="allBlocks" :parent-client-id="block.clientId" />
    </blockquote>
    <figcaption v-if="name || role || organization" class="testimonial-attribution">
      <strong v-if="name">
        <a v-if="href && !href.startsWith('/')" :href="href" target="_blank" rel="noopener noreferrer">{{ name }}</a>
        <NuxtLink v-else-if="href" :to="href">{{ name }}</NuxtLink>
        <template v-else>{{ name }}</template>
      </strong>
      <span v-if="role || organization">
        {{ [role, organization].filter(Boolean).join(', ') }}
      </span>
    </figcaption>
  </figure>
</template>

<style scoped lang="scss">
  .testimonial-block {
    margin: var(--space-6) 0;
    padding: var(--space-5);
    border-left: 3px solid var(--color-border);
    background: var(--color-paper);
  }
  .testimonial-quote {
    margin: 0 0 var(--space-3);
  }
  .testimonial-attribution {
    display: flex;
    gap: var(--space-2);
    flex-wrap: wrap;
    font-size: var(--text-sm);
  }
</style>
