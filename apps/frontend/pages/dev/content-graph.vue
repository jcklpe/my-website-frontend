<script setup lang="ts">
  // Renders any entry from its content graph (content/**/*.json) through the site's existing BlockRenderer, and composes a page from nodes picked out of entries by ID.
  import {
    compileContentGraph,
    type ContentGraph,
    type GraphNode,
  } from '~/utils/content-graph';
  import {
    listAllContentGraphSlugs,
    loadAnyContentGraphBySlug,
  } from '~/utils/content-store';

  useSiteSeoMeta({
    title: 'Content graph viewer',
    description: 'Inspect and remix content-graph documents.',
  });

  const slugs = listAllContentGraphSlugs();

  async function loadGraph(slug: string) {
    return loadAnyContentGraphBySlug(slug);
  }

  const route = useRoute();
  const router = useRouter();
  const slug = computed(() =>
    String(route.query.slug ?? 'design-system-operations-at-uscis'),
  );
  const mode = computed(() =>
    route.query.mode === 'remix' ? 'remix' : 'entry',
  );

  const { data: graph } = await useAsyncData(
    () => `content-graph:${slug.value}`,
    () => loadGraph(slug.value),
    { watch: [slug] },
  );
  const blocks = computed(() =>
    graph.value ? compileContentGraph(graph.value) : [],
  );

  // Outline of the node tree, so the IDs an agent would use are visible next to the render.
  const outline = computed(() => {
    const g = graph.value;
    if (!g) return [];
    const rows: { id: string; type: string; depth: number; text: string }[] =
      [];
    const visit = (id: string, depth: number) => {
      const node = g.nodes[id];
      if (!node) return;
      const text = (node.inline ?? [])
        .map((span) => ('text' in span ? span.text : ''))
        .join('')
        .slice(0, 60);
      rows.push({ id, type: node.type, depth, text });
      node.children?.forEach((child) => visit(child, depth + 1));
    };
    g.doc.children.forEach((id) => visit(id, 0));
    return rows;
  });
  const selected = ref<GraphNode | null>(null);
  const showOutline = ref(true);

  // Remix: one `slug:nodeId` per line. Each picked node brings its subtree and assets with it.
  const defaultPicks = [
    'design-system-operations-at-uscis:heading-starting-small',
    'design-system-operations-at-uscis:group-impact-panel-impact',
    'design-principles-for-enzo-a4f9af10cd03:p-in-my-last-post',
    'design-principles-for-enzo-a4f9af10cd03:code-enzo-code',
    'branding-for-deep-dimension-vr:gallery-gallery',
  ].join('\n');
  const picks = ref(defaultPicks);
  const remixBlocks = ref<ReturnType<typeof compileContentGraph>>([]);
  const remixErrors = ref<string[]>([]);

  async function buildRemix() {
    const errors: string[] = [];
    const merged: ContentGraph = {
      doc: {
        schema: 'content-graph/0.1',
        id: 'remix',
        kind: 'post',
        slug: 'remix',
        title: 'Remix',
        children: [],
      },
      nodes: {},
      assets: {},
    };
    for (const line of picks.value
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)) {
      const [pickSlug, nodeId] = line.split(':');
      const source = pickSlug ? await loadGraph(pickSlug) : null;
      // Gallery picks accept a prefix so "gallery" finds the first gallery node.
      const id =
        source && nodeId
          ? source.nodes[nodeId]
            ? nodeId
            : Object.keys(source.nodes).find((key) => key.startsWith(nodeId))
          : undefined;
      if (!source || !id) {
        errors.push(`Not found: ${line}`);
        continue;
      }
      // Namespace IDs by source so nodes from different entries never collide.
      const copy = (nodeKey: string, parent?: string): string => {
        const node = source.nodes[nodeKey]!;
        const newId = `${pickSlug}:${nodeKey}`;
        merged.nodes[newId] = {
          ...node,
          id: newId,
          parent,
          children: node.children?.map((child) => copy(child, newId)),
        };
        return newId;
      };
      merged.doc.children.push(copy(id));
      Object.assign(merged.assets, source.assets);
    }
    remixErrors.value = errors;
    remixBlocks.value = compileContentGraph(merged);
  }

  watch(mode, (value) => value === 'remix' && buildRemix(), {
    immediate: true,
  });

  function setQuery(query: Record<string, string>) {
    router.replace({ query: { ...route.query, ...query } });
  }
</script>

