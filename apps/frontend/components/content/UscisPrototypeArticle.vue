<script setup lang="ts">
  type SourceImage = { src: string | null; alt: string };
  defineProps<{
    images: {
      logos: SourceImage;
      research: SourceImage;
      governance: SourceImage;
    };
  }>();

  const { openImage } = useImageLightbox();
  // Crop the original comparison without copying or altering the CMS asset.
  const marks = [
    {
      name: 'InfoPass',
      before: crop(410, 55, 630, 220),
      after: crop(1340, 65, 825, 200),
    },
    {
      name: 'Adjudications',
      before: crop(50, 345, 985, 150),
      after: crop(1340, 325, 825, 170),
    },
    {
      name: 'Biometrics',
      before: crop(50, 515, 985, 210),
      after: crop(1340, 555, 825, 200),
    },
  ];

  function crop(x: number, y: number, width: number, height: number) {
    return {
      viewBox: `${x} ${y} ${width} ${height}`,
      bounds: { x, y, width, height },
    };
  }

  function inspectGovernance(event: MouseEvent, image: SourceImage) {
    if (!image.src) return;
    const button = event.currentTarget as HTMLButtonElement;
    void openImage(
      image.src,
      image.alt,
      button.querySelector('img') ?? undefined,
    );
  }
</script>

