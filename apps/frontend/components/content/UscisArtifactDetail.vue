<script setup lang="ts">
  const props = defineProps<{
    src: string;
    alt: string;
    caption: string;
    width: number;
    height: number;
    treatment: 'opposed' | 'rectangular' | 'layers';
    paired?: boolean;
    details: {
      label: string;
      description: string;
      context?: { x: number; y: number; width: number; height: number };
      x: number;
      y: number;
      width: number;
      height: number;
    }[];
  }>();
  const drawingId = useId();
  const { openSlides } = useImageLightbox();
  const galleryError = ref('');
  let detailSources: Promise<string[]> | undefined;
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
      if (props.treatment === 'opposed') {
        placement =
          index === 0
            ? { x: 25, y: 105, width: 400 }
            : { x: 480, y: 535, width: 380 };
      }
      const { x, width } = placement;
      const paddingX = detail.width * 0.12;
      const paddingY = Math.max(56, detail.height * 0.3);
      const cropLeft = Math.max(0, detail.x - paddingX);
      const cropTop = Math.max(0, detail.y - paddingY);
      const crop = detail.context ?? {
        x: cropLeft,
        y: cropTop,
        width:
          Math.min(props.width, detail.x + detail.width + paddingX) - cropLeft,
        height:
          Math.min(props.height, detail.y + detail.height + paddingY) - cropTop,
      };
      const height = (width * crop.height) / crop.width;
      const radius = Math.min(32, height * 0.24);
      let y = placement.y;
      if (props.treatment === 'layers' && index === 0) {
        y = screen.value.y - height * 0.35;
      }
      const scale = screen.value.width / props.width;
      const source = {
        x: screen.value.x + crop.x * scale,
        y: screen.value.y + crop.y * scale,
        width: crop.width * scale,
        height: crop.height * scale,
      };
      const sourceRadius = (radius * source.width) / width;
      const target = { x, y, width, height };
      const guides = projectionGuides(source, sourceRadius, target, radius);
      return {
        ...detail,
        ...target,
        radius,
        crop,
        source,
        sourceRadius,
        guides,
      };
    }),
  );
  const canvasHeight = computed(() =>
    Math.max(
      screen.value.y + screen.value.height + 45,
      ...callouts.value.map((detail) => detail.y + detail.height + 45),
    ),
  );

  type Frame = { x: number; y: number; width: number; height: number };
  type Corner = { x: number; y: number; frame: 'source' | 'target' };

  function roundedCorners(
    rect: Frame,
    radius: number,
    frame: Corner['frame'],
  ): Corner[] {
    // The diagonal point of each rounded corner lies on the visible frame boundary.
    const inset = radius * (1 - Math.SQRT1_2);
    const left = rect.x + inset;
    const right = rect.x + rect.width - inset;
    const top = rect.y + inset;
    const bottom = rect.y + rect.height - inset;
    return [
      { x: left, y: top, frame },
      { x: right, y: top, frame },
      { x: right, y: bottom, frame },
      { x: left, y: bottom, frame },
    ];
  }

  function projectionGuides(
    source: Frame,
    sourceRadius: number,
    target: Frame,
    radius: number,
  ) {
    const corners = [
      ...roundedCorners(source, sourceRadius, 'source'),
      ...roundedCorners(target, radius, 'target'),
    ];
    corners.sort((a, b) => a.x - b.x || a.y - b.y);
    function turn(a: Corner, b: Corner, c: Corner) {
      return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
    }
    function outerEdge(points: Corner[]) {
      const edge: Corner[] = [];
      for (const point of points) {
        while (
          edge.length > 1 &&
          turn(edge[edge.length - 2]!, edge[edge.length - 1]!, point) <= 0
        ) {
          edge.pop();
        }
        edge.push(point);
      }
      return edge.slice(0, -1);
    }
    // Only the outer connecting edges are drawn; four corner lines would cross through the enlarged content.
    const hull = [...outerEdge(corners), ...outerEdge([...corners].reverse())];
    return hull.flatMap((point, index) => {
      const next = hull[(index + 1) % hull.length]!;
      if (point.frame === next.frame) return [];
      return [`M ${point.x} ${point.y} L ${next.x} ${next.y}`];
    });
  }

  function prepareDetails() {
    if (detailSources) return detailSources;
    detailSources = (async () => {
      const response = await fetch(props.src);
      if (!response.ok) throw new Error('Unable to load the source image.');
      const blob = await response.blob();
      const embeddedSource = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
      });
      // Embed the source so SVG image documents need no external resources. Recovered SVGs retain their vector detail.
      return callouts.value.map(({ crop }) => {
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${crop.width}" height="${crop.height}" viewBox="${crop.x} ${crop.y} ${crop.width} ${crop.height}"><image href="${embeddedSource}" width="${props.width}" height="${props.height}"/></svg>`;
        return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
      });
    })().catch((error) => {
      detailSources = undefined;
      throw error;
    });
    return detailSources;
  }

  async function inspect(index = 0) {
    galleryError.value = '';
    try {
      const sources = await prepareDetails();
      await openSlides(
        [
          {
            src: props.src,
            alt: props.alt,
            caption: props.caption,
            getThumbnail: () => thumbnail.value,
          },
          ...callouts.value.map((detail, detailIndex) => ({
            src: sources[detailIndex]!,
            alt: `${props.caption}: ${detail.label}`,
            caption: `${detail.label}. ${detail.description}`,
          })),
        ],
        index,
      );
    } catch {
      galleryError.value =
        'The image details could not load. Please try again.';
    }
  }