<template>
  <div class="content-graph-trial">
    <header class="trial-bar">
      <strong>Content graph trial</strong>
      <div class="trial-modes">
        <button
          :class="{ 'is-active': mode === 'entry' }"
          @click="setQuery({ mode: 'entry' })"
        >
          Entry
        </button>
        <button
          :class="{ 'is-active': mode === 'remix' }"
          @click="setQuery({ mode: 'remix' })"
        >
          Remix
        </button>
      </div>
      <select
        v-if="mode === 'entry'"
        :value="slug"
        @change="setQuery({ slug: ($event.target as HTMLSelectElement).value })"
      >
        <option v-for="s in slugs" :key="s" :value="s" :selected="s === slug">
          {{ s }}
        </option>
      </select>
      <label v-if="mode === 'entry'" class="trial-check">
        <input v-model="showOutline" type="checkbox" /> Node outline
      </label>
      <span v-if="mode === 'entry' && graph" class="trial-meta">
        {{ Object.keys(graph.nodes).length }} nodes ·
        {{ Object.keys(graph.assets).length }} assets
      </span>
    </header>

    <div
      v-if="mode === 'entry'"
      class="trial-layout"
      :class="{ 'has-outline': showOutline }"
    >
      <main class="trial-article">
        <h1 class="trial-title">{{ graph?.doc.title }}</h1>
        <BlockRenderer class="content" :blocks="blocks" />
      </main>
      <aside v-if="showOutline" class="trial-outline">
        <ol>
          <li
            v-for="row in outline"
            :key="row.id"
            :style="{ paddingLeft: `${row.depth * 12}px` }"
            :class="{ 'is-selected': selected?.id === row.id }"
            @click="selected = graph?.nodes[row.id] ?? null"
          >
            <code>{{ row.id }}</code>
            <span class="trial-type">{{ row.type }}</span>
          </li>
        </ol>
        <pre v-if="selected" class="trial-json">{{
          JSON.stringify(selected, null, 2)
        }}</pre>
      </aside>
    </div>

    <div v-else class="trial-layout has-outline">
      <main class="trial-article">
        <h1 class="trial-title">
          Remixed from
          {{
            new Set(
              picks
                .split('\n')
                .filter(Boolean)
                .map((l) => l.split(':')[0]),
            ).size
          }}
          entries
        </h1>
        <BlockRenderer class="content" :blocks="remixBlocks" />
      </main>
      <aside class="trial-outline">
        <p>
          One <code>slug:nodeId</code> per line. Each node brings its subtree.
        </p>
        <textarea v-model="picks" rows="10" spellcheck="false" />
        <button @click="buildRemix">Compose</button>
        <p v-for="error in remixErrors" :key="error" class="trial-error">
          {{ error }}
        </p>
      </aside>
    </div>
  </div>
</template>

<style lang="scss" scoped>
  .content-graph-trial {
    min-height: 100vh;
    background: var(--color-surface-softer, #fefcf9);
  }

  .trial-bar {
    position: sticky;
    top: 0;
    z-index: 20;
    display: flex;
    flex-wrap: wrap;
    gap: 12px 16px;
    align-items: center;
    padding: 10px 16px;
    font:
      500 13px/1.3 'IBM Plex Mono',
      monospace;
    color: #fefcf9;
    background: #0c112b;

    select,
    button {
      font: inherit;
      color: inherit;
      background: transparent;
      border: 1px solid rgb(254 252 249 / 40%);
      padding: 4px 8px;
    }

    select option {
      color: #0c112b;
    }

    .is-active {
      background: #2657eb;
      border-color: #2657eb;
    }
  }

  .trial-modes {
    display: flex;
    gap: 4px;
  }

  .trial-meta {
    opacity: 0.7;
  }

  .trial-layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr);

    &.has-outline {
      grid-template-columns: minmax(0, 1fr) minmax(280px, 360px);
    }
  }

  .trial-article {
    min-width: 0;
    padding-block: 48px 96px;
  }

  .trial-title {
    max-width: 46rem;
    margin: 0 auto 32px;
    padding-inline: 16px;
    font-family: 'IBM Plex Mono', monospace;
    font-style: italic;
    font-weight: 500;
  }

  .trial-outline {
    position: sticky;
    top: 42px;
    height: calc(100vh - 42px);
    overflow: auto;
    padding: 16px;
    font:
      12px/1.45 'IBM Plex Mono',
      monospace;
    background: #edf1f6;
    border-left: 1px solid rgb(12 17 43 / 15%);

    ol {
      margin: 0;
      padding: 0;
      list-style: none;
    }

    li {
      display: flex;
      gap: 8px;
      justify-content: space-between;
      padding-block: 2px;
      cursor: pointer;

      &:hover,
      &.is-selected {
        background: rgb(38 87 235 / 12%);
      }
    }

    code {
      overflow-wrap: anywhere;
    }

    textarea {
      width: 100%;
      font: inherit;
      padding: 8px;
    }

    button {
      margin-top: 8px;
      font: inherit;
      padding: 4px 12px;
    }
  }

  .trial-type {
    flex: none;
    opacity: 0.55;
  }

  .trial-json {
    position: sticky;
    bottom: 0;
    max-height: 40vh;
    overflow: auto;
    margin: 12px 0 0;
    padding: 10px;
    font-size: 11px;
    white-space: pre-wrap;
    color: #fefcf9;
    background: #0c112b;
  }

  .trial-error {
    color: #b42318;
  }

  @media (width <= 760px) {
    .trial-layout.has-outline {
      grid-template-columns: minmax(0, 1fr);
    }

    .trial-outline {
      position: static;
      height: auto;
      border-left: 0;
    }
  }
</style>
