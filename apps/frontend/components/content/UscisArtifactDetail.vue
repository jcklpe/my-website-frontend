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
  const selected = ref(0);
  const detail = computed(() => props.details[selected.value]!);
  const cropId = useId();
  const { openImage } = useImageLightbox();
  const thumbnail = ref<HTMLImageElement>();
  watch(
    () => props.src,
    () => {
      selected.value = 0;
    },
  );

  function inspect() {
    void openImage(props.src, props.alt, thumbnail.value);
  }
</script>

<template>
  <div class="inspection">
    <button
      type="button"
      class="overview"
      :aria-label="`Enlarge: ${caption}`"
      @click="inspect"
    >
      <img ref="thumbnail" :src="src" :alt="alt" loading="lazy" />
      <svg
        class="locator"
        :viewBox="`0 0 ${width} ${height}`"
        preserveAspectRatio="xMidYMin meet"
        aria-hidden="true"
      >
        <rect
          :x="detail.x"
          :y="detail.y"
          :width="detail.width"
          :height="detail.height"
        />
      </svg>
      <span class="image-hint">View full image ↗</span>
    </button>
    <div
      class="detail-controls"
      role="group"
      :aria-label="`Magnified details: ${caption}`"
    >
      <button
        v-for="(item, index) in details"
        :key="item.label"
        type="button"
        :aria-pressed="selected === index"
        @click="selected = index"
      >
        {{ item.label }}
      </button>
    </div>
    <figure class="detail">
      <svg
        :viewBox="`${detail.x} ${detail.y} ${detail.width} ${detail.height}`"
        role="img"
        :aria-label="`Magnified detail: ${detail.label}`"
      >
        <defs>
          <clipPath :id="cropId">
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
          :clip-path="`url(#${cropId})`"
        />
      </svg>
      <figcaption aria-live="polite">{{ detail.description }}</figcaption>
    </figure>
  </div>
</template>

<style scoped lang="scss">
  .overview {
    position: relative;
    display: block;
    width: 100%;
    padding: 0;
    border: 1px solid var(--color-ink);
    background: white;
    cursor: zoom-in;
  }
  .overview img {
    display: block;
    width: 100%;
    height: clamp(250px, 30vw, 420px);
    object-fit: contain;
    object-position: top;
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
    stroke-width: 2;
    vector-effect: non-scaling-stroke;
  }
  .image-hint {
    position: absolute;
    bottom: 10px;
    right: 10px;
    padding: 8px 10px;
    background: var(--color-surface);
    border: 1px solid var(--color-ink);
    color: var(--color-ink);
    font: 11px var(--font-mono);
  }
  .detail-controls {
    position: relative;
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    padding-top: 24px;
    margin-top: 0;
  }
  .detail-controls::before {
    content: '';
    position: absolute;
    top: 0;
    left: 50%;
    height: 20px;
    border-left: 1px solid var(--color-primary);
  }
  .detail-controls button {
    padding: 10px 0;
    border: 0;
    border-bottom: 2px solid transparent;
    background: transparent;
    font: 12px var(--font-mono);
    color: var(--color-muted);
    cursor: pointer;
  }
  .detail-controls button[aria-pressed='true'] {
    color: var(--color-primary);
    border-color: var(--color-primary);
  }
  .detail {
    margin: 12px 0 0;
  }
  .detail svg {
    display: block;
    width: 100%;
    height: 220px;
    box-sizing: border-box;
    padding: 12px;
    background: white;
    border: 2px solid var(--color-primary);
    box-shadow: 6px 6px 0 #2657eb18;
  }
  .detail figcaption {
    margin-top: 18px;
    font-size: 16px;
    line-height: 1.5;
  }
  @include breakpoint(phone) {
    .detail svg {
      height: 180px;
      padding: 8px;
    }
  }
</style>
