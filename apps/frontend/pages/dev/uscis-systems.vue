<script setup lang="ts">
  import { extractAttribute, extractFirstImage } from '~/utils/block-html';

  import infopassAppointments from '~/assets/uscis-prototype/infopass-appointments.svg?url';
  import adjudicationsAppointments from '~/assets/uscis-prototype/adjudications-appointments.svg?url';
  import biometricsAppointments from '~/assets/uscis-prototype/biometrics-appointments.svg?url';
  import biometricsFilters from '~/assets/uscis-prototype/biometrics-customize-filters.svg?url';

  definePageMeta({ hideSiteNav: true });
  useSiteSeoMeta({
    title: 'USCIS — Three systems, common ground',
    description:
      'An interactive exploration of shared design patterns across three USCIS appointment systems.',
  });

  const caseStudyPath = '/case-studies/design-system-operations-at-uscis';
  const { data: source, error } = await useAsyncData(
    'uscis-systems-prototype-source',
    () => queryWordPressCaseStudyBySlug('design-system-operations-at-uscis'),
  );
  const stage = ref(0);
  const selectedEvidence = ref(0);
  const tracedOperation = ref(0);
  const stages = [
    {
      label: 'Separate systems',
      title: 'Each system had developed separately.',
      description:
        'InfoPass, Adjudications, and Biometrics had evolved independently. Each had its own contract, stakeholders, and ways of working.',
    },
    {
      label: 'Shared work',
      title: 'The systems supported similar tasks.',
      description:
        'The interfaces looked different, but the work had common structure: finding records, narrowing results, and acting on them.',
    },
    {
      label: 'Common patterns',
      title: 'Similar tasks could use the same patterns.',
      description:
        'Teams could reuse ways to browse, filter, and act on records while keeping the differences their products needed.',
    },
  ];
  const activeStage = computed(() => stages[stage.value]!);
  const systems = ['InfoPass', 'Adjudications', 'Biometrics'];
  const operations = ['Records', 'Filters', 'Actions'];
  const evidence = [
    {
      name: 'InfoPass',
      beforeTreatment: 'opposed' as const,
      afterTreatment: 'rectangular' as const,
      before: { id: 413 },
      beforeLabel: 'Existing structure',
      afterLabel: 'Proposed pattern',
      beforeSize: { width: 1427, height: 1210 },
      afterSize: { width: 1920, height: 2202 },
      beforeDetails: [
        {
          label: 'Release controls',
          description:
            'The release action and its reason selector sit above the table.',
          x: 115,
          y: 680,
          width: 390,
          height: 110,
        },
        {
          label: 'Record actions',
          description:
            'Edit, reschedule, and email actions sit within each record row.',
          x: 990,
          y: 910,
          width: 285,
          height: 80,
        },
      ],
      afterDetails: [
        {
          label: 'Bulk actions',
          context: { x: 478, y: 285, width: 668, height: 212 },
          description:
            'Release Appointments sits with the table and the records it acts on.',
          x: 543,
          y: 280,
          width: 538,
          height: 161,
        },
        {
          label: 'Page actions',
          context: { x: 920, y: 150, width: 910, height: 125 },
          description:
            'Customize Filters and Book Appointment are separate from actions on selected records.',
          x: 1209,
          y: 183,
          width: 505,
          height: 75,
        },
      ],
      after: {
        src: infopassAppointments,
        alt: 'Proposed InfoPass appointment list with filters and record actions',
      },
      title: 'Organizing records, filters, and actions',
      description:
        'The proposed layout separated actions for the whole page, selected records, and individual records. Filters sat alongside the table.',
      beforeCaption: 'Original appointment-management screen',
      afterCaption: 'Record-management pattern proposed in the design work',
    },
    {
      name: 'Adjudications',
      beforeTreatment: 'rectangular' as const,
      afterTreatment: 'layers' as const,
      before: { id: 416 },
      beforeLabel: 'Existing structure',
      afterLabel: 'Proposed pattern',
      beforeSize: { width: 2048, height: 781 },
      afterSize: { width: 1920, height: 2298 },
      beforeDetails: [
        {
          label: 'Nested navigation',
          context: { x: 70, y: 145, width: 850, height: 190 },
          description:
            'Administration contains another row of pages, including Manage Users and List of Employees.',
          x: 280,
          y: 195,
          width: 520,
          height: 130,
        },
        {
          label: 'Page tabs',
          context: { x: 220, y: 330, width: 650, height: 270 },
          description:
            'The Manage Sites page introduces another set of tabs for Edit Site and Add Site.',
          x: 400,
          y: 435,
          width: 310,
          height: 75,
        },
      ],
      afterDetails: [
        {
          label: 'Quick filters',
          context: { x: 1008, y: 270, width: 500, height: 80 },
          description:
            'Ready to Transfer is a selected filter preset, rather than another page in the hierarchy.',
          x: 1150,
          y: 275,
          width: 337,
          height: 79,
        },
        {
          label: 'Bulk actions',
          context: { x: 460, y: 360, width: 752, height: 178 },
          description:
            'Schedule and transfer actions sit directly above the selectable records.',
          x: 533,
          y: 359,
          width: 606,
          height: 123,
        },
      ],
      after: {
        src: adjudicationsAppointments,
        alt: 'Proposed Adjudications appointment list with Ready to Transfer selected',
      },
      title: 'Replacing nested pages with filter presets',
      description:
        'The original screen had five levels of navigation. Filter presets kept those workflows available and showed which filters each view used.',
      beforeCaption: 'Original hierarchy, annotated with five layers',
      afterCaption: 'Quick-filter view from the design work',
    },
    {
      name: 'Biometrics',
      beforeTreatment: 'rectangular' as const,
      afterTreatment: 'layers' as const,
      before: {
        src: biometricsAppointments,
        alt: 'Proposed Biometrics appointment list with receipt number, support center, time, date, and applicant columns',
      },
      after: {
        src: biometricsFilters,
        alt: 'Proposed Biometrics dialog for selecting visible filters',
      },
      beforeLabel: 'Proposed appointment list',
      afterLabel: 'Proposed filter controls',
      beforeSize: { width: 1920, height: 2202 },
      afterSize: { width: 1920, height: 2202 },
      beforeDetails: [
        {
          label: 'Shared table structure',
          description:
            'The table uses the same record selection pattern with fields specific to Biometrics.',
          x: 540,
          y: 325,
          width: 1175,
          height: 148,
        },
        {
          label: 'View controls',
          description:
            'Columns and visible filters can be customized from the appointment list.',
          x: 1195,
          y: 185,
          width: 520,
          height: 70,
        },
      ],
      afterDetails: [
        {
          label: 'Separate view settings',
          context: { x: 430, y: 190, width: 1140, height: 110 },
          description:
            'View settings are separate from actions on appointment records.',
          x: 450,
          y: 210,
          width: 1100,
          height: 80,
        },
        {
          label: 'Visible filters',
          context: { x: 415, y: 310, width: 1200, height: 660 },
          description:
            'Checkboxes let people choose which filters appear beside the table.',
          x: 515,
          y: 320,
          width: 1000,
          height: 500,
        },
      ],
      title: 'Using the pattern for Biometrics',
      description:
        'The Biometrics branch uses the same appointment-list structure with different record fields. Both screens here are proposed views from that branch.',
      beforeCaption: 'Appointment list from the Biometrics design branch',
      afterCaption: 'Customize Filters dialog from the same branch',
    },
  ];
  const activeEvidence = computed(() => evidence[selectedEvidence.value]!);
  const artifacts = computed(() => [
    {
      label: activeEvidence.value.beforeLabel,
      caption: activeEvidence.value.beforeCaption,
      treatment: activeEvidence.value.beforeTreatment,
      ...activeEvidence.value.beforeSize,
      details: activeEvidence.value.beforeDetails,
      ...(activeEvidence.value.before.id !== undefined
        ? findImage(activeEvidence.value.before.id)
        : activeEvidence.value.before),
    },
    {
      label: activeEvidence.value.afterLabel,
      caption: activeEvidence.value.afterCaption,
      treatment: activeEvidence.value.afterTreatment,
      ...activeEvidence.value.afterSize,
      details: activeEvidence.value.afterDetails,
      ...activeEvidence.value.after,
    },
  ]);

  const narrativeImages = computed(() => ({
    logos: findImage(405),
    research: findImage(1043),
    governance: findImage(420),
  }));

  function findImage(id: number) {
    const block = source.value?.blocks?.find(
      (candidate) =>
        candidate.name === 'core/image' &&
        candidate.renderedHtml?.includes(`wp-image-${id}`),
    );
    const image = extractFirstImage(block?.renderedHtml);
    return {
      src: extractAttribute(image?.attributes, 'src'),
      alt:
        extractAttribute(image?.attributes, 'alt') || 'USCIS design artifact',
    };
  }
