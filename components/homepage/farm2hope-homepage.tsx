import type { ReactNode } from "react";
import { Farm2HopeHero } from "@/components/homepage/farm2hope-hero";
import Image from "next/image";

const premiumProducts = [
  {
    image: "Seaberry1.jpg",
    name: "100% Pure Seaberry Juice",
    sizeAndPrice: "500ml $32",
    discount: "20% off of RRP $40",
  },
  {
    image: "Seaberry2.jpg",
    name: "Ginger-Seaberry",
    sizeAndPrice: "250ml $16",
    discount: "20% off of RRP $20",
  },
  {
    image: "Seaberry3.jpg",
    name: "Apple-Seaberry",
    sizeAndPrice: "250ml $16",
    discount: "20% off of RRP $20",
  },
  {
    image: "Seaberry4.jpg",
    name: "Blueberry-Seaberry",
    sizeAndPrice: "250ml $16",
    discount: "20% off of RRP $20",
  },
];

type ContentBlock =
  | { type: "heading"; level: number; html: string; text: string }
  | { type: "image"; html: string }
  | { type: "paragraph"; html: string }
  | { type: "list"; html: string }
  | { type: "button" | "separator"; html: string }
  | { type: "other"; html: string };

type HeadingBlock = Extract<ContentBlock, { type: "heading" }>;

