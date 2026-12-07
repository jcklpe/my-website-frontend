import { defineAsyncComponent, type Component } from 'vue';
import type { GutenbergBlock } from '~/types/wordpress';

type BlockComponentModule = {
  default: Component;
};

type BlockComponentLoader = () => Promise<BlockComponentModule>;

const contentShellLoaders: Record<string, BlockComponentLoader> = {
  BlockChildren: () => import('~/components/content/BlockChildren.vue'),
  BlockRenderer: () => import('~/components/content/BlockRenderer.vue'),
  FloatBreakoutGroup: () =>
    import('~/components/content/FloatBreakoutGroup.vue'),
  UnsupportedBlock: () => import('~/components/content/UnsupportedBlock.vue'),
};

export const blockComponentLoaders: Record<string, BlockComponentLoader> = {
  'core/paragraph': () =>
    import('~/components/content/blocks/ParagraphBlock.vue'),
  'core/heading': () => import('~/components/content/blocks/HeadingBlock.vue'),
  'core/image': () => import('~/components/content/blocks/ImageBlock.vue'),
  'core/quote': () => import('~/components/content/blocks/QuoteBlock.vue'),
  'core/list': () => import('~/components/content/blocks/ListBlock.vue'),
  'core/group': () => import('~/components/content/blocks/GroupBlock.vue'),
  'core/columns': () => import('~/components/content/blocks/ColumnsBlock.vue'),
  'core/column': () => import('~/components/content/blocks/ColumnBlock.vue'),
  'core/gallery': () => import('~/components/content/blocks/GalleryBlock.vue'),
  'core/spacer': () => import('~/components/content/blocks/SpacerBlock.vue'),
  'core/separator': () =>
    import('~/components/content/blocks/SeparatorBlock.vue'),
  'core/code': () => import('~/components/content/blocks/CodeBlock.vue'),
  'core/preformatted': () =>
    import('~/components/content/blocks/PreformattedBlock.vue'),
  'core/table': () => import('~/components/content/blocks/TableBlock.vue'),
  'core/pullquote': () =>
    import('~/components/content/blocks/PullquoteBlock.vue'),
  'core/embed': () => import('~/components/content/blocks/EmbedBlock.vue'),
  'core/html': () => import('~/components/content/blocks/HtmlBlock.vue'),
  'core/buttons': () => import('~/components/content/blocks/ButtonsBlock.vue'),
  'core/button': () => import('~/components/content/blocks/ButtonBlock.vue'),
  'core/media-text': () =>
    import('~/components/content/blocks/MediaTextBlock.vue'),
  'core/audio': () => import('~/components/content/blocks/AudioBlock.vue'),
  'core/video': () => import('~/components/content/blocks/VideoBlock.vue'),
  'core/file': () => import('~/components/content/blocks/FileBlock.vue'),
  'core/details': () => import('~/components/content/blocks/DetailsBlock.vue'),
  'core/accordion': () =>
    import('~/components/content/blocks/AccordionBlock.vue'),
  'core/footnotes': () =>
    import('~/components/content/blocks/FootnotesBlock.vue'),
  'my-website/mega-gallery': () =>
    import('~/components/content/blocks/MegaGalleryBlock.vue'),
  'tailless/repeater': () =>
    import('~/components/content/blocks/RepeaterBlock.vue'),
  'tailless/collection': () =>
    import('~/components/content/blocks/CollectionBlock.vue'),
  'tailless/testimonial': () =>
    import('~/components/content/blocks/TestimonialBlock.vue'),
};

export const blockComponentRegistry = Object.fromEntries(
  Object.entries(blockComponentLoaders).map(([blockName, loader]) => [
    blockName,
    defineAsyncComponent(loader),
  ]),
) as Record<string, Component>;

const warmedModules = new Map<string, Promise<void>>();

function warmModule(key: string, loader: BlockComponentLoader) {
  const existing = warmedModules.get(key);
  if (existing) return existing;

  const request = loader().then(
    () => {},
    () => {
      warmedModules.delete(key);
    },
  );
  warmedModules.set(key, request);
  return request;
}

export function warmContentBlockModules(
  blocks: GutenbergBlock[] | null | undefined,
) {
  if (!import.meta.client) {
    return Promise.resolve();
  }

  const requests: Promise<void>[] = [];
  for (const [moduleName, loader] of Object.entries(contentShellLoaders)) {
    requests.push(warmModule(`content-shell:${moduleName}`, loader));
  }

  const blockNames = new Set(blocks?.map((block) => block.name) ?? []);
  for (const blockName of blockNames) {
    const loader = blockComponentLoaders[blockName];
    if (loader) requests.push(warmModule(`block:${blockName}`, loader));
  }

  return Promise.all(requests).then(() => {});
}