</script>

<template>
  <div class="prototype">
    <nav class="comparison-nav" aria-label="Prototype comparison">
      <NuxtLink to="/" class="signature"
        >Aslan French <span>/ USCIS</span></NuxtLink
      >
      <span class="preview-label">Layout exploration</span>
      <NuxtLink :to="caseStudyPath" class="comparison-link">
        Current case study <span aria-hidden="true">↗</span>
      </NuxtLink>
    </nav>

    <header class="opening">
      <p class="eyebrow">Design system work at USCIS</p>
      <h1>Three systems.<br /><em>Common ground.</em></h1>
      <div class="opening-bottom">
        <a class="explore-link" href="#systems"
          >Compare the systems <span aria-hidden="true">↓</span></a
        >
        <p>
          InfoPass, Adjudications, and Biometrics handled appointment scheduling
          at USCIS. I worked with their teams to identify shared needs and
          develop patterns they could use across all three products.
        </p>
      </div>
    </header>

    <section
      id="systems"
      class="systems-section"
      aria-label="How the three systems could share design patterns"
    >
      <div
        class="stage-controls"
        role="group"
        aria-label="Explore the design approach"
      >
        <button
          v-for="(item, index) in stages"
          :key="item.label"
          type="button"
          :aria-pressed="stage === index"
          :class="{ 'is-selected': stage === index }"
          aria-controls="systems-model"
          @click="stage = index"
        >
          <span class="step-number" aria-hidden="true">{{ index + 1 }}</span>
          {{ item.label }}
          <span class="step-arrow" aria-hidden="true">↗</span>
        </button>
      </div>

      <div id="systems-model" class="model" :class="`stage-${stage}`">
        <div class="model-grid" aria-hidden="true" />
        <svg
          class="connections"
          viewBox="0 0 1200 580"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M205 350 V410 Q205 450 245 450 H560 Q600 450 600 490" />
          <path d="M600 350 V490" />
          <path d="M995 350 V410 Q995 450 955 450 H640 Q600 450 600 490" />
        </svg>

        <div
          v-for="(system, index) in systems"
          :key="system"
          class="system"
          :class="`system-${index}`"
        >
          <h2 class="system-name">{{ system }}</h2>
          <div class="sheet">
            <div class="sheet-top" aria-hidden="true">
              <span /><span /><span />
            </div>
            <div
              v-for="(operation, operationIndex) in operations"
              :key="operation"
              class="module"
              :class="[
                `module-${operationIndex}`,
                {
                  'is-muted': stage === 1 && tracedOperation !== operationIndex,
                },
              ]"
            >
              <span class="module-label">{{ operation }}</span>
              <div
                v-if="operationIndex === 0"
                class="record-lines"
                aria-hidden="true"
              >
                <i v-for="row in 4" :key="row" />
              </div>
              <div
                v-else-if="operationIndex === 1"
                class="filter-lines"
                aria-hidden="true"
              >
                <i /><i /><i />
              </div>
              <div v-else class="action-lines" aria-hidden="true">
                <i /><i />
              </div>
            </div>
          </div>
        </div>

        <div
          v-if="stage === 1"
          class="trace-controls"
          role="group"
          aria-label="Trace a shared pattern"
        >
          <span>Trace the same work:</span>
          <button
            v-for="(operation, index) in operations"
            :key="operation"
            type="button"
            :aria-pressed="tracedOperation === index"
            :class="{ 'is-selected': tracedOperation === index }"
            @click="tracedOperation = index"
          >
            {{ operation }}
          </button>
        </div>

        <div
          class="shared-pattern"
          :class="{ 'is-visible': stage === 2 }"
          :aria-hidden="stage !== 2"
        >
          <span>Query records</span><b aria-hidden="true">→</b
          ><span>Filter results</span><b aria-hidden="true">→</b
          ><span>Act on records</span>
        </div>
        <p class="model-note">
          A schematic of the approach. Original interfaces below.
        </p>
      </div>

      <div class="stage-caption" aria-live="polite" aria-atomic="true">
        <h2>{{ activeStage.title }}</h2>
        <p>{{ activeStage.description }}</p>
      </div>
      <div class="stage-footer">
        <span>Explore each step at your own pace.</span>
        <button type="button" @click="stage = (stage + 1) % stages.length">
          {{ stage === 2 ? 'Start again' : 'Next step' }}
          <span aria-hidden="true">{{ stage === 2 ? '↺' : '→' }}</span>
        </button>
      </div>
    </section>

    <UscisPrototypeArticle :images="narrativeImages">
      <section class="evidence-section" aria-labelledby="evidence-title">
        <div class="evidence-heading">
          <div>
            <p class="eyebrow">Interface changes</p>
            <h2 id="evidence-title">Comparing<br /><em>the interfaces</em></h2>
          </div>
          <div class="evidence-intro">
            <p>
              Many pages displayed records, filtered them, and let users act on
              them. A shared layout could support those tasks across products.
            </p>
            <p class="small-copy">
              These original screens and proposed designs show how that approach
              applied to InfoPass, Adjudications, and Biometrics.
            </p>
          </div>
        </div>

        <div
          class="evidence-controls"
          role="group"
          aria-label="Choose interface evidence"
        >
          <button
            v-for="(item, index) in evidence"
            :key="item.name"
            type="button"
            :aria-pressed="selectedEvidence === index"
            :class="{ 'is-selected': selectedEvidence === index }"
            aria-controls="artifact-pair"
            @click="selectedEvidence = index"
          >
            {{ item.name }} <span aria-hidden="true">↗</span>
          </button>
        </div>
        <div class="evidence-description" aria-live="polite">
          <h3>{{ activeEvidence.title }}</h3>
          <p>{{ activeEvidence.description }}</p>
        </div>
        <div v-if="!error && source" id="artifact-pair" class="artifact-pair">
          <figure
            v-for="artifact in artifacts"
            :key="artifact.src || artifact.label"
            class="artifact"
          >
            <div class="artifact-heading">
              <span>{{ artifact.label }}</span
              ><span aria-hidden="true">↗</span>
            </div>
            <UscisArtifactDetail
              v-if="artifact.src"
              :src="artifact.src"
              :alt="artifact.alt"
              :caption="artifact.caption"
              :width="artifact.width"
              :height="artifact.height"
              :details="artifact.details"
              :treatment="artifact.treatment"
              paired
            />
            <p v-else class="unavailable">This source image is unavailable.</p>
            <figcaption>{{ artifact.caption }}</figcaption>
          </figure>
          <div class="comparison-notes">
            <section
              v-for="artifact in artifacts"
              :key="artifact.label"
              :aria-label="`${artifact.label}: details`"
            >
              <p class="notes-label">{{ artifact.label }}</p>
              <div
                v-for="(detail, index) in artifact.details"
                :key="detail.label"
                class="comparison-note"
              >
                <span class="note-marker" aria-hidden="true">{{
                  index + 1
                }}</span>
                <div>
                  <strong>{{ detail.label }}</strong>
                  <p>{{ detail.description }}</p>
                </div>
              </div>
            </section>
          </div>
        </div>
        <p v-else class="unavailable">
          The original images are unavailable. You can still explore the model
          above or read the full case study.
        </p>
      </section>
    </UscisPrototypeArticle>
  </div>