<template>
  <article class="account" aria-label="USCIS project account">
    <section
      class="identity"
      aria-label="The three products before and after the redesign"
    >
      <div v-if="images.logos.src" class="logo-comparison">
        <span class="direction" aria-hidden="true">↗</span>
        <figure v-for="mark in marks" :key="mark.name" class="logo-pair">
          <svg
            class="original-mark"
            :viewBox="mark.before.viewBox"
            role="img"
            :aria-label="`Original ${mark.name} logo`"
          >
            <defs>
              <clipPath :id="`original-${mark.name}`">
                <rect v-bind="mark.before.bounds" />
              </clipPath>
            </defs>
            <image
              :href="images.logos.src"
              width="2220"
              height="788"
              :clip-path="`url(#original-${mark.name})`"
            />
          </svg>
          <svg
            class="revised-mark"
            :viewBox="mark.after.viewBox"
            role="img"
            :aria-label="`Revised ${mark.name} logo`"
          >
            <defs>
              <clipPath :id="`revised-${mark.name}`">
                <rect v-bind="mark.after.bounds" />
              </clipPath>
            </defs>
            <image
              :href="images.logos.src"
              width="2220"
              height="788"
              :clip-path="`url(#revised-${mark.name})`"
            />
          </svg>
          <figcaption class="sr-only">
            {{ mark.name }}: original and revised logo.
          </figcaption>
        </figure>
      </div>
      <p v-else class="missing">The original logo comparison is unavailable.</p>
    </section>

    <nav class="reading-links" aria-label="In this project account">
      <a href="#research">Research</a>
      <a href="#inventory">Feature inventory</a>
      <a href="#shared-patterns">Three levels of shared patterns</a>
      <a href="#governance">Design governance</a>
    </nav>

    <section
      id="research"
      class="chapter research"
      aria-labelledby="research-title"
    >
      <header class="chapter-heading">
        <p class="eyebrow">Research</p>
        <h2 id="research-title">Starting with<br /><em>InfoPass</em></h2>
      </header>
      <div class="research-layout">
        <aside class="research-evidence" aria-label="Research scope">
          <img
            v-if="images.research.src"
            :src="images.research.src"
            alt=""
            loading="lazy"
          />
          <dl class="research-counts">
            <div>
              <dt>Interviews</dt>
              <dd>25</dd>
            </div>
            <div>
              <dt>Departments</dt>
              <dd>4</dd>
            </div>
            <div>
              <dt>User roles</dt>
              <dd>6</dd>
            </div>
            <div>
              <dt>Critical usability issues</dt>
              <dd>12</dd>
            </div>
          </dl>
        </aside>
        <div class="prose">
          <p>
            Each product had its own contract, stakeholders, and history.
            Decisions that made sense within one team had produced different
            interfaces and workflows across the three systems. Changing them
            meant understanding why those differences existed.
          </p>
          <p>
            I started with InfoPass. It was the least complex application, and
            its product owner was open to trying a different approach. That gave
            us a place to test changes before asking other teams to adopt them.
          </p>
          <p>
            I called the first phase “gumshoe research.” I wanted to understand
            how work moved between departments, why particular forms and fields
            existed, and where handoffs broke down. Some constraints came from
            the technology; others came from the organization.
          </p>
          <p>
            The interviews also gave us material other teams could use. We
            established a research repository across contracts so findings could
            inform work beyond the team that first collected them.
          </p>
        </div>
      </div>
    </section>

    <section
      id="inventory"
      class="chapter inventory"
      aria-labelledby="inventory-title"
    >
      <header class="chapter-heading">
        <p class="eyebrow">Feature inventory</p>
        <h2 id="inventory-title">
          Describing what<br /><em>the systems did</em>
        </h2>
      </header>
      <div class="inventory-layout">
        <div class="prose">
          <p>
            Next, I described the products in terms of nouns and verbs: the
            things people worked with and the actions they took. This let us
            compare functionality without starting with a debate about page
            layouts.
          </p>
          <p>
            A case has a status and an assigned investigator. Someone needs to
            view it, edit it, assign it, or update its status. Describing those
            relationships made it easier to see when separate pages were
            supporting the same underlying task.
          </p>
          <p>
            The inventory became a reference for design, development, and
            product discussions. It connected what we had learned about the work
            to decisions about the interface.
          </p>
        </div>
        <figure class="inventory-example">
          <div class="entity investigator">
            <h3>Investigator</h3>
            <ul>
              <li>Name</li>
              <li>Email address</li>
              <li>Phone number</li>
              <li>Role (e.g. Admin, Case Worker)</li>
              <li>Office location</li>
            </ul>
          </div>
          <div class="entity">
            <h3>Case</h3>
            <ul>
              <li>Case number</li>
              <li>Date opened</li>
              <li>Status (open, assigned, resolved, closed)</li>
              <li>Assigned investigator</li>
              <li>Subject of investigation (linked User)</li>
              <li>Description</li>
            </ul>
          </div>
          <div class="entity-actions">
            <h3>Verbs</h3>
            <ul>
              <li>View <strong>case</strong> details</li>
              <li>View <strong>investigator</strong> details</li>
              <li>Create new <strong>case</strong></li>
              <li>Create new <strong>investigator</strong></li>
              <li>Edit <strong>investigator</strong></li>
              <li>Edit <strong>case</strong></li>
              <li>
                Assign <strong>case</strong> to <strong>investigator</strong>
              </li>
              <li>Update <strong>case</strong> status</li>
              <li>Change <strong>investigator</strong> role</li>
            </ul>
          </div>
          <figcaption>The nouns and verbs inventory example.</figcaption>
        </figure>
      </div>
    </section>

    <section
      id="shared-patterns"
      class="chapter patterns"
      aria-labelledby="patterns-title"
    >
      <header class="chapter-heading">
        <p class="eyebrow">Converging on patterns</p>
        <h2 id="patterns-title">
          Shared patterns,<br /><em>at three levels</em>
        </h2>
      </header>
      <div class="prose">
        <p>
          The inventory revealed similarities at different scales: individual
          controls, pages, and the structure of whole products. Each gave us a
          place to align without changing everything at once.
        </p>
      </div>
      <ol class="pattern-levels">
        <li>
          <span class="level-number" aria-hidden="true">01</span>
          <h3>Elements</h3>
          <p>
            One table filtered by first and last name; another used a full-name
            field. Where the work was the same, controls and display conventions
            could be shared.
          </p>
          <p class="level-example">Names, fields, and controls</p>
        </li>
        <li>
          <span class="level-number" aria-hidden="true">02</span>
          <h3>Pages</h3>
          <p>
            “Manage Users” and “List of Employees” both listed users. Different
            views of the same records could share a page while preserving the
            tasks people needed to do.
          </p>
          <p class="level-example">Related views of the same records</p>
        </li>
        <li>
          <span class="level-number" aria-hidden="true">03</span>
          <h3>Structure</h3>
          <p>
            Appointments and sites had different page hierarchies, but both
            involved finding records and acting on them. A common structure
            could carry across products.
          </p>
          <a class="level-example" href="#evidence-title"
            >Compare the screens below ↓</a
          >
        </li>
      </ol>
    </section>

    <slot />

    <section
      id="governance"
      class="chapter governance"
      aria-labelledby="governance-title"
    >
      <header class="chapter-heading">
        <p class="eyebrow">Design governance</p>
        <h2 id="governance-title">Agreeing on<br /><em>shared patterns</em></h2>
      </header>
      <div class="governance-layout">
        <div class="prose">
          <p>
            At each level, reusing a pattern also meant agreeing on how it
            should change. Teams needed a way to discuss a proposal, decide
            whether it applied across products, and keep track of the decisions
            they made.
          </p>
          <p>
            Adoption was gradual and opt-in. A team could use a pattern where it
            helped without aligning its whole product at once. Standards
            developed through product work and were shared with the other teams.
          </p>
          <p>
            The research repository, feature inventory, and governance process
            supported that coordination. They gave people a common reference
            while leaving room for the needs of each product.
          </p>
          <p>
            I also made an
            <a href="https://github.com/jcklpe/design-ops-hackpack"
              >open-source template for design-system governance</a
            >
            available for other teams to use.
          </p>
        </div>
        <figure v-if="images.governance.src" class="governance-figure">
          <button
            type="button"
            aria-label="Enlarge design governance workflow"
            @click="inspectGovernance($event, images.governance)"
          >
            <img
              :src="images.governance.src"
              :alt="images.governance.alt"
              loading="lazy"
            />
            <span>View full image ↗</span>
          </button>
          <figcaption>The governance workflow from the case study.</figcaption>
        </figure>
      </div>
    </section>
  </article>
