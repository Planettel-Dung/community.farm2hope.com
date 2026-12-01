import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Farm2HopeHomepage } from "@/components/homepage/farm2hope-homepage";

const homepageContent = `
  <figure class="wp-block-image"><img src="/hero.jpg" alt="Garden"/></figure>
  <h1 class="wp-block-heading">Growing together</h1>
  <p class="wp-block-paragraph">Healthy homes and communities.</p>
  <h2 class="wp-block-heading">Farm2Hope Events</h2>
  <figure class="wp-block-image"><img src="/event.jpg" alt="Event"/></figure>
  <h2 class="wp-block-heading">Farm2Hope Eden Team</h2>
  <h3 class="wp-block-heading">A. Volunteers</h3>
  <p class="wp-block-paragraph">Join the garden.</p>
  <figure class="wp-block-image"><img src="/qr.jpg" alt="Registration QR code"/></figure>
  <h3 class="wp-block-heading">B. Subscription Membership</h3>
  <figure class="wp-block-image"><img src="/planter.jpg" alt="Planter"/></figure>
  <p class="wp-block-paragraph">Planter details.</p>
  <ul><li>Membership details.</li></ul>
  <div class="wp-block-buttons is-layout-flex wp-block-buttons-is-layout-flex"><div class="wp-block-button"><a class="wp-block-button__link wp-element-button" href="https://farm2hope.com/gardening">Subscribe Now</a></div></div>
  <hr class="wp-block-separator has-alpha-channel-opacity"/>
  <p class="wp-block-paragraph">Join the Bokashi group.</p>
  <div class="wp-block-buttons is-layout-flex wp-block-buttons-is-layout-flex"><div class="wp-block-button"><a class="wp-block-button__link wp-element-button" href="https://farm2hope.com/bokashi/">Read More</a></div></div>
  <figure class="wp-block-image"><img src="/tool-one.jpg" alt="Tool one"/></figure>
  <figure class="wp-block-image"><img src="/tool-two.jpg" alt="Tool two"/></figure>
  <h3 class="wp-block-heading">C. Premium Membership</h3>
  <ul><li>Premium products.</li></ul>
  <h2 class="wp-block-heading">Farm2Hope Vision &amp; Mission</h2>
  <h3 class="wp-block-heading">Our Vision</h3>
  <p class="wp-block-paragraph">Health, harmony and hope.</p>
  <h3 class="wp-block-heading">Our Mission</h3>
  <p class="wp-block-paragraph">What we do.</p>
  <figure class="wp-block-image"><img src="/mission.jpg" alt="Agritech"/></figure>
  <h3 class="wp-block-heading">Innovative Agritech Systems</h3>
`;

describe("Farm2Hope homepage layout", () => {
  it("groups WordPress blocks into the hero and themed content sections", () => {
    const markup = renderToStaticMarkup(
      <Farm2HopeHomepage content={homepageContent} />,
    );

    expect(markup).toContain('class="f2h-hero"');
    expect(markup).toContain('class="f2h-hero__tagline"');
    expect(markup).toContain('aria-label="Farm2Hope featured images"');
    expect(markup.match(/class="f2h-carousel__slide/g)).toHaveLength(5);
    expect(markup).toContain('aria-label="Next featured image"');
    expect(markup).toContain('class="f2h-section f2h-section--events"');
    expect(markup).toContain('class="f2h-section f2h-section--team"');
    expect(markup).toContain('class="f2h-subsection f2h-subsection--volunteers"');
    expect(markup).toContain('class="f2h-block f2h-block--paragraph f2h-block--index-0"');
    expect(markup).toContain('class="f2h-block f2h-block--image f2h-block--index-1"');
    expect(markup).toContain('class="f2h-subscription__tools"');
    expect(markup).toContain('class="f2h-subscription__planter"');
    expect(markup).toContain('class="f2h-subscription__bokashi"');
    expect(markup).toContain('class="f2h-subscription__divider"');
    expect(markup).toContain('href="https://farm2hope.com/gardening"');
    expect(markup).toContain(">Subscribe Now</a>");
    expect(markup).toContain('href="https://farm2hope.com/bokashi/"');
    expect(markup).toContain(">Read More</a>");
    expect(markup).toContain('src="/tool-one.jpg"');
    expect(markup).toContain('src="/tool-two.jpg"');
    expect(markup).toContain("Seaberry1.jpg");
    expect(markup).toContain("Seaberry4.jpg");
    expect(markup).toContain("100% Pure Seaberry Juice");
    expect(markup).toContain("Ginger-Seaberry");
    expect(markup).toContain("Apple-Seaberry");
    expect(markup).toContain("Blueberry-Seaberry");
    expect(markup).toContain("500ml $32");
    expect(markup).toContain("250ml $16");
    expect(markup).toContain("20% off of RRP $40");
    expect(markup).toContain("20% off of RRP $20");
    expect(markup).toContain('class="f2h-mission-grid"');
    expect(markup).toContain("Innovative Agritech Systems");
    expect(markup).toContain("Farm2Hope Vision &amp; Mission");
    expect(markup).toContain('class="f2h-mission-card"');
  });
});