</template>

<style scoped lang="scss">
  .prototype {
    --model-blue: #2657eb;
    --model-green: #17654f;
    --model-rust: #8b452c;
    background: var(--color-surface-warmer);
    color: var(--color-ink);
    overflow: clip;
  }

  .prototype,
  .prototype * {
    box-sizing: border-box;
  }

  .comparison-nav {
    display: flex;
    align-items: center;
    gap: 24px;
    margin: 0 4vw;
    padding: 25px 0;
    border-bottom: 1px solid var(--color-ink);
    font: 12px var(--font-mono);

    a {
      color: inherit;
      text-decoration: none;
    }
    a:hover {
      text-decoration: underline;
      text-underline-offset: 5px;
    }
  }

  .signature {
    font-weight: 600;
  }
  .signature span {
    color: var(--color-muted);
    font-weight: 400;
  }
  .preview-label {
    margin-left: auto;
    color: var(--color-muted);
  }
  .comparison-link span {
    margin-left: 12px;
    font-size: 20px;
  }
  .opening {
    padding: clamp(48px, 6vw, 100px) 7vw 55px;
  }
  .eyebrow {
    margin: 0 0 24px;
    font: 12px var(--font-mono);
    letter-spacing: 0.07em;
    text-transform: uppercase;
  }

  h1 {
    margin: 0;
    font: 400 clamp(100px, 16vw, 232px)/0.85 var(--font-bodoni);
    letter-spacing: -0.015em;
    em {
      color: var(--model-blue);
      font-weight: 400;
    }
  }

  .opening-bottom {
    display: flex;
    justify-content: space-between;
    align-items: end;
    gap: 40px;
    margin-top: 42px;
  }
  .opening-bottom p {
    max-width: 460px;
    margin: 0;
    font-size: clamp(18px, 1.7vw, 25px);
    line-height: 1.5;
  }
  .explore-link {
    display: inline-flex;
    align-items: center;
    gap: 28px;
    color: var(--color-ink);
    font: 13px var(--font-mono);
    text-decoration: none;
  }
  .explore-link span {
    font-size: 30px;
    transition: transform 200ms ease;
  }
  .explore-link:hover span {
    transform: translateY(5px);
  }
  .systems-section {
    margin: 0 4vw;
    scroll-margin-top: 24px;
  }

  .stage-controls {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    border-top: 1px solid var(--color-ink);
    border-bottom: 1px solid var(--color-ink);
    button {
      display: flex;
      align-items: center;
      gap: 12px;
      min-height: 76px;
      padding: 18px 24px;
      border: 0;
      border-right: 1px solid var(--color-ink);
      background: transparent;
      color: var(--color-ink);
      font: 15px var(--font-mono);
      text-align: left;
      cursor: pointer;
      transition: background 200ms ease;
      &:last-child {
        border-right: 0;
      }
      &:hover {
        background: var(--color-surface-blueprint);
      }
      &.is-selected {
        background: var(--color-ink);
        color: var(--color-surface);
      }
    }
  }

  .step-number {
    opacity: 0.65;
    font-size: 12px;
  }
  .step-arrow {
    margin-left: auto;
    font-size: 22px;
  }
  .model {
    position: relative;
    height: 600px;
    isolation: isolate;
  }
  .model-grid {
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(#2657eb10 1px, transparent 1px),
      linear-gradient(90deg, #2657eb10 1px, transparent 1px);
    background-size: 24px 24px;
    mask-image: linear-gradient(transparent, black 15%, black 80%, transparent);
  }

  .system {
    position: absolute;
    top: 55px;
    width: 29%;
    transition: transform 900ms var(--snappy-ease-out);
  }
  .system-0 {
    left: 3%;
    --tilt: -4deg;
    --drop: 45px;
    --system-color: var(--model-blue);
  }
  .system-1 {
    left: 35.5%;
    --tilt: 2deg;
    --drop: 0px;
    --system-color: var(--model-green);
  }
  .system-2 {
    left: 68%;
    --tilt: 5deg;
    --drop: 72px;
    --system-color: var(--model-rust);
  }
  .stage-0 .system {
    transform: translateY(var(--drop)) rotate(var(--tilt));
  }
  .stage-1 .system {
    transform: translateY(var(--drop));
  }
  .stage-2 .system {
    transform: translateY(0);
  }
  .system-name {
    margin: 0 0 15px;
    color: var(--system-color);
    font: 500 clamp(20px, 2.2vw, 34px)/1.2 var(--font-mono);
    letter-spacing: -0.06em;
  }
  .sheet {
    position: relative;
    height: 300px;
    background: var(--color-surface);
    border: 1px solid var(--color-ink);
    box-shadow: 8px 8px 0 #0c112b16;
  }
  .sheet-top {
    display: flex;
    gap: 6px;
    height: 34px;
    align-items: center;
    padding: 0 14px;
    border-bottom: 1px solid #0c112b26;
  }
  .sheet-top span {
    width: 24px;
    height: 3px;
    background: #0c112b30;
  }
  .sheet-top span:first-child {
    width: 65px;
    background: var(--system-color);
  }
  .module {
    position: absolute;
    padding: 12px;
    border: 1px solid #0c112b30;
    background: var(--color-surface);
    transition:
      top 900ms var(--snappy-ease-out),
      left 900ms var(--snappy-ease-out),
      width 900ms var(--snappy-ease-out),
      height 900ms var(--snappy-ease-out),
      border-color 350ms ease,
      background 350ms ease,
      opacity 250ms ease;
  }
  .module-label {
    display: block;
    margin-bottom: 10px;
    font: 12px var(--font-mono);
  }
  .module-0 {
    left: 8%;
    top: 110px;
    width: 84%;
    height: 155px;
  }
  .module-1 {
    left: 8%;
    top: 48px;
    width: 50%;
    height: 54px;
  }
  .module-2 {
    left: 62%;
    top: 48px;
    width: 30%;
    height: 54px;
  }
  .system-1 .module-0 {
    left: 38%;
    top: 120px;
    width: 54%;
    height: 145px;
  }
  .system-1 .module-1 {
    left: 8%;
    top: 48px;
    width: 26%;
    height: 217px;
  }
  .system-1 .module-2 {
    left: 38%;
    top: 48px;
    width: 54%;
    height: 64px;
  }
  .system-2 .module-0 {
    left: 8%;
    top: 48px;
    width: 84%;
    height: 125px;
  }
  .system-2 .module-1 {
    left: 8%;
    top: 185px;
    width: 45%;
    height: 80px;
  }
  .system-2 .module-2 {
    left: 57%;
    top: 185px;
    width: 35%;
    height: 80px;
  }
  .record-lines {
    display: grid;
    gap: 8px;
  }
  .record-lines i {
    height: 10px;
    border-bottom: 1px solid #0c112b35;
    background: repeating-linear-gradient(
      90deg,
      #0c112b15 0 20%,
      transparent 20% 27%
    );
  }
  .filter-lines {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }
  .filter-lines i {
    width: 22%;
    min-width: 5px;
    height: 5px;
    background: #0c112b25;
  }
  .action-lines {
    display: flex;
    gap: 5px;
  }
  .action-lines i {
    width: 24px;
    height: 5px;
    background: #0c112b45;
  }
  .stage-1 .module-0,
  .stage-2 .module-0 {
    border-color: var(--model-blue);
    background: #eef1fb;
  }
  .stage-1 .module-1,
  .stage-2 .module-1 {
    border-color: var(--model-green);
    background: #edf3ee;
  }
  .stage-1 .module-2,
  .stage-2 .module-2 {
    border-color: var(--model-rust);
    background: #f6eee8;
  }
  .stage-2 .module-0 {
    left: 38%;
    top: 110px;
    width: 54%;
    height: 155px;
  }
  .stage-2 .module-1 {
    left: 8%;
    top: 48px;
    width: 26%;
    height: 217px;
  }
  .stage-2 .module-2 {
    left: 38%;
    top: 48px;
    width: 54%;
    height: 54px;
  }
  .module.is-muted {
    opacity: 0.22;
  }
  .trace-controls {
    position: absolute;
    top: 500px;
    left: 0;
    width: 100%;
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 22px;
    font: 12px var(--font-mono);
  }
  .trace-controls button {
    padding: 10px 0;
    border: 0;
    border-bottom: 2px solid transparent;
    color: var(--color-muted);
    background: transparent;
    font: inherit;
    cursor: pointer;
  }
  .trace-controls button.is-selected {
    color: var(--color-ink);
    border-bottom-color: var(--color-ink);
  }

  .connections {
    position: absolute;
    width: 100%;
    height: 580px;
    inset: 0;
    fill: none;
    stroke: var(--model-blue);
    stroke-width: 2;
  }
  .connections path {
    stroke-dasharray: 700;
    stroke-dashoffset: 700;
    transition: stroke-dashoffset 800ms var(--snappy-ease-out);
  }
  .stage-2 .connections path {
    stroke-dashoffset: 0;
    transition-delay: 250ms;
  }
  .shared-pattern {
    position: absolute;
    pointer-events: none;
    top: 480px;
    left: 15%;
    width: 70%;
    display: flex;
    justify-content: space-around;
    align-items: center;
    gap: 12px;
    padding: 20px;
    background: var(--color-ink);
    color: var(--color-surface);
    font: 14px var(--font-mono);
    opacity: 0;
    transform: translateY(16px);
    transition:
      opacity 300ms ease,
      transform 600ms var(--snappy-ease-out);
  }
  .shared-pattern.is-visible {
    opacity: 1;
    transform: translateY(0);
    transition-delay: 400ms;
  }
  .shared-pattern b {
    color: #a8bfff;
  }
  .model-note {
    position: absolute;
    bottom: 0;
    margin: 0;
    font: 11px var(--font-mono);
    color: var(--color-muted);
  }
  .stage-caption {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8vw;
    min-height: 160px;
    padding: 30px 0 20px;
    border-top: 1px solid var(--color-ink);
  }
  .stage-caption h2 {
    max-width: 520px;
    margin: 0;
    font: italic 500 clamp(26px, 2.8vw, 40px)/1.15 var(--font-mono);
    letter-spacing: -0.035em;
  }
  .stage-caption p {
    max-width: 490px;
    margin: 0;
    font-size: 18px;
    line-height: 1.6;
  }
  .stage-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 20px;
    font: 12px var(--font-mono);
    color: var(--color-muted);
  }
  .stage-footer button {
    border: 0;
    border-bottom: 1px solid var(--color-ink);
    padding: 12px 0;
    background: transparent;
    color: var(--color-ink);
    font: 14px var(--font-mono);
    cursor: pointer;
  }
  .stage-footer button span {
    margin-left: 30px;
    font-size: 22px;
  }
  .evidence-section {
    padding: 120px 4vw 100px;
  }
  .evidence-heading {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8vw;
    align-items: end;
    margin: 0 3vw 50px;
  }
  .evidence-heading h2 {
    margin: 0;
    font: 400 clamp(78px, 10vw, 150px)/0.95 var(--font-bodoni);
    letter-spacing: -0.01em;
  }
  .evidence-heading em {
    color: var(--model-blue);
  }
  .evidence-intro p {
    margin: 0;
    max-width: 450px;
    font-size: 24px;
    line-height: 1.4;
  }
  .evidence-intro .small-copy {
    margin-top: 20px;
    font-size: 15px;
    line-height: 1.6;
    color: var(--color-muted);
  }
  .evidence-controls {
    display: flex;
    gap: 30px;
    border-bottom: 1px solid var(--color-ink);
  }
  .evidence-controls button {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 45px;
    padding: 18px 0;
    border: 0;
    border-bottom: 3px solid transparent;
    margin-bottom: -1px;
    background: transparent;
    color: var(--color-muted);
    font: 18px var(--font-mono);
    cursor: pointer;
  }
  .evidence-controls button.is-selected {
    border-bottom-color: var(--model-blue);
    color: var(--model-blue);
  }
  .evidence-description {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8vw;
    margin: 30px 0;
  }
  .evidence-description h3 {
    margin: 0;
    font: 500 24px var(--font-mono);
    letter-spacing: -0.04em;
  }
  .evidence-description p {
    margin: 0;
    font-size: 16px;
    line-height: 1.6;
  }
  .artifact-pair {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    column-gap: 12px;
    row-gap: 28px;
  }
  .artifact {
    display: flex;
    flex-direction: column;
    min-width: 0;
    margin: 0;
  }
  .comparison-notes {
    display: grid;
    grid-template-columns: 1fr 1fr;
    grid-column: 1 / -1;
    gap: 48px;
    padding-top: 24px;
    border-top: 1px solid color-mix(in srgb, var(--color-ink) 20%, transparent);
  }
  .notes-label {
    margin: 0 0 20px;
    color: var(--color-muted);
    font: 12px var(--font-mono);
  }
  .comparison-note {
    display: flex;
    gap: 12px;
    margin-bottom: 20px;
  }
  .note-marker {
    display: grid;
    place-items: center;
    flex: 0 0 23px;
    height: 23px;
    border: 1px solid var(--color-primary);
    color: var(--color-primary);
    font: 12px var(--font-mono);
  }
  .comparison-note strong {
    font: 14px/1.5 var(--font-mono);
  }
  .comparison-note p {
    margin: 6px 0 0;
    max-width: 42ch;
    font-size: 16px;
    line-height: 1.5;
  }
  .artifact-heading {
    display: flex;
    justify-content: space-between;
    padding: 12px 0;
    border-bottom: 1px solid var(--color-ink);
    color: var(--color-ink);
    font: 12px var(--font-mono);
  }
  .artifact figcaption {
    padding-top: 12px;
    font: 12px/1.5 var(--font-mono);
    color: var(--color-muted);
  }
  .unavailable {
    padding: 32px;
    background: var(--color-surface-blueprint);
  }
  @media (max-width: 900px) {
    .stage-controls button {
      padding: 16px 12px;
      gap: 8px;
      font-size: 12px;
    }
    .step-arrow {
      display: none;
    }
    .module {
      padding: 8px;
    }
    .module-label {
      font-size: 10px;
    }
    .stage-caption {
      gap: 30px;
    }
    .evidence-intro p {
      font-size: 20px;
    }
  }

  @media (max-width: 600px) {
    .comparison-nav {
      flex-wrap: wrap;
      gap: 14px;
      padding: 18px 0;
    }
    .preview-label {
      display: none;
    }
    .comparison-link {
      margin-left: auto;
      font-size: 10px;
    }
    .signature {
      font-size: 10px;
    }
    .opening {
      padding: 48px 5vw 36px;
    }
    .eyebrow {
      font-size: 10px;
      letter-spacing: 0.02em;
    }
    h1 {
      font-size: clamp(64px, 19vw, 110px);
    }
    .opening-bottom {
      flex-direction: column-reverse;
      align-items: start;
      gap: 28px;
      margin-top: 28px;
    }
    .opening-bottom p {
      font-size: 18px;
    }
    .stage-controls button {
      flex-direction: column;
      align-items: start;
      gap: 8px;
      min-height: 85px;
      font-size: 11px;
    }
    .model {
      height: 795px;
    }
    .system {
      left: 4%;
      width: 92%;
      top: 36px;
      display: grid;
      grid-template-columns: 1fr 1.3fr;
      align-items: center;
      gap: 10px;
    }
    .system-0 {
      --tilt: -3deg;
      --drop: 0px;
    }
    .system-1 {
      top: 255px;
      --tilt: 2deg;
      --drop: 0px;
    }
    .system-2 {
      top: 474px;
      --tilt: -2deg;
      --drop: 0px;
    }
    .system-name {
      margin: 0;
      font-size: clamp(16px, 4.5vw, 24px);
      letter-spacing: -0.06em;
    }
    .sheet {
      height: 185px;
      box-shadow: 4px 4px 0 #0c112b16;
    }
    .sheet-top {
      height: 22px;
      padding: 0 8px;
    }
    .module {
      padding: 5px;
    }
    .module-label {
      margin-bottom: 5px;
      font-size: 9px;
    }
    .module-0 {
      top: 76px;
      height: 96px;
    }
    .module-1 {
      top: 32px;
      height: 36px;
    }
    .module-2 {
      top: 32px;
      height: 36px;
    }
    .system-1 .module-0 {
      top: 82px;
      height: 90px;
    }
    .system-1 .module-1 {
      top: 32px;
      height: 140px;
    }
    .system-1 .module-2 {
      top: 32px;
      height: 42px;
    }
    .system-2 .module-0 {
      top: 32px;
      height: 80px;
    }
    .system-2 .module-1 {
      top: 120px;
      height: 52px;
    }
    .system-2 .module-2 {
      top: 120px;
      height: 52px;
    }
    .stage-2 .module-0 {
      top: 76px;
      height: 96px;
    }
    .stage-2 .module-1 {
      top: 32px;
      height: 140px;
    }
    .stage-2 .module-2 {
      top: 32px;
      height: 36px;
    }
    .record-lines {
      gap: 4px;
    }
    .record-lines i {
      height: 6px;
    }
    .connections {
      display: none;
    }
    .trace-controls {
      top: 700px;
      gap: 16px;
      flex-wrap: wrap;
    }
    .trace-controls > span {
      width: 100%;
      text-align: center;
    }
    .shared-pattern {
      top: 696px;
      left: 0;
      width: 100%;
      gap: 8px;
      padding: 18px 10px;
      font-size: 11px;
    }
    .model-note {
      font-size: 10px;
    }
    .stage-caption {
      grid-template-columns: 1fr;
      gap: 18px;
      min-height: 220px;
    }
    .stage-caption h2 {
      font-size: 34px;
    }
    .stage-caption p {
      font-size: 16px;
    }
    .stage-footer > span {
      max-width: 150px;
      font-size: 10px;
    }
    .evidence-section {
      padding-top: 80px;
      padding-bottom: 60px;
    }
    .evidence-heading {
      grid-template-columns: 1fr;
      gap: 28px;
      margin: 0 1vw 36px;
    }
    .evidence-heading h2 {
      font-size: 82px;
    }
    .evidence-description {
      grid-template-columns: 1fr;
      gap: 16px;
    }
    .evidence-controls {
      justify-content: space-between;
      gap: 12px;
    }
    .evidence-controls button {
      font-size: 13px;
      gap: 0;
    }
    .evidence-controls button span {
      display: none;
    }
    .artifact-pair {
      column-gap: 8px;
      row-gap: 20px;
    }
    .artifact-heading {
      min-height: 48px;
      align-items: center;
    }
    .artifact-heading > span:last-child {
      display: none;
    }
    .comparison-notes {
      grid-template-columns: 1fr;
      gap: 12px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    *,
    *::before,
    *::after {
      animation: none !important;
      transition: none !important;
      scroll-behavior: auto !important;
    }
    .stage-0 .system {
      transform: none;
    }
  }
</style>
