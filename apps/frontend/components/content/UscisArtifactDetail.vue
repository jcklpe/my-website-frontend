<script setup lang="ts">
  const props = defineProps<{
    src: string;
    alt: string;
    caption: string;
    width: number;
    height: number;
    details: {
      label: string;
      description: string;
      x: number;
      y: number;
      width: number;
      height: number;
    }[];
  }>();
  const cropId = useId();
  const { openImage } = useImageLightbox();
  const thumbnail = ref<HTMLImageElement>();

  function inspect() {
    void openImage(props.src, props.alt, thumbnail.value);
  }
</script>

<template>
  <div class="inspection">
    <figure
      v-for="(detail, index) in details"
      :key="detail.label"
      class="detail"
    >
      <div class="detail-heading">
        <span class="marker" aria-hidden="true">{{ index + 1 }}</span>
        <span>{{ detail.label }}</span>
      </div>
      <svg
        class="excerpt"
        :viewBox="`${detail.x} ${detail.y} ${detail.width} ${detail.height}`"
        :style="{ aspectRatio: `${detail.width} / ${detail.height}` }"
        role="img"
        :aria-label="`Magnified detail: ${detail.label}`"
      >
        <defs>
          <clipPath :id="`${cropId}-${index}`">
            <rect
              :x="detail.x"
              :y="detail.y"
              :width="detail.width"
              :height="detail.height"
            />
          </clipPath>
        </defs>
        <image
          :href="src"
          :width="width"
          :height="height"
          :clip-path="`url(#${cropId}-${index})`"
        />
      </svg>
      <figcaption>{{ detail.description }}</figcaption>
    </figure>
    <button
      type="button"
      class="overview"
      :aria-label="`Enlarge: ${caption}`"
      @click="inspect"
    >
      <span
        class="overview-image"
        :style="{ aspectRatio: `${width} / ${height}` }"
      >
        <img ref="thumbnail" :src="src" :alt="alt" loading="lazy" />
        <svg
          class="locator"
          :viewBox="`0 0 ${width} ${height}`"
          aria-hidden="true"
        >
          <rect
            v-for="detail in details"
            :key="detail.label"
            :x="detail.x"
            :y="detail.y"
            :width="detail.width"
            :height="detail.height"
          />
        </svg>
      </span>
      <span class="overview-label"
        >View the full screen <span aria-hidden="true">↗</span></span
      >
    </button>
  </div>
</template>

<style scoped lang="scss">
  .inspection {
    padding: 24px 0 0;
  }
  .detail {
    margin: 0 0 32px;
  }
  .detail-heading {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 12px;
    font: 14px/1.4 var(--font-mono);
  }
  .marker {
    display: grid;
    place-items: center;
    flex: 0 0 24px;
    height: 24px;
    border: 1px solid var(--color-primary);
    color: var(--color-primary);
    font-size: 12px;
  }
  .excerpt {
    display: block;
    width: 100%;
    height: auto;
    background: white;
    outline: 1px solid color-mix(in srgb, var(--color-ink) 22%, transparent);
  }
  .detail figcaption {
    margin: 14px 0 0;
    max-width: 46ch;
    font-size: 16px;
    line-height: 1.5;
  }
  .overview {
    display: flex;
    align-items: center;
    gap: 20px;
    width: 100%;
    padding: 20px 0;
    border: 0;
    border-top: 1px solid color-mix(in srgb, var(--color-ink) 22%, transparent);
    background: transparent;
    color: var(--color-primary);
    text-align: left;
    cursor: zoom-in;
  }
  .overview-image {
    position: relative;
    display: block;
    flex: none;
    width: auto;
    height: 108px;
    max-width: 48%;
    outline: 1px solid color-mix(in srgb, var(--color-ink) 22%, transparent);
    background: white;
  }
  .overview img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
  .locator {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }
  .locator rect {
    fill: #2657eb15;
    stroke: var(--color-primary);
    stroke-width: 1;
    vector-effect: non-scaling-stroke;
  }
  .overview-label {
    font: 12px/1.6 var(--font-mono);
    text-decoration: underline;
    text-underline-offset: 4px;
  }
</style>
