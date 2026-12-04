<script setup lang="ts">
  // Disposable mockup: the USCIS case study recomposed as chapters (AI Now–style openers and colour bands) in the site's own type and palette. Delete this file to remove it.
  import type { GutenbergBlock } from '~/types/wordpress';

  definePageMeta({ hideSiteNav: true });
  useSiteSeoMeta({
    title: 'USCIS chapters mockup',
    description: 'Disposable layout mockup.',
  });

  const slug = 'design-system-operations-at-uscis';
  const { getCaseStudyBlocks, getCaseStudyShell } = useContentDetailPrefetch();
  const { data: shell } = await useAsyncData('uscis-chapters-shell', () =>
    getCaseStudyShell(slug),
  );
  const { data: allBlocks } = await useAsyncData(
    'uscis-chapters-blocks',
    async () => (await getCaseStudyBlocks(slug)) ?? [],
  );

  const cms = 'http://cms.my-website.localhost/wp-content/uploads';

  type Chapter = {
    id: string;
    number: string;
    title: string;
    kicker: string;
    starts: string | null;
    tone: 'light' | 'dark';
    opener: { ground: string; ink: string; tint: string; titleGround: string };
    body: string;
    art: { src: string; alt: string; style: Record<string, string> }[];
  };

  // Each chapter starts at the H2 whose text begins with `starts`; null is the introduction.
  const chapters: Chapter[] = [
    {
      id: 'origins',
      number: '01',
      title: 'Three systems, no common ground',
      kicker: 'Backstory',
      starts: null,
      tone: 'light',
      opener: {
        ground: '#edf1f6',
        ink: '#0c112b',
        tint: '#2657eb',
        titleGround: '#edf1f6',
      },
      body: '#f3efe5',
      art: [
        {
          src: `${cms}/2026/05/image-6.png`,
          alt: '',
          style: { left: '-4%', top: '10%', width: '58%', height: '62%' },
        },
        {
          src: `${cms}/2026/10/uscis-backstory-uscis.png`,
          alt: '',
          style: { right: '-6%', top: '4%', width: '40%', height: '38%' },
        },
        {
          src: `${cms}/2026/05/583cf039-c913-45f9-919e-6fcfd5750119-1.png`,
          alt: '',
          style: { right: '8%', bottom: '-6%', width: '34%', height: '58%' },
        },
      ],
    },
    {
      id: 'method',
      number: '02',
      title: 'Starting small',
      kicker: 'Gumshoe research · Nouns and verbs',
      starts: 'Starting Small',
      tone: 'light',
      opener: {
        ground: '#eef4f1',
        ink: '#0c112b',
        tint: '#218d4e',
        titleGround: '#eef4f1',
      },
      body: '#fefcf9',
      art: [
        {
          src: `${cms}/2026/10/uscis-gumshoe-illustration.png`,
          alt: '',
          style: { left: '6%', top: '-4%', width: '44%', height: '76%' },
        },
        {
          src: `${cms}/2026/05/image-6.png`,
          alt: '',
          style: { right: '-8%', top: '30%', width: '56%', height: '64%' },
        },
      ],
    },
    {
      id: 'solution',
      number: '03',
      title: 'Converging on patterns',
      kicker: 'The solution',
      starts: 'The Solution',
      tone: 'dark',
      opener: {
        ground: '#0c112b',
        ink: '#f3efe5',
        tint: '#2657eb',
        titleGround: '#0c112b',
      },
      body: '#0c112b',
      art: [
        {
          src: `${cms}/2026/05/image13-1.jpg`,
          alt: '',
          style: { left: '-2%', top: '8%', width: '70%', height: '70%' },
        },
        {
          src: `${cms}/2026/05/image17-1.png`,
          alt: '',
          style: { right: '-4%', bottom: '4%', width: '42%', height: '44%' },
        },
      ],
    },
    {
      id: 'levels',
      number: '04',
      title: 'Element, page, structure',
      kicker: 'Three levels of convergence',
      starts: 'Level 1',
      tone: 'light',
      opener: {
        ground: '#f3efe5',
        ink: '#0c112b',
        tint: '#2657eb',
        titleGround: '#f3efe5',
      },
      body: '#edf1f6',
      art: [
        {
          src: `${cms}/2026/05/image19-1.png`,
          alt: '',
          style: { left: '-6%', top: '6%', width: '44%', height: '46%' },
        },
        {
          src: `${cms}/2026/05/image22-1.png`,
          alt: '',
          style: { left: '30%', top: '-6%', width: '40%', height: '40%' },
        },
        {
          src: `${cms}/2026/05/image14-1.png`,
          alt: '',
          style: { right: '-6%', top: '24%', width: '42%', height: '48%' },
        },
        {
          src: `${cms}/2026/05/image16-1.jpg`,
          alt: '',
          style: { left: '10%', bottom: '-8%', width: '46%', height: '40%' },
        },
      ],
    },
    {
      id: 'big-idea',
      number: '05',
      title: 'A shared language',
      kicker: 'The big idea',
      starts: 'The Big Idea',
      tone: 'dark',
      opener: {
        ground: '#2657eb',
        ink: '#fefcf9',
        tint: '#0c112b',
        titleGround: '#2657eb',
      },
      body: '#0c112b',
      art: [
        {
          src: `${cms}/2026/05/image-2-2.png`,
          alt: '',
          style: { left: '4%', top: '6%', width: '48%', height: '70%' },
        },
        {
          src: `${cms}/2026/05/image23-1.png`,
          alt: '',
          style: { right: '-6%', bottom: '-4%', width: '52%', height: '62%' },
        },
      ],
    },
  ];

  const stripTags = (html?: string | null) =>
    (html ?? '')
      .replace(/<[^>]+>/g, '')
      .replace(/&amp;/g, '&')
      .trim();

  // Split top-level blocks into chapters and attach every descendant so groups and galleries still render.
  const chapterBlocks = computed(() => {
    const blocks = allBlocks.value ?? [];
    const childrenOf = new Map<string, GutenbergBlock[]>();
    for (const block of blocks) {
      if (!block.parentClientId) continue;
      const siblings = childrenOf.get(block.parentClientId) ?? [];
      siblings.push(block);
      childrenOf.set(block.parentClientId, siblings);
    }
    const withDescendants = (block: GutenbergBlock): GutenbergBlock[] => [
      block,
      ...(childrenOf.get(block.clientId) ?? []).flatMap(withDescendants),
    ];

    const groups = new Map<string, GutenbergBlock[]>(
      chapters.map((chapter) => [chapter.id, []]),
    );
    let current = chapters[0]!;
    for (const block of blocks.filter(
      (candidate) => !candidate.parentClientId,
    )) {
      if (block.name === 'core/heading') {
        const text = stripTags(block.renderedHtml);
        current =
          chapters.find(
            (chapter) => chapter.starts && text.startsWith(chapter.starts),
          ) ?? current;
      }
      // The impact panel is recomposed as the stat band below.
      if (
        `${block.attributesJSON ?? ''}${JSON.stringify(block.attributes ?? {})}${block.renderedHtml ?? ''}`.includes(
          'is-style-impact-panel',
        )
      )
        continue;
      groups.get(current.id)!.push(...withDescendants(block));
    }
    return groups;
  });

  const stats = [
    { value: '64%', label: 'fewer pages across the three products' },
    { value: '~20%', label: 'faster average task completion' },
    {
      value: '79%',
      label: 'adoption of design system components across 3 applications',
    },
  ];

  const activeId = ref('top');
  let observer: IntersectionObserver | null = null;
  onMounted(() => {
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting)
            activeId.value =
              (entry.target as HTMLElement).dataset.chapter ?? 'top';
      },
      { rootMargin: '-40% 0px -55% 0px' },
    );
    document
      .querySelectorAll('[data-chapter]')
      .forEach((element) => observer!.observe(element));
  });
  onBeforeUnmount(() => observer?.disconnect());

  function jump(id: string) {
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
</script>

<template>
  <div class="uscis-chapters">
    <nav class="chapter-toc" aria-label="Chapters">
      <p class="toc-label">▾ Contents</p>
      <ol>
        <li
          v-for="chapter in chapters"
          :key="chapter.id"
          :class="{ 'is-active': activeId === chapter.id }"
        >
          <a :href="`#${chapter.id}`" @click.prevent="jump(chapter.id)">
            <span class="toc-number">{{ chapter.number }}</span
            >{{ chapter.title }}
          </a>
        </li>
      </ol>
    </nav>

    <!-- Title opener -->
    <header class="title-opener" data-chapter="top">
      <div class="title-art" aria-hidden="true">
        <img
          v-if="shell?.featuredMedia?.sourceUrl"
          :src="shell.featuredMedia.sourceUrl"
          alt=""
        />
      </div>
      <div class="title-block">
        <p class="kicker">Case study · Senior UX Designer · USCIS</p>
        <h1>
          <span class="step-line"
            ><span class="step-ground">Design System</span></span
          >
          <span class="step-line indent"
            ><span class="step-ground">Operations at USCIS</span></span
          >
        </h1>
        <p class="byline">
          Reconciling three appointment-scheduling systems that grew up apart:
          InfoPass, Adjudications and Biometrics.
        </p>
      </div>
    </header>

    <template v-for="(chapter, index) in chapters" :key="chapter.id">
      <!-- Stat band between the introduction and the method -->
      <section v-if="index === 1" class="stat-band" aria-label="Impact">
        <p class="kicker">Impact</p>
        <ul class="stats">
          <li v-for="stat in stats" :key="stat.value">
            <strong>{{ stat.value }}</strong>
            <span>{{ stat.label }}</span>
          </li>
        </ul>
        <ul class="stat-notes">
          <li>Increased stakeholder buy-in and collaboration</li>
          <li>First-ever cross-product design system governance process</li>
          <li>First-ever cross-contract research repository</li>
          <li>Reduced onboarding complexity for designers and developers</li>
        </ul>
      </section>

      <section
        :id="chapter.id"
        class="chapter"
        :class="`is-${chapter.tone}`"
        :data-chapter="chapter.id"
        :style="{
          '--opener-ground': chapter.opener.ground,
          '--opener-ink': chapter.opener.ink,
          '--opener-tint': chapter.opener.tint,
          '--body-ground': chapter.body,
          '--step-ground': chapter.opener.titleGround,
        }"
      >
        <div v-if="index > 0" class="chapter-opener">
          <div class="collage" aria-hidden="true">
            <div
              v-for="art in chapter.art"
              :key="art.src"
              class="collage-piece"
              :style="art.style"
            >
              <img :src="art.src" :alt="art.alt" loading="lazy" />
            </div>
          </div>
          <div class="opener-title">
            <p class="chapter-number">
              Chapter {{ chapter.number }} — {{ chapter.kicker }}
            </p>
            <h2 class="opener-heading">
              <span class="step-ground">{{ chapter.title }}</span>
            </h2>
          </div>
        </div>

        <div class="chapter-body">
          <p v-if="index === 0" class="chapter-number body-number">
            Chapter {{ chapter.number }} — {{ chapter.kicker }}
          </p>
          <BlockRenderer
            v-if="chapterBlocks.get(chapter.id)?.length"
            class="chapter-flow"
            :blocks="chapterBlocks.get(chapter.id)!"
          />
        </div>
      </section>
    </template>
  </div>
