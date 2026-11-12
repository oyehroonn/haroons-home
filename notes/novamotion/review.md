# NovaMotion review — Haroon’s Home

Reviewed 36 records before implementation: 8 navigation designs, 8 footers, 8 complete build prompts, 6 motion prompts and 6 UI animations. Desktop/mobile screenshots were inspected for all 16 site references. All 14 available full prompts were read, and each of the 12 motion clips was sampled at eight points across its duration. Mirrored markup and available inline styles were inspected for the site references; selected sources were examined in more detail.

**Evidence limits:** five build-prompt images are explicitly missing-preview SVGs, so their visual conclusions are marked prompt-only. The other 31 references have real previews. Some linked stylesheets returned HTTP 403, listed below; they were not guessed or represented as reviewed. Animation records provide previews/descriptions, not source code.

## Selected direction

![Six-reference shortlist](shortlist.jpg)

Craft: responsive glass navigation. 3D Jack: type scale and weight contrast. Sam Hills + Jarcos: a gradient-backed, oversized personal footer. Process Rail + Elastic Divider: small, purposeful motion. Original implementation uses React, CSS and SVG with the existing blue/mint tokens; no library media is hotlinked or shipped, and no new runtime dependency was added.

## 1. Haley Park navigation

Record: `navbar-collection:haley-park` · [Source](https://motionsites.waleeds.world/__sites/mirrored/navbar/haley-park--5b34f3d26e/capture/www.haleypark.design/index.html)

Symmetrical, thin outlined capsule and delicate serif type. Mobile retains the centered identity with fewer links. Inline styled-component structure confirms a compact header; a separate motion chunk is referenced.

**Decision:** Keep the restrained boundary; reject ornamental serif styling and small desktop links for this site.

## 2. Elian Kent navigation

Record: `navbar-collection:elian-kent` · [Source](https://motionsites.waleeds.world/__sites/mirrored/navbar/elian-kent--c6c50a9926/capture/eliankent.framer.website/index.html)

Strong horizontal grid, oversized grotesk identity, repeated hover letters and alternate Framer mobile nav variants. The mobile preview prioritizes a large vertical list.

**Decision:** Use readable mobile navigation; avoid letter duplication, the red palette and full-screen visual takeover.

## 3. Jordan Gilroy navigation

Record: `navbar-collection:jordan-gilroy` · [Source](https://motionsites.waleeds.world/__sites/mirrored/navbar/jordan-gilroy--4d4758543c/capture/www.jordangilroy.com/index.html)

Corner navigation uses tiny numbered labels while the mobile menu becomes a spacious full-page list. Markup includes duplicate labels for rollovers; source references GSAP/Flip/ScrollTrigger.

**Decision:** Number section headings; do not add another motion runtime or make navigation occupy the whole screen.

## 4. Cyd Stumpel navigation

Record: `navbar-collection:cyd-stumpel` · [Source](https://motionsites.waleeds.world/__sites/mirrored/navbar/cyd-stumpel--06080e748f/capture/cydstumpel.nl/index.html)

A playful full-screen arrangement combines navigation, imagery, social links and weather/time tiles. Mobile reflows the tiles vertically. Markup separates top nav and footer menu.

**Decision:** The playfulness fits the existing toys, but more interactive tiles would compete with them. Keep a simpler header.

## 5. Linear navigation

Record: `navbar-collection:linear` · [Source](https://motionsites.waleeds.world/__sites/mirrored/navbar/linear--c2efa10616/capture/linear.app/index.html)

Dark glass dropdown groups features in a left column and contextual media on the right; mobile turns the choices into two readable columns. Source header separates product, resources and account actions.

**Decision:** Use quiet active-state contrast and clear grouping; no mega menu is needed for four portfolio destinations.

## 6. Craft navigation

Record: `navbar-collection:craft` · [Source](https://motionsites.waleeds.world/__sites/mirrored/navbar/craft--9c3364b375/capture/www.craft.do/index.html)

A floating glass panel above an airy blue scene. Mobile expands below the same brand row with rounded groups. Markup specifies a fixed glass header, 52px inner row, desktop-only nav and explicit top offsets.

**Decision:** Selected: a single glass shell, compact desktop links, and an expanding mobile panel. Adapt contrast to both existing themes.

## 7. Framer navigation

Record: `navbar-collection:framer` · [Source](https://motionsites.waleeds.world/__sites/mirrored/navbar/framer--5888c26f84/capture/www.framer.com/index.html)

Minimal dark header with compact dropdown rows and separate account CTA. Mobile exposes larger section groups. Inline CSS uses modest blur, thin white borders and restrained shadows.

**Decision:** Useful contrast and spacing references; avoid copied product/account information and a dense menu.

## 8. Ayush Wanjari navigation

Record: `navbar-collection:ayush-wanjari` · [Source](https://motionsites.waleeds.world/__sites/mirrored/navbar/ayush-wanjari--817817b63f/capture/www.ayushwanjari.com/index.html)

Persistent sidebar organizes the portfolio while a compact floating mobile menu preserves access. Preview uses light blue selected rows and lime mobile background; mirrored Framer header differs from the captured preview.

**Decision:** Use the selected-link state only. A sidebar would consume space needed by the badge and immersive scenes.

## 9. Shelby Kay footer

Record: `footer-design:shelby-kay` · [Source](https://motionsites.waleeds.world/__sites/mirrored/footer/shelby-kay--eba34bba5b/capture/shelbykay.dev/index.html)

Oversized email is split into a graphic composition; mobile rearranges the words to fit. Muted sage background, cream lettering, tiny edge metadata. Mirrored page lacks a semantic footer and depends on external styles.

**Decision:** Useful emphasis on contact, but keep the actual email address intact and readable.

## 10. Sam Hills footer

Record: `footer-design:sam-hills` · [Source](https://motionsites.waleeds.world/__sites/mirrored/footer/sam-hills--4c82c2391b/capture/samhills.site/index.html)

Warm gradient light sits behind a giant translucent URL with a concise upper CTA. Mobile stacks the description and button. Source shows separate orb/glass layers; inline motion uses character flicker with an observer.

**Decision:** Selected: layered light and a big identity at the bottom. Translate to blue/mint; use a calm once-only reveal instead of flickering letters.

## 11. Haley Park footer

Record: `footer-design:haley-park` · [Source](https://motionsites.waleeds.world/__sites/mirrored/footer/haley-park--5b34f3d26e/capture/www.haleypark.design/index.html)

Arched invitation, organized social columns and a handwritten sign-off. Mobile keeps two columns and moves attribution below. Styled components separate social and signature rows.

**Decision:** Keep the personal tone; omit curved type and the long list of platforms.

## 12. Jarcos footer

Record: `footer-design:jarcos` · [Source](https://motionsites.waleeds.world/__sites/mirrored/footer/jarcos--9018dfb465/capture/jarcos.work/index.html)

Sparse contact links sit above an oversized name, with generous negative space. Mobile removes the giant desktop mark and prioritizes links. Source renders the identity as an SVG and includes spring-based Framer animation.

**Decision:** Selected: confident scale and breathing room. Use real responsive text rather than an imported logo asset.

## 13. Vinay footer

Record: `footer-design:vinay----product-designer` · [Source](https://motionsites.waleeds.world/__sites/mirrored/footer/vinay-product-designer--c80ef4d2dd/capture/vinay.design/index.html)

Blue earth background, call-to-action, oversized letter tiles and local-time metadata. Mobile puts the letter tiles above the links. The source has three responsive footer variants.

**Decision:** Borrow location/time as a personal detail; omit extra imagery, repeated variants and decorative letter boxes.

## 14. StudioKay footer

Record: `footer-design:studiokay` · [Source](https://motionsites.waleeds.world/__sites/mirrored/footer/studiokay--ccae480cb9/capture/www.studiokay.com.au/index.html)

Flat orange surface with thin dividers, right-aligned wordmark and two practical contact columns. Mobile stacks the content in a deliberate order. Source references Lenis, but linked reset CSS is unavailable.

**Decision:** Use clear link groups and dividers, while retaining the original palette and native scrolling.

## 15. Good Fella footer

Record: `footer-design:good-fella` · [Source](https://motionsites.waleeds.world/__sites/mirrored/footer/good-fella--11dbf93aa1/capture/good-fella.com/index.html)

Dark directory and newsletter above a particle figure and large low-contrast wordmark. Mobile becomes a long single-column directory. The mirrored source is application markup; its linked stylesheet is unavailable.

**Decision:** Do not add subscriptions or another particle effect. The site already has its fly and portrait dots.

## 16. Name is Daniel footer

Record: `footer-design:name-is-daniel` · [Source](https://motionsites.waleeds.world/__sites/mirrored/footer/name-is-daniel--fd025379ee/capture/www.nameisdaniel.com/index.html)

An understated quote followed by a grid of personal signatures; mobile wraps to fewer columns. Semantic footer markup has a thin top border and minimal styling.

**Decision:** Keep a warm sign-off, but no fabricated endorsements or signatures.

## 17. Taskly full prompt

Record: `taskly-hero` · [Source](https://motionsites.waleeds.world/prompts/taskly-hero.md)

Complete prompt specifies a 1600px hero, Fustat/Inter typography, blue glow and translucent 50px-blur navbar. Hero object is a filtered video, not a full page preview. The supplied image is a placeholder SVG.

**Decision:** Prompt-only assessment: glass treatment fits; keep the existing badge, fonts and genuine statistics.

## 18. Vize full prompt

Record: `vize-footer` · [Source](https://motionsites.waleeds.world/prompts/vize-footer.md)

Complete React/CSS/SVG specification: nested rounded panels, a directory and huge glass-filtered type. The supplied image is a placeholder SVG; no actual preview is available.

**Decision:** Prompt-only assessment: use hierarchy and layered surfaces, avoid heavy SVG shadow/filter stacks and invented company links.

## 19. Portfolio Cosmic full prompt

Record: `portfolio-cosmic-hero` · [Source](https://motionsites.waleeds.world/prompts/portfolio-cosmic-hero.md)

Full page specification covers black surfaces, serif/sans pair, blue gradient rings, a loader, HLS hero, rotating roles, parallax gallery and large footer. Supplied image is a placeholder; video points to a background asset.

**Decision:** Prompt-only assessment: blue accents fit, but forced dark mode, extra loaders and scroll pinning would conflict with the existing experience.

## 20. Max Reed full prompt

Record: `max-reed-portfolio` · [Source](https://motionsites.waleeds.world/prompts/max-reed-portfolio.md)

Preview and full CSS define an asymmetric three-column grid with clear labels, background videos and restrained liquid-glass edges. Mobile collapses to one column. Opposed marquee rows and noise overlays add motion.

**Decision:** Borrow disciplined type sizes and inset highlights. Avoid replacing the personal interactions with generic bento cards or imported claims.

## 21. 3D Jack full prompt

Record: `3d-jack-portfolio-hero` · [Source](https://motionsites.waleeds.world/prompts/3d-jack-portfolio-hero.md)

Preview uses huge silver-blue display text behind a 3D character. Full prompt includes fluid clamp sizing, negative tracking, masked text, magnetic hover, staged entrances and sticky project cards.

**Decision:** Selected: stronger weight contrast, fluid headings and a blue gradient accent. Preserve the actual badge and original biographical copy; omit oversized repeated project panels.

## 22. FAQ CTA full prompt

Record: `faq-cta` · [Source](https://motionsites.waleeds.world/prompts/faq-cta.md)

Preview pairs a gradient CTA with a quiet accordion. Full CSS animates five radial gradients through registered properties, with reduced-motion support; links and newsletter occupy a separate footer.

**Decision:** Keep blue/mint gradients localized to the hero and footer. No unrelated FAQ or newsletter, and no perpetual background animation.

## 23. Glow Features full prompt

Record: `glow-features` · [Source](https://motionsites.waleeds.world/prompts/glow-features.md)

Complete CSS uses blurred glow layers behind 8px gradient borders, with 0.1s staggered card entrances. Supplied image is a placeholder SVG.

**Decision:** Prompt-only assessment: subtle local halos can add depth, but bright pink/orange glows and thick borders change the theme.

## 24. AI Designer Portfolio full prompt

Record: `vortex-studio-hero` · [Source](https://motionsites.waleeds.world/prompts/vortex-studio-hero.md)

Full page prompt specifies a narrow editorial column, serif accent, staggered observer reveals, marquees, pricing, testimonials and a bottom floating CTA. Supplied image is a placeholder SVG.

**Decision:** Prompt-only assessment: retain coherent hierarchy and native observer reveals; omit commercial copy, pricing, testimonials and borrowed fonts.

## 25. Landing page 3D scroll motion

Record: `prompt-motion:twoclipping-d89be5` · [Source](https://motionsites.waleeds.world/prompts/prompt-motion-twoclipping-d89be5.md)

14.5s clip sampled across eight positions: a continuous shallow camera glide passes raised cards, rises overhead, then lands on a title card. Full prompt explains depth, soft focus and speed integration.

**Decision:** Keep the sense of layered depth in the badge panel. Do not turn the reading experience into a camera fly-through.

## 26. Orange dot motion system

Record: `prompt-motion:ultimaxbt-bbebf5` · [Source](https://motionsites.waleeds.world/prompts/prompt-motion-ultimaxbt-bbebf5.md)

15.1s clip sampled through toggle, typography, spring graph, shape and halftone states. Full prompt ties movement to a single element and uses closed-form springs.

**Decision:** Adopt consistent easing and user-driven responses; keep our blue accent and avoid unrelated showreel scenes.

## 27. Easing and morphing showreel

Record: `prompt-motion:roundtablespace-d3a1be` · [Source](https://motionsites.waleeds.world/prompts/prompt-motion-roundtablespace-d3a1be.md)

15.1s clip sampled through typography, easing comparison, orbiting dots, waves and a closing title. Its provided prompt is brief and contains no implementation details.

**Decision:** Use deliberate easing; reject high-intensity transitions and palette switching. No source-code claims are made for this reference.

## 28. Developer portfolio site showreel

Record: `prompt-motion:wani-shola-16ca7a` · [Source](https://motionsites.waleeds.world/prompts/prompt-motion-wani-shola-16ca7a.md)

102.1s clip sampled across the full duration: portfolio name, browser frames, work details, chat and metrics. Prompt requires real facts, existing fonts and breathing room.

**Decision:** Preserve the existing biographical content and work evidence. Do not invent testimonials or substitute a marketing reel for the website.

## 29. Blue editorial motion showreel

Record: `prompt-motion:fionntobin-97b7af` · [Source](https://motionsites.waleeds.world/prompts/prompt-motion-fionntobin-97b7af.md)

15.1s sampled clip uses an off-white/blue grid, large type, chart lines, small running figure, isometric tiles and a typographic ending. The provided prompt is only a broad creative direction.

**Decision:** Blue and precise grid rhythm fit. Keep transitions secondary to content and do not reuse its branding.

## 30. Morphing UI states loop

Record: `prompt-motion:demonugc-4c5753` · [Source](https://motionsites.waleeds.world/prompts/prompt-motion-demonugc-4c5753.md)

14s clip sampled through button, loader, player, slider, tab, chart and command palette. Full prompt maintains a single morphing container, short content swaps and small spring overshoot.

**Decision:** Use a consistent header shell and short menu transition. Do not introduce fake controls or autoplay state changes.

## 31. Text Reveal animation

Record: `annnimate:text-reveal` · [Source](https://annnimate.com/animations/text-reveal)

3.8s clip and complete description show headline/body words entering with scroll. It is an animation reference with no source prompt or code included.

**Decision:** Use readable once-only text/section entrances with reduced-motion bypass. Avoid hiding paragraph words until the reader scrolls.

## 32. Elastic Divider animation

Record: `annnimate:elastic-divider` · [Source](https://annnimate.com/animations/elastic-divider)

6.2s clip sampled through pointer approach, line deformation and settling. Description explicitly says the line reacts only to the cursor and stays still at rest.

**Decision:** Selected: original SVG implementation at the footer, with damped settling, no continuous animation loop, and reduced-motion bypass.

## 33. Dual Scramble animation

Record: `annnimate:dual-scramble` · [Source](https://annnimate.com/animations/dual-scramble)

9.5s clip shows stable layout with text briefly scrambling through an accent color. Description calls out preserved screen-reader text and hover/scroll triggers.

**Decision:** Reject for primary labels: the existing fly already edits text, and additional scrambling would make navigation harder to scan.

## 34. Process Rail animation

Record: `annnimate:process-rail` · [Source](https://annnimate.com/animations/process-rail)

7.4s clip sampled across a bead moving along steps, labels becoming active and images entering. Full description ties progress directly to scrolling.

**Decision:** Selected: a thin reading-progress edge on the header and active section links, without extra process cards.

## 35. Rotating Words animation

Record: `annnimate:rotating-words` · [Source](https://annnimate.com/animations/rotating-words)

10.7s clip shows a vertical wheel with one clear central word and faded neighbors. Description allows scroll or autoplay with a final resting state.

**Decision:** Reject for the bio and navigation: all key information should stay visible and stable.

## 36. Feature Dialog animation

Record: `annnimate:feature-dialog` · [Source](https://annnimate.com/animations/feature-dialog)

4.5s clip moves a compact tile into a tall dialog with dimmed background and a rising gradient. Description explicitly covers focus, Escape and backdrop dismissal.

**Decision:** Borrow dismissal/focus discipline for the mobile menu. Do not introduce a new modal for content that already has a home.

## Unavailable or incomplete reference material

These exact image URLs returned HTTP 200 with `image/svg+xml`, but the content is a missing-preview title card, not a design screenshot:

- https://motionsites.waleeds.world/assets/missing-previews/taskly-hero.svg
- https://motionsites.waleeds.world/assets/missing-previews/vize-footer.svg
- https://motionsites.waleeds.world/assets/missing-previews/portfolio-cosmic-hero.svg
- https://motionsites.waleeds.world/assets/missing-previews/glow-features.svg
- https://motionsites.waleeds.world/assets/missing-previews/vortex-studio-hero.svg

These linked stylesheet URLs returned HTTP 403. Available inline styles/markup and the gallery screenshots were still reviewed; the inaccessible styles were not used:

- https://motionsites.waleeds.world/__sites/mirrored/navbar/haley-park--5b34f3d26e/capture/haleypark.design/_next/static/css/795e1c6d8bcd7cbf.css — HTTP 403
- https://motionsites.waleeds.world/__sites/mirrored/navbar/cyd-stumpel--06080e748f/capture/cydstumpel.nl/wp-content/themes/portfolio-2026/assets/view-transitions.css%3Fv=4952.css — HTTP 403
- https://motionsites.waleeds.world/__sites/mirrored/navbar/linear--c2efa10616/capture/static.linear.app/web/_next/static/css/Tpxbzi3N.css — HTTP 403
- https://motionsites.waleeds.world/_next/static/css/fc527f1ace0218c3.css — HTTP 403
- https://motionsites.waleeds.world/__sites/mirrored/footer/shelby-kay--eba34bba5b/capture/shelbykay.dev/_app/immutable/assets/0.Bh5CxWzA.css — HTTP 403
- https://motionsites.waleeds.world/__sites/mirrored/footer/sam-hills--4c82c2391b/capture/samhills.site/css/starter-a5566b-e1ef1c3ca4-7414280945ada.webflow.shared.f52a66b86.css — HTTP 403
- https://motionsites.waleeds.world/__sites/mirrored/footer/haley-park--5b34f3d26e/capture/haleypark.design/_next/static/css/795e1c6d8bcd7cbf.css — HTTP 403
- https://motionsites.waleeds.world/__sites/mirrored/footer/studiokay--ccae480cb9/capture/www.studiokay.com.au/reset.css — HTTP 403
- https://motionsites.waleeds.world/__sites/mirrored/footer/good-fella--11dbf93aa1/capture/good-fella.com/_next/static/chunks/029fd115a1e4d30d.css%3Fdpl=dpl_CLKU6yjGpm9UiwPu7dXej7jxRY8G.css — HTTP 403
- https://motionsites.waleeds.world/_next/static/immutable/chunks/2h_u3a9axb2xx.css — HTTP 403
