<script setup lang="ts">
  const props = defineProps<{
    src: string;
    alt: string;
    caption: string;
    width: number;
    height: number;
    treatment: 'loupe' | 'rectangular' | 'layers';
    details: {
      label: string;
      description: string;
      x: number;
      y: number;
      width: number;
      height: number;
    }[];
  }>();
  const drawingId = useId();
  const { openImage } = useImageLightbox();
  const thumbnail = ref<HTMLImageElement>();

  const screen = computed(() => {
    let width = props.width > props.height ? 570 : 430;
    if (props.treatment === 'layers') width = 500;
    return {
      x: 30,
      y: 35,
      width,
      height: (width * props.height) / props.width,
    };
  });
  const callouts = computed(() =>
    props.details.map((detail, index) => {
      const circular = props.treatment === 'loupe';
      const lifted = props.treatment === 'layers';
      const width = circular ? 270 : 350;
      const height = circular
        ? 270
        : Math.max(80, (width * detail.height) / detail.width);
      let x = 520;
      if (circular) x = 605;
      if (lifted) x = 475 + index * 45;
      const y = circular ? 75 + index * 290 : 105 + index * 270;
      const cropSize = Math.max(detail.width * 1.15, detail.height * 1.8);
      const crop = circular
        ? {
            x: detail.x + detail.width / 2 - cropSize / 2,
            y: detail.y + detail.height / 2 - cropSize / 2,
            width: cropSize,
            height: cropSize,
          }
        : detail;
      const scale = screen.value.width / props.width;
      const source = {
        x: screen.value.x + detail.x * scale,
        y: screen.value.y + detail.y * scale,
        width: detail.width * scale,
        height: detail.height * scale,
      };
      const startX = source.x + source.width;
      const startY = source.y + source.height / 2;
      const endY = y + height / 2;
      return {
        ...detail,
        x,
        y,
        width,
        height,
        crop,
        source,
        circular,
        leader: `M ${startX} ${startY} L ${x - 25} ${startY} L ${x - 25} ${endY} L ${x} ${endY}`,
      };
    }),
  );
  const canvasHeight = computed(() =>
    Math.max(
      screen.value.y + screen.value.height + 45,
      ...callouts.value.map((detail) => detail.y + detail.height + 45),
    ),
  );

  function inspect() {
    void openImage(props.src, props.alt, thumbnail.value);
  }
</script>

<template>
  <div class="inspection" :class="treatment">
    <div class="composition" :style="{ aspectRatio: `900 / ${canvasHeight}` }">
      <button
        class="screen"
        type="button"
        :style="{
          left: `${screen.x / 9}%`,
          top: `${(screen.y / canvasHeight) * 100}%`,
          width: `${screen.width / 9}%`,
          height: `${(screen.height / canvasHeight) * 100}%`,
        }"
        :aria-label="`Enlarge: ${caption}`"
        @click="inspect"
      >
        <img ref="thumbnail" :src="src" :alt="alt" loading="lazy" />
      </button>
      <svg
        class="drawing"
        :viewBox="`0 0 900 ${canvasHeight}`"
        role="img"
        :aria-label="`Full-screen context and connected details: ${caption}`"
      >
        <g v-for="(detail, index) in callouts" :key="detail.label">
          <rect class="source-region" v-bind="detail.source" />
          <path class="leader" :d="detail.leader" />
          <circle
            class="source-dot"
            :cx="detail.source.x + detail.source.width"
            :cy="detail.source.y + detail.source.height / 2"
            r="4"
          />
          <defs>
            <clipPath :id="`${drawingId}-${index}`">
              <circle
                v-if="detail.circular"
                :cx="detail.x + detail.width / 2"
                :cy="detail.y + detail.height / 2"
                :r="detail.width / 2"
              />
              <rect
                v-else
                :x="detail.x"
                :y="detail.y"
                :width="detail.width"
                :height="detail.height"
              />
            </clipPath>
          </defs>
          <circle
            v-if="detail.circular"
            class="callout-ground"
            :cx="detail.x + detail.width / 2"
            :cy="detail.y + detail.height / 2"
            :r="detail.width / 2"
          />
          <rect
            v-else
            class="callout-ground"
            :x="detail.x"
            :y="detail.y"
            :width="detail.width"
            :height="detail.height"
          />
          <g :clip-path="`url(#${drawingId}-${index})`">
            <svg
              :x="detail.x"
              :y="detail.y"
              :width="detail.width"
              :height="detail.height"
              :viewBox="`${detail.crop.x} ${detail.crop.y} ${detail.crop.width} ${detail.crop.height}`"
              preserveAspectRatio="xMidYMid meet"
            >
              <image :href="src" :width="width" :height="height" />
            </svg>
          </g>
          <circle
            v-if="detail.circular"
            class="callout-outline"
            :cx="detail.x + detail.width / 2"
            :cy="detail.y + detail.height / 2"
            :r="detail.width / 2"
          />
          <rect
            v-else
            class="callout-outline"
            :x="detail.x"
            :y="detail.y"
            :width="detail.width"
            :height="detail.height"
          />
          <g
            :transform="`translate(${detail.circular ? detail.x + detail.width / 2 : detail.x}, ${detail.y - 16})`"
          >
            <circle class="number-ground" r="13" />
            <text class="number" text-anchor="middle" dy="4">
              {{ index + 1 }}
            </text>
          </g>
        </g>
      </svg>
    </div>
    <button type="button" class="inspect-link" @click="inspect">
      View the full screen <span aria-hidden="true">↗</span>
    </button>
    <div class="annotations">
      <figure
        v-for="(detail, index) in details"
        :key="detail.label"
        class="annotation"
      >
        <figcaption>
          <span class="marker">{{ index + 1 }}</span
          ><strong>{{ detail.label }}</strong>
          <p>{{ detail.description }}</p>
        </figcaption>
      </figure>
    </div>
  </div>