</template>

<style lang="scss">
  .uscis-chapters {
    --mono: var(--font-mono);

    background: #f3efe5;

    .kicker,
    .chapter-number {
      margin: 0 0 var(--space-4, 1.5rem);
      font-family: var(--mono);
      font-size: 0.78rem;
      letter-spacing: 0.14em;
      text-transform: uppercase;
    }

    // Stepped title ground: each wrapped line gets its own plate, like the case-study title.
    .step-ground {
      padding: 0.04em 0.22em 0.1em;
      background: var(--step-ground, #f3efe5);
      box-decoration-break: clone;
      -webkit-box-decoration-break: clone;
    }

    .step-line {
      display: block;
    }

    // ToC: site ToC typography, white ink with difference blend so it reads on every ground.
    .chapter-toc {
      position: fixed;
      top: clamp(1.5rem, 4vh, 2.5rem);
      left: clamp(1rem, 2vw, 2rem);
      z-index: 900;
      width: clamp(11rem, 15vw, 15rem);
      color: #fff;
      font-family: var(--mono);
      font-size: 0.82rem;
      line-height: 1.3;
      mix-blend-mode: difference;

      .toc-label {
        margin: 0 0 0.9rem;
        font-weight: 600;
        letter-spacing: 0.14em;
        text-transform: uppercase;
      }

      ol {
        margin: 0;
        padding: 0;
        list-style: none;
      }

      li + li {
        margin-top: 0.55rem;
      }

      a {
        display: grid;
        grid-template-columns: 2.2em 1fr;
        color: rgba(255, 255, 255, 0.6);
        text-decoration: none;
        transition: color 160ms ease;
      }

      .is-active a,
      a:hover {
        color: #fff;
        font-weight: 600;
      }
    }

    // Title opener: halftone hero art at full bleed, title on stepped grounds.
    .title-opener {
      position: relative;
      display: grid;
      align-items: end;
      min-height: 100svh;
      padding: clamp(6rem, 14vh, 10rem) clamp(1rem, 6vw, 6rem)
        clamp(3rem, 10vh, 7rem) clamp(1rem, 22vw, 20rem);
      overflow: hidden;
      background: #2657eb;
    }

    .title-art {
      position: absolute;
      inset: 0;

      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        filter: grayscale(1) contrast(1.25) brightness(1.1);
        mix-blend-mode: multiply;
      }

      &::after {
        content: '';
        position: absolute;
        inset: 0;
        background: radial-gradient(
            circle,
            rgba(12, 17, 43, 0.35) 0.9px,
            transparent 1.3px
          )
          0 0 / 5px 5px;
        mix-blend-mode: multiply;
      }
    }

    .title-block {
      position: relative;
      max-width: 72rem;
      color: #0c112b;

      .kicker {
        display: inline-block;
        padding: 0.4em 0.7em;
        background: #0c112b;
        color: #f3efe5;
      }

      h1 {
        display: grid;
        gap: 0.12em;
        margin: 0;
        font-family: var(--mono);
        font-size: clamp(2.8rem, 8.6vw, 8.5rem);
        font-style: italic;
        font-weight: 500;
        line-height: 1;
        letter-spacing: -0.03em;
      }

      .indent {
        margin-left: 1.2em;
      }

      .byline {
        max-width: 34rem;
        margin: 2rem 0 0 1.2em;
        padding: 0.8rem 1rem;
        background: #f3efe5;
        box-shadow: var(--shadow-hard-high);
        font-family: var(--font-sans);
        font-size: clamp(1rem, 1.4vw, 1.25rem);
        line-height: 1.5;
      }
    }

    // Stat band: large-number interlude.
    .stat-band {
      padding: clamp(5rem, 14vh, 9rem) clamp(1rem, 6vw, 6rem)
        clamp(5rem, 14vh, 9rem) clamp(1rem, 22vw, 20rem);
      background: #2657eb;
      color: #fefcf9;

      .stats {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
        gap: clamp(2rem, 4vw, 4rem);
        margin: 0;
        padding: 0;
        list-style: none;
      }

      strong {
        display: block;
        font-family: var(--mono);
        font-size: clamp(4.5rem, 11vw, 10rem);
        font-style: italic;
        font-weight: 500;
        line-height: 0.9;
        letter-spacing: -0.05em;
      }

      span {
        display: block;
        max-width: 18rem;
        margin-top: 1rem;
        padding-top: 0.8rem;
        border-top: 1px solid rgba(254, 252, 249, 0.5);
        font-family: var(--font-sans);
        font-size: 1.05rem;
        line-height: 1.45;
      }

      .stat-notes {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
        gap: 0.6rem 3rem;
        margin: clamp(3rem, 8vh, 5rem) 0 0;
        padding: 0;
        list-style: none;
        font-family: var(--mono);
        font-size: 0.82rem;

        li::before {
          content: '+ ';
        }
      }
    }

    // Chapter opener: duotone collage of the chapter's own artefacts, giant title on stepped grounds.
    .chapter-opener {
      position: relative;
      display: grid;
      align-items: center;
      min-height: 100svh;
      padding: clamp(5rem, 12vh, 8rem) clamp(1rem, 6vw, 6rem)
        clamp(5rem, 12vh, 8rem) clamp(1rem, 22vw, 20rem);
      overflow: hidden;
      background: var(--opener-ground);
      color: var(--opener-ink);
    }

    .collage {
      position: absolute;
      inset: 0;
    }

    .collage-piece {
      position: absolute;
      overflow: hidden;
      background: var(--opener-tint);

      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        filter: grayscale(1) contrast(1.15) brightness(1.15);
        mix-blend-mode: screen;
        opacity: 0.85;
      }

      &::after {
        content: '';
        position: absolute;
        inset: 0;
        background: radial-gradient(
            circle,
            rgba(12, 17, 43, 0.28) 0.9px,
            transparent 1.3px
          )
          0 0 / 5px 5px;
        mix-blend-mode: multiply;
      }
    }

    .is-light .collage-piece {
      background: var(--opener-ground);

      img {
        mix-blend-mode: multiply;
        opacity: 0.55;
      }

      &::before {
        content: '';
        position: absolute;
        inset: 0;
        z-index: 1;
        background: var(--opener-tint);
        mix-blend-mode: screen;
        opacity: 0.55;
      }
    }

    .opener-title {
      position: relative;
      z-index: 2;

      .chapter-number {
        display: inline-block;
        padding: 0.4em 0.7em;
        background: var(--opener-ink);
        color: var(--opener-ground);
      }
    }

    .opener-heading {
      max-width: 14ch;
      margin: 0;
      color: var(--opener-ink);
      font-family: var(--mono);
      font-size: clamp(3rem, 9vw, 9rem);
      font-style: italic;
      font-weight: 500;
      line-height: 1.02;
      letter-spacing: -0.04em;
    }

    // Chapter body: real CMS blocks in the site's article grid, on the chapter's own ground.
    .chapter-body {
      padding: clamp(5rem, 14vh, 9rem) 0 clamp(6rem, 16vh, 10rem);
      background: var(--body-ground);
    }

    .body-number {
      max-width: var(--article-column, 42rem);
      margin-inline: auto;
      padding-inline: var(--space-4, 1.5rem);
      color: var(--color-ink);
    }

    .chapter-flow > p:first-of-type {
      font-size: clamp(1.4rem, 2.3vw, 2.1rem);
      line-height: 1.32;
      letter-spacing: -0.01em;
      color: var(--color-ink);
    }

    .chapter-flow > h2 {
      margin-top: clamp(4rem, 10vh, 7rem);
      padding-top: 1.2rem;
      border-top: 2px solid currentColor;
      font-size: clamp(1.6rem, 2.6vw, 2.4rem);
    }

    .chapter-flow {
      --underlap-matte-color: var(--body-ground);
    }

    .is-dark .chapter-body {
      --color-ink: #f3efe5;
      --color-ink-90: rgba(243, 239, 229, 0.9);
      --color-ink-80: rgba(243, 239, 229, 0.8);
      --color-ink-30: rgba(243, 239, 229, 0.3);
      --color-ink-08: rgba(243, 239, 229, 0.08);
      --color-muted: #aab2cc;
      --color-primary: #8fa9ff;
      --color-primary-heavy: #b4c6ff;
      --type-heading-color: var(--color-ink);
      --type-body-color: var(--color-ink-90);

      color: var(--color-ink-90);
    }

    @media (max-width: 760px) {
      .chapter-toc {
        display: none;
      }

      .title-opener,
      .chapter-opener,
      .stat-band {
        padding-inline: 1rem;
      }
    }
  }
</style>