</template>

<style scoped lang="scss">
  .account {
    padding-top: 100px;
  }
  .identity {
    margin: 0 7vw 60px;
  }
  .logo-comparison {
    position: relative;
    min-height: 450px;
    isolation: isolate;
    mix-blend-mode: multiply;
  }
  .logo-pair {
    display: contents;
  }
  .logo-pair svg {
    position: absolute;
    overflow: hidden;
    width: 40%;
    height: 90px;
  }
  .original-mark {
    left: 0;
  }
  .logo-pair:nth-of-type(1) .original-mark {
    top: 70px;
    width: 29%;
    transform: rotate(-7deg);
  }
  .logo-pair:nth-of-type(2) .original-mark {
    top: 190px;
    left: 5%;
    transform: rotate(4deg);
  }
  .logo-pair:nth-of-type(3) .original-mark {
    top: 305px;
    left: 1%;
    width: 36%;
    transform: rotate(-3deg);
  }
  .logo-pair .revised-mark {
    left: 59%;
    width: 41%;
  }
  .logo-pair:nth-of-type(1) .revised-mark {
    top: 20px;
  }
  .logo-pair:nth-of-type(2) .revised-mark {
    top: 145px;
  }
  .logo-pair:nth-of-type(3) .revised-mark {
    top: 270px;
  }
  .direction {
    position: absolute;
    left: 44%;
    top: 135px;
    color: var(--color-primary);
    font: 110px/1 var(--font-mono);
  }
  .reading-links {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 20px;
    margin: 0 7vw;
    padding: 22px 0;
    border-block: 1px solid var(--color-ink);
    font: 13px var(--font-mono);
  }
  .reading-links a {
    color: var(--color-ink);
    text-underline-offset: 5px;
  }
  .chapter {
    padding: 80px 7vw;
    scroll-margin-top: 24px;
  }
  .chapter-heading {
    margin-bottom: 40px;
  }
  .eyebrow {
    margin: 0 0 18px;
    font: 12px var(--font-mono);
  }
  .chapter-heading h2 {
    margin: 0;
    font: 400 clamp(65px, 8vw, 118px)/0.95 var(--font-bodoni);
  }
  .chapter-heading em {
    color: var(--color-primary);
    font-weight: 400;
  }
  .research-layout {
    display: grid;
    grid-template-columns: 0.9fr 1.1fr;
    gap: 8vw;
    align-items: start;
  }
  .research-evidence {
    position: sticky;
    top: 40px;
  }
  .research-evidence > img {
    display: block;
    width: 100%;
    max-height: 400px;
    object-fit: contain;
  }
  .research-counts {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 25px;
    padding-top: 20px;
    border-top: 1px solid var(--color-primary);
    margin: 15px 0 0;
  }
  .research-counts div {
    display: flex;
    flex-direction: column-reverse;
  }
  .research-counts dt {
    font: 12px/1.4 var(--font-mono);
  }
  .research-counts dd {
    margin: 0;
    color: var(--color-primary);
    font: 400 60px/1.1 var(--font-bodoni);
  }
  .prose {
    max-width: 65ch;
  }
  .prose p {
    margin: 0 0 1.2em;
    font-size: clamp(18px, 1.65vw, 21px);
    line-height: 1.65;
  }
  .prose p:last-child {
    margin-bottom: 0;
  }
  .prose a {
    color: var(--color-primary);
    text-underline-offset: 4px;
  }
  .inventory {
    background: var(--color-surface);
    border-block: 1px solid #0c112b30;
  }
  .inventory-layout {
    display: grid;
    grid-template-columns: 1fr;
    gap: 45px;
    align-items: start;
  }
  .inventory-example {
    display: grid;
    grid-template-columns: 1fr 1fr 1.15fr;
    gap: 20px;
    margin: 0;
    padding-top: 5px;
  }
  .entity {
    padding: 24px 18px;
    border: 1px solid var(--color-primary);
    background: #eef1fb;
  }
  .entity h3 {
    margin: 0 0 24px;
    color: var(--color-primary);
    font: 500 24px var(--font-mono);
  }
  .entity ul {
    margin: 0;
    padding: 0;
    list-style: none;
    font: 13px/1.6 var(--font-mono);
  }
  .entity li + li {
    margin-top: 12px;
  }
  .investigator {
    background: var(--color-ink);
    color: var(--color-surface);
    border-color: var(--color-ink);
  }
  .investigator h3 {
    color: var(--color-surface);
  }
  .entity-actions {
    padding: 24px 0;
  }
  .entity-actions h3 {
    margin: 0 0 24px;
    font: 500 24px var(--font-mono);
  }
  .entity-actions ul {
    margin: 0;
    padding-left: 18px;
    font-size: 16px;
    line-height: 1.5;
  }
  .entity-actions li + li {
    margin-top: 10px;
  }
  .inventory-example figcaption {
    grid-column: 1 / -1;
    font: 12px/1.5 var(--font-mono);
    color: var(--color-muted);
  }
  .patterns {
    border-bottom: 1px solid var(--color-ink);
  }
  .pattern-levels {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 36px;
    margin: 45px 0 0;
    padding: 0;
    list-style: none;
  }
  .pattern-levels li {
    display: flex;
    flex-direction: column;
    border-top: 1px solid var(--color-primary);
    padding-top: 18px;
  }
  .level-number {
    color: var(--color-primary);
    font: 400 60px/1 var(--font-bodoni);
  }
  .pattern-levels h3 {
    margin: 20px 0 12px;
    font: 500 24px var(--font-mono);
  }
  .pattern-levels p {
    margin: 0 0 24px;
    font-size: 17px;
    line-height: 1.6;
  }
  .pattern-levels .level-example {
    margin: auto 0 0;
    padding-top: 16px;
    color: var(--color-primary);
    font: 12px/1.6 var(--font-mono);
    text-underline-offset: 4px;
  }
  .governance {
    border-top: 1px solid var(--color-ink);
  }
  .governance-layout {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 6vw;
    align-items: start;
  }
  .governance-figure {
    margin: 0;
  }
  .governance-figure button {
    position: relative;
    display: block;
    width: 100%;
    padding: 0;
    border: 1px solid var(--color-ink);
    background: white;
    cursor: zoom-in;
  }
  .governance-figure img {
    display: block;
    width: 100%;
    height: auto;
  }
  .governance-figure button span {
    display: block;
    padding: 12px;
    background: var(--color-surface);
    border-top: 1px solid var(--color-ink);
    color: var(--color-ink);
    font: 12px var(--font-mono);
    text-align: right;
  }
  .governance-figure figcaption {
    margin-top: 12px;
    font: 12px/1.5 var(--font-mono);
    color: var(--color-muted);
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  .missing {
    padding: 24px;
    border: 1px solid var(--color-muted);
  }

  @media (max-width: 900px) {
    .inventory-layout {
      grid-template-columns: 1fr;
      gap: 35px;
    }
    .inventory-example {
      grid-template-columns: 1fr 1fr;
    }
    .entity-actions {
      grid-column: 1 / -1;
    }
    .entity-actions ul {
      columns: 2;
      column-gap: 35px;
    }
    .entity-actions li {
      break-inside: avoid;
    }
    .governance-layout {
      grid-template-columns: 1fr;
      gap: 35px;
    }
    .governance-figure {
      max-width: 700px;
    }
    .research-layout {
      gap: 5vw;
    }
  }
  @include breakpoint(phone) {
    .account {
      padding-top: 65px;
    }
    .identity {
      margin-inline: 5vw;
    }
    .logo-comparison {
      min-height: 490px;
    }
    .logo-pair svg {
      height: 60px;
    }
    .logo-pair .original-mark {
      left: 0;
      width: 55%;
    }
    .logo-pair:nth-of-type(1) .original-mark {
      top: 0;
      width: 42%;
    }
    .logo-pair:nth-of-type(2) .original-mark {
      top: 70px;
      left: 10%;
    }
    .logo-pair:nth-of-type(3) .original-mark {
      top: 145px;
      left: 0;
      width: 58%;
    }
    .logo-pair .revised-mark {
      left: 32%;
      width: 68%;
    }
    .logo-pair:nth-of-type(1) .revised-mark {
      top: 260px;
    }
    .logo-pair:nth-of-type(2) .revised-mark {
      top: 330px;
    }
    .logo-pair:nth-of-type(3) .revised-mark {
      top: 400px;
    }
    .direction {
      left: 68%;
      top: 155px;
      font-size: 70px;
      transform: rotate(90deg);
    }
    .reading-links {
      margin-inline: 5vw;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 22px 12px;
      font-size: 12px;
    }
    .chapter {
      padding: 55px 5vw;
    }
    .chapter-heading h2 {
      font-size: clamp(58px, 15vw, 90px);
    }
    .research-layout {
      grid-template-columns: 1fr;
      gap: 35px;
    }
    .research-evidence {
      position: static;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 18px;
      align-items: center;
    }
    .research-evidence > img {
      max-height: 250px;
    }
    .research-counts {
      margin: 0;
      gap: 12px;
    }
    .research-counts dt {
      font-size: 10px;
    }
    .research-counts dd {
      font-size: 44px;
    }
    .pattern-levels {
      grid-template-columns: 1fr;
      gap: 28px;
    }
    .inventory-example {
      grid-template-columns: 1fr;
      gap: 20px;
    }
    .entity-actions ul {
      columns: auto;
    }
    .entity {
      padding: 20px 12px;
    }
    .entity h3 {
      font-size: 20px;
    }
    .entity-actions h3 {
      font-size: 20px;
    }
    .entity-actions ul {
      font-size: 15px;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .research-evidence {
      position: static;
    }
  }
</style>