</template>

<style scoped lang="scss">
  .composition {
    position: relative;
    margin-top: 20px;
    background: linear-gradient(
      135deg,
      var(--color-signal-soft),
      transparent 65%
    );
  }
  .screen {
    position: absolute;
    padding: 0;
    border: 1px solid color-mix(in srgb, var(--color-ink) 35%, transparent);
    background: white;
    box-shadow: 6px 6px 0 color-mix(in srgb, var(--color-ink) 10%, transparent);
    cursor: zoom-in;
  }
  .screen img {
    display: block;
    width: 100%;
    height: 100%;
  }
  .drawing {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    overflow: visible;
  }
  .source-region {
    fill: #2657eb12;
    stroke: var(--color-primary);
    stroke-width: 1;
  }
  .leader {
    fill: none;
    stroke: var(--color-primary);
    stroke-width: 1;
  }
  .source-dot {
    fill: var(--color-primary);
  }
  .callout-ground {
    fill: white;
    filter: drop-shadow(4px 5px 0 #0c112b18);
  }
  .callout-outline {
    fill: none;
    stroke: var(--color-primary);
    stroke-width: 1;
  }
  .layers .callout-ground {
    filter: drop-shadow(10px 14px 0 #0c112b20);
  }
  .layers .leader {
    stroke-dasharray: 4 4;
  }
  .number-ground {
    fill: var(--color-primary);
  }
  .number {
    fill: white;
    font: 12px var(--font-mono);
  }
  .inspect-link {
    display: block;
    margin: 12px 0 26px;
    padding: 4px 0;
    border: 0;
    color: var(--color-primary);
    background: transparent;
    cursor: zoom-in;
    font: 12px/1.5 var(--font-mono);
    text-decoration: underline;
    text-underline-offset: 4px;
  }
  .annotations {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 32px;
  }
  .annotation {
    margin: 0;
  }
  .annotation figcaption {
    position: relative;
    padding: 0 0 0 34px;
  }
  .annotation strong {
    font: 14px/1.5 var(--font-mono);
    color: var(--color-ink);
  }
  .annotation p {
    margin: 8px 0 0;
    max-width: 42ch;
    font: 16px/1.5 var(--font-sans);
    color: var(--color-ink);
  }
  .marker {
    position: absolute;
    left: 0;
    top: 0;
    color: var(--color-primary);
    border: 1px solid;
    width: 23px;
    height: 23px;
    display: grid;
    place-items: center;
    font: 12px var(--font-mono);
  }
  @include breakpoint(phone) {
    .annotations {
      grid-template-columns: 1fr;
      gap: 18px;
    }
    .composition {
      margin-inline: -8px;
    }
    .annotation p {
      font-size: 15px;
    }
    .leader,
    .callout-outline,
    .source-region {
      stroke-width: 2;
    }
  }
</style>