</script>

<template>
  <div class="inspection" :class="[treatment, { paired }]">
    <div class="composition" :style="{ aspectRatio: `900 / ${canvasHeight}` }">
      <button
        class="screen image-lightbox-trigger"
        type="button"
        :style="{
          left: `${screen.x / 9}%`,
          top: `${(screen.y / canvasHeight) * 100}%`,
          width: `${screen.width / 9}%`,
          height: `${(screen.height / canvasHeight) * 100}%`,
        }"
        :aria-label="`Enlarge: ${caption}`"
        @click="inspect()"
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
            <rect
              class="source-region"
              v-bind="detail.source"
              :rx="detail.sourceRadius"
            />
            <path
              v-for="guide in detail.guides"
              :key="guide"
              class="leader"
              :d="guide"
            />
          </g>
        </g>
        <g v-for="(detail, index) in callouts" :key="detail.label">
          <defs>
            <clipPath :id="`${drawingId}-${index}`">
              <rect
                :x="detail.x"
                :y="detail.y"
                :width="detail.width"
                :height="detail.height"
                :rx="detail.radius"
              />
            </clipPath>
          </defs>
          <rect
            class="callout-ground"
            :x="detail.x"
            :y="detail.y"
            :width="detail.width"
            :height="detail.height"
            :rx="detail.radius"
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
          <rect
            class="callout-outline"
            :x="detail.x"
            :y="detail.y"
            :width="detail.width"
            :height="detail.height"
            :rx="detail.radius"
          />
          <g :transform="`translate(${detail.x + 18}, ${detail.y - 16})`">
            <circle class="number-ground" r="13" />
            <text class="number" text-anchor="middle" dy="4">
              {{ index + 1 }}
            </text>
          </g>
        </g>
      </svg>
      <button
        v-for="(detail, index) in callouts"
        :key="detail.label"
        type="button"
        class="detail-trigger image-lightbox-trigger"
        :aria-label="`Enlarge ${detail.label}: ${caption}`"
        :style="{
          left: `${detail.x / 9}%`,
          top: `${(detail.y / canvasHeight) * 100}%`,
          width: `${detail.width / 9}%`,
          height: `${(detail.height / canvasHeight) * 100}%`,
          borderRadius: `${(detail.radius / detail.width) * 100}% / ${(detail.radius / detail.height) * 100}%`,
        }"
        @click="inspect(index + 1)"
      />
    </div>
    <p v-if="galleryError" role="alert">{{ galleryError }}</p>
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
    stroke-width: 1.5;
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
  .number-ground {
    fill: var(--color-primary);
  }
  .number {
    fill: white;
    font: 12px var(--font-mono);
  }
  .detail-trigger {
    position: absolute;
    padding: 0;
    border: 0;
    background: transparent;
    cursor: zoom-in;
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