const blockPattern =
  /<!--\s*wp:buttons\b[\s\S]*?<!--\s*\/wp:buttons\s*-->|<div\b(?=[^>]*class=["'][^"']*\bwp-block-buttons\b)[^>]*>[\s\S]*?<\/div>\s*<\/div>|<!--\s*wp:separator\b[\s\S]*?<!--\s*\/wp:separator\s*-->|<(figure|h[1-6]|p|ul|ol|blockquote|table)\b[^>]*>[\s\S]*?<\/\1\s*>|<hr\b[^>]*\/?>/gi;

function stripTags(value: string) {
  return value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function parseBlocks(content: string): ContentBlock[] {
  const blocks: ContentBlock[] = [];
  let lastIndex = 0;

  for (const match of content.matchAll(blockPattern)) {
    const html = match[0];
    const matchIndex = match.index ?? 0;
    const precedingMarkup = content.slice(lastIndex, matchIndex);

    if (precedingMarkup.trim()) {
      blocks.push({ type: "other", html: precedingMarkup });
    }

    if (
      /^<!--\s*wp:buttons\b/i.test(html) ||
      /^<div\b(?=[^>]*class=["'][^"']*\bwp-block-buttons\b)/i.test(html)
    ) {
      blocks.push({ type: "button", html });
      lastIndex = matchIndex + html.length;
      continue;
    }

    if (/^<!--\s*wp:separator\b/i.test(html)) {
      blocks.push({ type: "separator", html });
      lastIndex = matchIndex + html.length;
      continue;
    }

    const tag = /^<([\w-]+)/.exec(html)?.[1]?.toLowerCase();

    if (!tag) {
      lastIndex = matchIndex + html.length;
      continue;
    }

    if (/^h[1-6]$/.test(tag)) {
      blocks.push({
        type: "heading",
        level: Number(tag[1]),
        html,
        text: stripTags(html),
      });
    } else if (tag === "figure") {
      blocks.push({ type: "image", html });
    } else if (tag === "p") {
      blocks.push({ type: "paragraph", html });
    } else if (tag === "ul" || tag === "ol") {
      blocks.push({ type: "list", html });
    } else if (tag === "hr") {
      blocks.push({ type: "separator", html });
    } else {
      blocks.push({ type: "other", html });
    }

    lastIndex = matchIndex + html.length;
  }

  const trailingMarkup = content.slice(lastIndex);
  if (trailingMarkup.trim()) {
    blocks.push({ type: "other", html: trailingMarkup });
  }

  return blocks;
}

function renderHtml(
  html: string,
  className: string,
  key?: string,
): ReactNode {
  return <div className={className} dangerouslySetInnerHTML={{ __html: html }} key={key} />;
}

function blockClassName(block: ContentBlock, index: number) {
  return `f2h-block f2h-block--${block.type} f2h-block--index-${index}`;
}

function splitAtHeading(blocks: ContentBlock[], level: number) {
  const sections: { heading: HeadingBlock; blocks: ContentBlock[] }[] = [];
  let current: { heading: HeadingBlock; blocks: ContentBlock[] } | undefined;

  for (const block of blocks) {
    if (block.type === "heading" && block.level === level) {
      current = { heading: block, blocks: [] };
      sections.push(current);
    } else if (current) {
      current.blocks.push(block);
    }
  }

  return sections;
}

function sectionClassName(title: string) {
  const normalized = title.toLowerCase();
  if (normalized.includes("events")) return "f2h-section--events";
  if (normalized.includes("eden team")) return "f2h-section--team";
  if (normalized.includes("products")) return "f2h-section--products";
  if (normalized.includes("vision")) return "f2h-section--vision";
  return "f2h-section--default";
}

function subsectionClassName(title: string) {
  const normalized = title.toLowerCase();
  if (normalized.includes("volunteer")) return "f2h-subsection--volunteers";
  if (normalized.includes("subscription")) return "f2h-subsection--subscription";
  if (normalized.includes("premium")) return "f2h-subsection--premium";
  if (normalized.includes("sponsor")) return "f2h-subsection--sponsor";
  if (normalized.includes("mission")) return "f2h-subsection--mission";
  if (normalized.includes("vision")) return "f2h-subsection--vision";
  return "f2h-subsection--default";
}

function renderMission(blocks: ContentBlock[]) {
  const missionHeading = blocks.find(
    (block): block is HeadingBlock =>
      block.type === "heading" &&
      block.level === 3 &&
      block.text.toLowerCase().includes("mission"),
  );
  const visionHeading = blocks.find(
    (block): block is HeadingBlock =>
      block.type === "heading" &&
      block.level === 3 &&
      block.text.toLowerCase().includes("vision"),
  );
  const missionIndex = missionHeading ? blocks.indexOf(missionHeading) : -1;
  const visionIndex = visionHeading ? blocks.indexOf(visionHeading) : -1;
  const visionBlocks =
    visionIndex >= 0
      ? blocks.slice(visionIndex + 1, missionIndex > visionIndex ? missionIndex : undefined)
      : [];
  const missionBlocks = missionIndex >= 0 ? blocks.slice(missionIndex + 1) : [];
  const missionIntro: ContentBlock[] = [];
  const cards: { image: ContentBlock; heading: HeadingBlock }[] = [];

  for (let index = 0; index < missionBlocks.length; index += 1) {
    const block = missionBlocks[index];
    const nextBlock = missionBlocks[index + 1];

    if (
      block.type === "image" &&
      nextBlock?.type === "heading" &&
      nextBlock.level === 3
    ) {
      cards.push({ image: block, heading: nextBlock });
      index += 1;
    } else {
      missionIntro.push(block);
    }
  }

  return (
    <div className="f2h-vision-content">
      {visionHeading && (
        <section className="f2h-subsection f2h-subsection--vision">
          {renderHtml(visionHeading.html, "f2h-subsection__heading")}
          <div className="f2h-subsection__content">
            {visionBlocks.map((block, index) =>
              renderHtml(block.html, blockClassName(block, index)),
            )}
          </div>
        </section>
      )}
      {missionHeading && (
        <section className="f2h-subsection f2h-subsection--mission">
          {renderHtml(missionHeading.html, "f2h-subsection__heading")}
          {missionIntro.length > 0 && (
            <div className="f2h-subsection__content">
              {missionIntro.map((block, index) =>
                renderHtml(block.html, blockClassName(block, index)),
              )}
            </div>
          )}
          {cards.length > 0 && (
            <div className="f2h-mission-grid">
              {cards.map(({ image, heading }, index) => (
                <article className="f2h-mission-card" key={`${heading.text}-${index}`}>
                  {renderHtml(image.html, "f2h-mission-card__image")}
                  {renderHtml(heading.html, "f2h-mission-card__title")}
                </article>
              ))}
            </div>
          )}
        </section>
      )}
      {visionIndex < 0 && missionIndex < 0 &&
        blocks.map((block, index) =>
          renderHtml(block.html, blockClassName(block, index)),
        )}
    </div>
  );
}

function renderSubscription(
  blocks: ContentBlock[],
  detailsStart: number,
  firstActionIndex: number,
  dividerIndex: number,
  secondActionIndex: number,
  toolsStart: number,
) {
  const planterBlocks = blocks.slice(0, detailsStart);
  const membershipDetails = blocks.slice(detailsStart, firstActionIndex);
  const bokashiBlocks = blocks
    .slice(dividerIndex + 1, toolsStart)
    .filter((_, index) => dividerIndex + index + 1 !== secondActionIndex);
  const tools = blocks.slice(toolsStart);

  return (
    <>
      <div className="f2h-subscription__planter">
        {planterBlocks.map((block, index) =>
          renderHtml(block.html, blockClassName(block, index), `planter-${index}`),
        )}
      </div>
      <div className="f2h-subscription__details">
        {membershipDetails.map((block, index) =>
          renderHtml(
            block.html,
            blockClassName(block, detailsStart + index),
            `membership-detail-${index}`,
          ),
        )}
        {renderHtml(
          blocks[firstActionIndex].html,
          "f2h-subscription__action",
          "membership-action",
        )}
      </div>
      {renderHtml(
        blocks[dividerIndex].html,
        "f2h-subscription__divider",
        "subscription-divider",
      )}
      <div className="f2h-subscription__bokashi">
        <div className="f2h-subscription__bokashi-copy">
          {bokashiBlocks.map((block, index) =>
            renderHtml(
              block.html,
              blockClassName(block, detailsStart + index + 1),
              `bokashi-copy-${index}`,
            ),
          )}
          {renderHtml(
            blocks[secondActionIndex].html,
            "f2h-subscription__action",
            "bokashi-action",
          )}
        </div>
        <div className="f2h-subscription__tools">
          {tools.map((block, index) =>
            renderHtml(
              block.html,
              blockClassName(block, toolsStart + index),
              `bokashi-tool-${index}`,
            ),
          )}
        </div>
      </div>
    </>
  );
}

function renderTeam(blocks: ContentBlock[]) {
  const subsections = splitAtHeading(blocks, 3);

  return (
    <div className="f2h-team-grid">
      {subsections.map(({ heading, blocks: subsectionBlocks }, index) => {
        const isSubscription = subsectionClassName(heading.text) === "f2h-subsection--subscription";
        const isPremium = subsectionClassName(heading.text) === "f2h-subsection--premium";
        const toolsStart =
          isSubscription &&
          subsectionBlocks.length >= 2 &&
          subsectionBlocks.slice(-2).every((block) => block.type === "image")
            ? subsectionBlocks.length - 2
            : -1;
        const detailsStart = isSubscription
          ? subsectionBlocks.findIndex((block) => block.type === "list")
          : -1;
        const actionIndexes = isSubscription
          ? subsectionBlocks.flatMap((block, blockIndex) =>
              block.type === "button" ? [blockIndex] : [],
            )
          : [];
        const dividerIndex = isSubscription
          ? subsectionBlocks.findIndex((block) => block.type === "separator")
          : -1;
        const hasSubscriptionLayout =
          isSubscription &&
          detailsStart >= 0 &&
          actionIndexes.length >= 2 &&
          dividerIndex >= 0 &&
          toolsStart >= 0;

        return (
          <section
            className={`f2h-subsection ${subsectionClassName(heading.text)}`}
            key={`${heading.text}-${index}`}
          >
            {renderHtml(heading.html, "f2h-subsection__heading")}
            <div className="f2h-subsection__content">
              {hasSubscriptionLayout
                ? renderSubscription(
                    subsectionBlocks,
                    detailsStart,
                    actionIndexes[0],
                    dividerIndex,
                    actionIndexes[1],
                    toolsStart,
                  )
                : subsectionBlocks.map((block, blockIndex) => {
                if (blockIndex === detailsStart) {
                  return (
                    <div className="f2h-subscription__details" key="subscription-details">
                      {subsectionBlocks
                        .slice(
                          detailsStart,
                          toolsStart >= 0 ? toolsStart : undefined,
                        )
                        .map((detail, detailIndex) =>
                          renderHtml(
                            detail.html,
                            blockClassName(detail, detailsStart + detailIndex),
                            `subscription-detail-${detailIndex}`,
                          ),
                        )}
                    </div>
                  );
                }

                if (
                  detailsStart >= 0 &&
                  blockIndex > detailsStart &&
                  (toolsStart < 0 || blockIndex < toolsStart)
                ) {
                  return null;
                }

                if (blockIndex === toolsStart) {
                  return (
                    <div className="f2h-subscription__tools" key="subscription-tools">
                      {subsectionBlocks.slice(toolsStart).map((tool, toolIndex) =>
                        renderHtml(
                          tool.html,
                          blockClassName(tool, toolsStart + toolIndex),
                          `subscription-tool-${toolIndex}`,
                        ),
                      )}
                    </div>
                  );
                }

                if (toolsStart >= 0 && blockIndex > toolsStart) return null;

                return renderHtml(block.html, blockClassName(block, blockIndex));
              })}
              {isPremium && (
                <div className="f2h-premium-products">
                  {premiumProducts.map((product) => (
                    <article className="f2h-premium-product" key={product.image}>
                      <Image
                        src={`https://farm2hope.com/wp-content/uploads/2023/08/${product.image}`}
                        alt={product.name}
                        width={260}
                        height={195}
                        sizes="(min-width: 1280px) 260px, 0px"
                      />
                      <div className="f2h-premium-product__caption">
                        <h4>{product.name}</h4>
                        <p>{product.sizeAndPrice}</p>
                        <p>({product.discount})</p>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function renderSection(
  heading: HeadingBlock,
  blocks: ContentBlock[],
  index: number,
) {
  const className = sectionClassName(heading.text);

  return (
    <section className={`f2h-section ${className}`} key={`${heading.text}-${index}`}>
      <header className="f2h-section__header">
        {renderHtml(heading.html, "f2h-section__title")}
      </header>
      <div className="f2h-section__content">
        {className === "f2h-section--team" ? (
          renderTeam(blocks)
        ) : className === "f2h-section--vision" ? (
          renderMission(blocks)
        ) : (
          blocks.map((block, blockIndex) =>
            renderHtml(
              block.html,
              blockClassName(block, blockIndex),
            ),
          )
        )}
      </div>
    </section>
  );
}

export function Farm2HopeHomepage({ content }: { content: string }) {
  const blocks = parseBlocks(content);
  const firstSectionIndex = blocks.findIndex(
    (block) => block.type === "heading" && block.level === 2,
  );
  const heroBlocks = firstSectionIndex >= 0 ? blocks.slice(0, firstSectionIndex) : blocks;
  const sections = firstSectionIndex >= 0
    ? splitAtHeading(blocks.slice(firstSectionIndex), 2)
    : [];
  const heroHeading = heroBlocks.find(
    (block): block is HeadingBlock =>
      block.type === "heading" && block.level === 1,
  );

  return (
    <div className="f2h-home">
      {heroHeading && <Farm2HopeHero title={heroHeading.text} />}
      {sections.map(({ heading, blocks: sectionBlocks }, index) =>
        renderSection(heading, sectionBlocks, index),
      )}
    </div>
  );
}
