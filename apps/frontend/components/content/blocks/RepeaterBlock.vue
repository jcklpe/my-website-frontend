<script setup lang="ts">
  import type { GutenbergBlock } from '~/types/wordpress';
  import { resolveLinkHref } from '~/utils/content-graph';

  interface RepeaterFieldDef {
    key: string;
    label?: string;
    type?: string;
  }

  const props = defineProps<{
    block: GutenbergBlock;
    allBlocks: GutenbergBlock[];
  }>();

  const attrs = computed(() => (props.block.attributes ?? {}) as Record<string, unknown>);
  const view = computed<'list' | 'grid' | 'specs' | 'tabs'>(() => {
    const raw = String(attrs.value.view ?? 'list');
    return raw === 'grid' || raw === 'specs' || raw === 'tabs' ? raw : 'list';
  });
  const fields = computed<RepeaterFieldDef[]>(() =>
    Array.isArray(attrs.value.fields) ? (attrs.value.fields as RepeaterFieldDef[]) : [],
  );
  const items = computed<Record<string, unknown>[]>(() =>
    Array.isArray(attrs.value.items) ? (attrs.value.items as Record<string, unknown>[]) : [],
  );
  const activeTab = ref(0);

  function rowHeading(row: Record<string, unknown>, idx: number): string {
    for (const f of fields.value) {
      if (f.type !== 'link' && f.type !== 'boolean') {
        const val = String(row[f.key] ?? '').trim();
        if (val) return val;
      }
    }
    return `Item ${idx + 1}`;
  }

  function linkField(row: Record<string, unknown>): string {
    for (const f of fields.value) {
      if (f.type === 'link') {
        const href = resolveLinkHref(row[f.key]);
        if (href) return href;
      }
    }
    return '';
  }

  function formatCell(row: Record<string, unknown>, field: RepeaterFieldDef): string {
    const val = row[field.key];
    if (field.type === 'link') return resolveLinkHref(val);
    if (field.type === 'boolean') return val ? 'Yes' : 'No';
    return val == null ? '' : String(val);
  }
</script>

<template>
  <div class="repeater-block" :class="`is-view-${view}`">
    <dl v-if="view === 'specs'" class="repeater-specs">
      <template v-for="(row, idx) in items" :key="idx">
        <div class="repeater-spec-row">
          <dt>{{ row.label ?? row.title ?? `Item ${idx + 1}` }}</dt>
          <dd>
            <template v-if="linkField(row)">
              <NuxtLink v-if="linkField(row).startsWith('/')" :to="linkField(row)">
                {{ row.value ?? row.description ?? linkField(row) }}
              </NuxtLink>
              <a v-else :href="linkField(row)" target="_blank" rel="noopener noreferrer">
                {{ row.value ?? row.description ?? linkField(row) }}
              </a>
            </template>
            <template v-else>{{ row.value ?? row.description ?? '' }}</template>
          </dd>
        </div>
      </template>
    </dl>

    <div v-else-if="view === 'tabs'" class="repeater-tabs">
      <div class="repeater-tab-list" role="tablist">
        <button
          v-for="(row, idx) in items"
          :key="idx"
          type="button"
          role="tab"
          :aria-selected="activeTab === idx"
          :class="{ 'is-active': activeTab === idx }"
          @click="activeTab = idx"
        >
          {{ rowHeading(row, idx) }}
        </button>
      </div>
      <div v-if="items[activeTab]" class="repeater-tab-panel" role="tabpanel">
        <dl class="repeater-detail-list">
          <div v-for="field in fields" :key="field.key" class="repeater-detail-row">
            <dt>{{ field.label || field.key }}</dt>
            <dd>
              <NuxtLink
                v-if="field.type === 'link' && formatCell(items[activeTab], field).startsWith('/')"
                :to="formatCell(items[activeTab], field)"
              >
                {{ formatCell(items[activeTab], field) }}
              </NuxtLink>
              <a
                v-else-if="field.type === 'link' && formatCell(items[activeTab], field)"
                :href="formatCell(items[activeTab], field)"
                target="_blank"
                rel="noopener noreferrer"
              >
                {{ formatCell(items[activeTab], field) }}
              </a>
              <span v-else>{{ formatCell(items[activeTab], field) }}</span>
            </dd>
          </div>
        </dl>
      </div>
    </div>

    <ul v-else :class="view === 'grid' ? 'repeater-grid' : 'repeater-list'">
      <li v-for="(row, idx) in items" :key="idx" class="repeater-entry">
        <template v-for="field in fields" :key="field.key">
          <div v-if="formatCell(row, field)" class="repeater-entry-field">
            <NuxtLink
              v-if="field.type === 'link' && formatCell(row, field).startsWith('/')"
              :to="formatCell(row, field)"
            >
              {{ formatCell(row, field) }}
            </NuxtLink>
            <a
              v-else-if="field.type === 'link'"
              :href="formatCell(row, field)"
              target="_blank"
              rel="noopener noreferrer"
            >
              {{ formatCell(row, field) }}
            </a>
            <span v-else>{{ formatCell(row, field) }}</span>
          </div>
        </template>
      </li>
    </ul>

    <BlockChildren :blocks="allBlocks" :parent-client-id="block.clientId" />
  </div>
</template>

<style scoped lang="scss">
  .repeater-block {
    margin-block: var(--space-6);
  }
  .repeater-list,
  .repeater-grid {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: var(--space-4);
  }
  .repeater-grid {
    grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
  }
  .repeater-entry,
  .repeater-tab-panel {
    border: 1px solid var(--color-border);
    padding: var(--space-4);
    background: var(--color-paper);
  }
  .repeater-specs {
    margin: 0;
    display: grid;
    gap: var(--space-3);
  }
  .repeater-spec-row {
    display: grid;
    grid-template-columns: minmax(8rem, 12rem) minmax(0, 1fr);
    gap: var(--space-4);
    border-bottom: 1px solid var(--color-border);
    padding-bottom: var(--space-2);
  }
  .repeater-spec-row dt {
    font-weight: 600;
  }
  .repeater-spec-row dd {
    margin: 0;
  }
  .repeater-tab-list {
    display: flex;
    gap: var(--space-2);
    flex-wrap: wrap;
    margin-bottom: var(--space-3);
  }
  .repeater-tab-list button {
    border: 1px solid var(--color-border);
    background: var(--color-paper);
    padding: var(--space-2) var(--space-3);
    cursor: pointer;
  }
  .repeater-tab-list button.is-active {
    background: var(--color-ink);
    color: var(--color-paper);
  }
</style>
