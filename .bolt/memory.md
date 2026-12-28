# Project memory

## Product intent & audience

- Pixel-faithful recreation of the Devas Unlimited homepage (crystal/wellness brand, devasunlimited.com) as a frontend-only web app.
- Ten sections: top info bar, nav with mega menu, hero carousel, Sacred Pairing Collection (offer banner + feature/bundle cards), Our Offerings (3 image cards), Why Devas Unlimited, testimonials slider, final CTA, footer with contacts/social, floating "Get Our App" button.
- Content lives in local JSON (`src/content/`) so a backend can be wired later without touching components.
- Audience: site visitors of a spiritual/wellness brand (crystals, retreats, self-discovery).

## Brand personality & voice

- Warm, serene, premium-spiritual tone; calm and inviting rather than salesy.
- Brand palette: maroon `#9C1A33`, green `#187248`, gold `#F7C246`.
- Typography: Poppins (sans) + Cormorant Garamond (serif display).

## Visual design & UX direction

- Match reference screenshots exactly: gradients, rounded corners, shadows, button styles, spacing.
- Maroon info strip at top; frosted-glass cards on the green "Why Devas" band; dark green overlay on scenic photo for final CTA; round logo badge in CTA.
- Interactions: Framer Motion scroll-fade-ins, hover "Discover" reveals on offering cards, animated hero text, smooth scrolling between sections.
- Sliders via Swiper.js: fading autoplay hero with dots; testimonials at 1/2/3 cards per view by breakpoint.
- Fully responsive (desktop/tablet/mobile); desktop mega menu for Offerings + animated mobile menu.
- Icons/logos from lucide-react; original imagery referenced from devasunlimited.com URLs.

## Decisions, constraints & rationale

- Frontend only — no backend, database, or API integration for now.
- Extra packages limited to what's needed: framer-motion and swiper installed (justified by explicit request); no other UI/icon/theme libraries.
- Original site assets used where reachable to preserve brand fidelity.
- Contact details in footer are placeholders pending real phone/email from the user; store only content in JSON, never credentials.
- Constraint: preserve reference layout — no redesign of the source design.
- Stack: Vite + React, `@/` path alias for imports.

## Open questions & assumptions

- Screenshots weren't visible to the assistant; layout matched live devasunlimited.com homepage instead — user should flag any drift from the screenshots for fine-tuning.
- Real phone number and email needed to replace footer placeholders.
- Hero includes one stock photo alongside two original site images — confirm or swap if a third original banner exists.
- WhatsApp number in the top bar: verify it's the correct business number.