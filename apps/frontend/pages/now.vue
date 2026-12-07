<script setup lang="ts">
  declare module 'vue-router' {
    interface RouteMeta {
      hideSiteNav?: boolean;
    }
  }

  definePageMeta({ hideSiteNav: true });

  // Now statement lives in standalone /now page content; portrait follows the Home CMS hero group.
  const {
    data: nowPage,
    error,
    status,
  } = await useAsyncData('now-page-source', () =>
    queryWordPressPageByUri('/now'),
  );

  const isLoading = computed(
    () => status.value === 'idle' || status.value === 'pending',
  );

  const nowBlocks = computed(() => nowPage.value?.blocks ?? []);
  const nowContent = computed(() => nowPage.value?.nowContent ?? '');
  const hasContent = computed(
    () => nowBlocks.value.length > 0 || Boolean(nowContent.value.trim()),
  );
  const displayHeading = computed(
    () => nowPage.value?.displayHeading || "What I'm doing now",
  );
  const seoDescription = computed(
    () =>
      nowPage.value?.seoDescription ||
      'What Aslan French is focused on right now — a short, current statement of work and direction.',
  );

  const { getHomeContent } = useHomeSurfacePrefetch();
  const { data: homeContent } = await useAsyncData('homepage-content', () =>
    getHomeContent(),
  );
  const portrait = computed(() => ({
    src: homeContent.value?.heroPortrait || '/images/home-portrait-mock.webp',
    alt: homeContent.value?.heroPortraitAlt || 'Portrait of Aslan French',
    srcset: homeContent.value?.heroPortraitSrcSet || undefined,
    sizes: '(max-width: 767px) 40vw, 256px',
  }));

  useSiteSeoMeta({
    title: () => nowPage.value?.title || 'Now',
    description: () => seoDescription.value,
  });
</script>

<template>
  <article class="now-page">
    <h1 class="title">{{ displayHeading }}</h1>

    <figure v-if="portrait" class="portrait">
      <img
        :src="portrait.src"
        :srcset="portrait.srcset"
        :sizes="portrait.sizes"
        :alt="portrait.alt"
        loading="lazy"
        decoding="async"
      />
    </figure>

    <BlockRenderer v-if="nowBlocks.length" class="body" :blocks="nowBlocks" />
    <div v-else-if="hasContent" class="body" v-html="nowContent" />
    <p v-else-if="isLoading" class="body empty">Loading…</p>
    <p v-else-if="error" class="body empty">
      The Now statement could not be loaded right now.
    </p>
    <p v-else class="body empty">
      A Now statement is ready to be authored in WordPress.
    </p>

    <p class="elaborate">
      <NuxtLink to="/about" class="about-link">
        More about me
        <span class="arrow-slot" aria-hidden="true">
          <span class="arrow">→</span>
        </span>
      </NuxtLink>
    </p>
  </article>
</template>

<style lang="scss" scoped>
  .now-page {
    max-width: 48rem;
    min-height: 70vh;
    padding: var(--space-8) var(--space-6) var(--space-7);
  }

  .title {
    margin: 0 0 var(--space-7);
    font-family: var(--font-mono);
    font-size: clamp(2.5rem, 6vw, 5rem);
    line-height: 0.95;
    letter-spacing: -0.05em;
  }

  .portrait {
    float: right;
    width: min(40%, 16rem);
    margin: 0 0 var(--space-5) var(--space-6);

    img {
      display: block;
      width: 100%;
      height: auto;
      border: var(--border-window);
      box-shadow: var(--shadow-hard-low);
    }
  }

  .body {
    display: block;
    color: var(--type-body-color);
    font-family: var(--font-sans);
    font-size: var(--type-body-size);
    line-height: var(--type-body-line-height);

    :deep(p) {
      margin: 0 0 var(--space-5);
    }

    :deep(p:last-child) {
      margin-bottom: 0;
    }

    @include paragraph-deep-links;
  }

  .empty {
    margin: 0;
    color: var(--color-muted);
  }

  .elaborate {
    clear: both;
    margin: var(--space-7) 0 0;
  }

  .about-link {
    display: inline-flex;
    align-items: center;
    gap: 0.4em;
    font-size: var(--type-large);
    font-style: italic;
    @include rich-link;
  }

  .about-link:hover,
  .about-link:focus-visible {
    @include rich-link-hover;
  }

  @include arrow-cta-slit('.about-link');

  @include breakpoint(phone) {
    .now-page {
      padding-inline: var(--space-4);
    }

    .portrait {
      float: none;
      width: min(60%, 14rem);
      margin: 0 0 var(--space-5);
    }
  }
</style>
