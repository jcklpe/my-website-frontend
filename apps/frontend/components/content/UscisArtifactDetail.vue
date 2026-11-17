<script setup lang="ts">
  const props = defineProps<{
    src: string;
    alt: string;
    caption: string;
    width: number;
    height: number;
    treatment: 'loupe' | 'rectangular' | 'layers';
    paired?: boolean;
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
    const landscape = props.width > props.height;
    const width = landscape ? 660 : 560;
    return {
      x: landscape ? 100 : 170,
      y: 100,
      width,
      height: (width * props.height) / props.width,
    };
  });
  const callouts = computed(() =>
    props.details.map((detail, index) => {
      const circular = props.treatment === 'loupe';
      const landscape = props.width > props.height;
      // These placements lift details across different edges of the full screen.
      let placement =
        index === 0
          ? { x: 35, y: 300, width: 440 }
          : { x: 470, y: 55, width: 400 };
      if (landscape) {
        placement =
          index === 0
            ? { x: 35, y: 355, width: 440 }
            : { x: 465, y: 275, width: 400 };
      }
      if (props.treatment === 'layers') {
        placement =
          index === 0
            ? { x: 465, y: 25, width: 400 }
            : { x: 35, y: 410, width: 470 };
      }
      if (circular) {
        placement =
          index === 0
            ? { x: 25, y: 105, width: 300 }
            : { x: 540, y: 585, width: 280 };
      }
      const { x, width } = placement;
      let y = placement.y;
      const height = circular ? width : (width * detail.height) / detail.width;
      if (props.treatment === 'layers' && index === 0) {
        y = screen.value.y - height * 0.35;
      }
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
      const sourceCenter = {
        x: source.x + source.width / 2,
        y: source.y + source.height / 2,
      };
      const targetCenter = { x: x + width / 2, y: y + height / 2 };
      const dx = targetCenter.x - sourceCenter.x;
      const dy = targetCenter.y - sourceCenter.y;
      const distance = Math.hypot(dx, dy);
      const sourceFraction =
        1 /
        Math.max(
          Math.abs(dx) / (source.width / 2),
          Math.abs(dy) / (source.height / 2),
        );
      const targetFraction = circular
        ? width / 2 / distance
        : 1 / Math.max(Math.abs(dx) / (width / 2), Math.abs(dy) / (height / 2));
      const start = {
        x: sourceCenter.x + dx * sourceFraction,
        y: sourceCenter.y + dy * sourceFraction,
      };
      const end = {
        x: targetCenter.x - dx * targetFraction,
        y: targetCenter.y - dy * targetFraction,
      };
      // The wide original navigation screen has another source region directly below this one.
      if (landscape && !circular && index === 0) {
        start.x = source.x;
        start.y = source.y + source.height / 2;
        end.x = x + width * 0.2;
        end.y = y;
      }
      // Overlapping source and inset need no connector. Otherwise stop exactly at both visible boundaries.
      const leader =
        distance > 0 && sourceFraction + targetFraction < 0.96
          ? `M ${start.x} ${start.y} L ${end.x} ${end.y}`
          : undefined;
      return {
        ...detail,
        x,
        y,
        width,
        height,
        crop,
        source,
        circular,
        leader,
        start,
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
  <div class="inspection" :class="[treatment, { paired }]">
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
        <g aria-hidden="true">
          <g v-for="detail in callouts" :key="detail.label">
            <rect class="source-region" v-bind="detail.source" />
            <path v-if="detail.leader" class="leader" :d="detail.leader" />
            <circle
              v-if="detail.leader"
              class="source-dot"
              :cx="detail.start.x"
              :cy="detail.start.y"
              r="3"
            />
          </g>
        </g>
        <g v-for="(detail, index) in callouts" :key="detail.label">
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
    <div v-if="!paired" class="annotations">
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
  .paired {
    display: flex;
    flex-direction: column;
    flex: 1;
  }
  .paired .composition {
    flex: none;
  }
  .paired .inspect-link {
    margin-top: auto;
    padding-top: 14px;
  }
  .composition {
    position: relative;
    margin-top: 20px;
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
    stroke: var(--color-surface);
    stroke-width: 9;
    filter: drop-shadow(5px 7px 0 #0c112b18);
  }
  .callout-outline {
    fill: none;
    stroke: var(--color-primary);
    stroke-width: 1;
  }
  .layers .callout-ground {
    filter: drop-shadow(10px 14px 0 #0c112b20);
  }
  .loupe .callout-ground {
    filter: none;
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
