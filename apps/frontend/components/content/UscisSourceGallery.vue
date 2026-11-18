<script setup lang="ts">
  const props = defineProps<{
    images: { src: string | null; alt: string; caption: string }[];
  }>();
  const root = ref<HTMLElement>();
  const { openSlides } = useImageLightbox();
  const available = computed(() => props.images.filter((image) => image.src));

  function inspect(index: number) {
    const thumbnails = root.value?.querySelectorAll('img');
    void openSlides(
      available.value.map((image, imageIndex) => ({
        src: image.src!,
        alt: image.alt,
        caption: image.caption,
        getThumbnail: () => thumbnails?.[imageIndex],
      })),
      index,
    );
  }
</script>

<template>
  <div ref="root" class="sources" :class="{ single: available.length === 1 }">
    <figure v-for="(image, index) in available" :key="image.src!">
      <button
        class="image-lightbox-trigger"
        type="button"
        :aria-label="`Enlarge: ${image.caption}`"
        @click="inspect(index)"
      >
        <img :src="image.src!" :alt="image.alt" loading="lazy" />
      </button>
      <figcaption>{{ image.caption }}</figcaption>
    </figure>
    <p v-if="!available.length">The source images are unavailable.</p>
  </div>
</template>

<style scoped lang="scss">
  .sources {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 32px;
    align-items: start;
  }
  .sources.single {
    grid-template-columns: minmax(0, 1fr);
  }
  figure {
    margin: 0;
    min-width: 0;
  }
  button {
    display: block;
    width: 100%;
    padding: 0;
    border: 1px solid color-mix(in srgb, var(--color-ink) 35%, transparent);
    background: white;
    box-shadow: 6px 6px 0 color-mix(in srgb, var(--color-ink) 10%, transparent);
    cursor: zoom-in;
  }
  img {
    display: block;
    width: 100%;
    height: auto;
  }
  figcaption {
    padding-top: 16px;
    font: 12px/1.5 var(--font-mono);
    color: var(--color-muted);
  }
  @include breakpoint(phone) {
    .sources {
      gap: 16px;
    }
  }
</style>
