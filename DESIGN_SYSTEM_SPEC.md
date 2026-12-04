# CoreAstro Design System 2.0 — Specification

**Product direction:** Hybrid premium Vedic astrology + modern SaaS analytics  
**Audience:** Beginners and advanced astrologers/researchers  
**Themes:** Light and dark  
**Navigation:** Hybrid responsive navigation  
**Scope:** Entire application  
**Status:** Design specification baseline; values are proposed and should be validated with implemented screens.

## 1. Product experience

CoreAstro is a Vedic Astrology Intelligence Platform. Its interface must balance:
- approachable explanations for people learning their chart;
- detailed chart facts and technical evidence for advanced practitioners;
- clear separation of computed facts, astrological interpretations and predictive conclusions;
- accessible paths from an interpretation to the evidence that supports it.

Do not make the interface resemble a generic horoscope portal or a generic financial dashboard. Use a distinctive celestial identity with restrained premium detailing and analytical clarity.

## 2. Experience principles

1. **Progressive disclosure:** Lead with plain-language meaning; expose technical detail through expandable sections, tabs or an Advanced view.
2. **Evidence transparency:** Label chart facts, derived indicators, interpretations and predictions distinctly. Never imply that an interpretation is a raw calculation.
3. **One product, two depths:** Beginner and advanced users share routes, navigation and visual language.
4. **Astrology-first visualization:** Kundli, Vargas, planetary relationships and Dasha timelines should receive purpose-built visual treatments.
5. **Consistent interaction:** Shared controls, spacing, card behavior, empty states and responsive rules.
6. **Preserve user trust:** Show unavailable, partial, loading and error states honestly; never fabricate missing forecast or analysis content.
7. **Responsive by design:** Desktop, tablet and mobile are first-class layouts.

## 3. Visual identity

### Design character
- Midnight/celestial foundations in dark mode.
- Warm ivory/stone foundations in light mode.
- Muted violet/indigo as the primary interaction accent.
- Restrained antique gold for selected astrological highlights.
- Teal/emerald for positive/available states; amber for caution/partial; rose for errors. Color must not be the only status signal.
- Fine borders and subtle elevation; avoid excessive glassmorphism, neon gradients, decorative star fields behind dense data, or gold applied to every control.

### Proposed semantic color tokens

| Token | Dark | Light | Use |
|---|---|---|---|
| `--ca-bg` | `#080D1B` | `#F7F6F2` | Application canvas |
| `--ca-surface` | `#111A30` | `#FFFFFF` | Cards and panels |
| `--ca-surface-raised` | `#18233B` | `#F0EFEA` | Raised/hover surface |
| `--ca-text` | `#F3F4F6` | `#182033` | Primary text |
| `--ca-text-muted` | `#A3AEC2` | `#657086` | Secondary text |
| `--ca-border` | `#26334D` | `#E2E4E8` | Dividers and outlines |
| `--ca-primary` | `#9A8AFB` | `#6755CE` | Primary actions/active navigation |
| `--ca-primary-soft` | `#29234E` | `#EFEDFF` | Selected backgrounds |
| `--ca-gold` | `#D6B76D` | `#A77E32` | Rare emphasis |
| `--ca-success` | `#69C6A6` | `#187B5B` | Available/positive |
| `--ca-warning` | `#E8B96B` | `#9A6415` | Partial/caution |
| `--ca-danger` | `#E58B96` | `#B53B4A` | Error/destructive |

These are initial design tokens, not mandatory exact final color values. Validate contrast in both themes.

## 4. Typography

- Display/headings: Cormorant Garamond or another legible editorial serif; use sparingly for page titles and section titles.
- UI/body: Inter or Manrope for high legibility.
- Numeric/technical data: Inter with tabular numerals; use monospace only for identifiers, raw coordinates or code-like evidence.
- Hindi/Sanskrit: choose a Devanagari font with complete glyph coverage and matching visual weight. Test mixed Latin/Devanagari strings.
- Define a consistent type scale, line heights and responsive heading sizes. Avoid uppercase letter-spaced micro-labels for essential content.

## 5. Layout and navigation

### Desktop
- Collapsible left sidebar for major areas.
- Compact top header for active birth profile, birth details/Ayanamsa action, global search, language, theme and account/settings.
- Main content uses a responsive max-width grid with consistent gutters.
- Contextual tabs or section navigation within complex modules.
- Breadcrumbs for nested research/report views.

### Tablet
- Collapsible or icon-rail sidebar.
- Compact header; secondary actions move into an overflow menu.
- Preserve key chart and report content without horizontal page overflow.

### Mobile
- Sidebar becomes a drawer or bottom-level navigation for top destinations.
- Birth profile and secondary controls move into compact contextual surfaces.
- Tables become responsive stacked rows or deliberate horizontal scroll regions.
- Charts retain readable labels and touch-friendly interactions.
- Avoid desktop navigation compressed into a single row.

### Proposed navigation groups
- Overview
- Chart & Analysis: Birth Chart, Divisional Charts, Planetary Analysis, Yogas, Nakshatras
- Predictions & Timing: Dasha & Timing, Transit Analysis, Career, Wealth, Predictive Reports
- Research Workspace: Calculation Tools, Research Tools, Validation/Test Suite
- Settings

This is a visual grouping only. Preserve existing `AppPage` IDs and legacy mappings unless a separately reviewed routing change is approved.

## 6. Core components

Create reusable components/tokens for:
- Application shell, sidebar, top header, profile selector, breadcrumbs and contextual tabs.
- Page title/header, section heading and content grid.
- Surface/card, stat tile, metric row, status badge and callout.
- Primary/secondary/tertiary/destructive buttons.
- Inputs, selects, date/time controls, dialogs and drawers.
- Tabs, accordions, segmented controls, tooltips and menus.
- Data tables, evidence lists, timeline items and empty/loading/error states.
- Chart containers, legends, planetary glyphs and chart annotations.

Component APIs should express semantic intent, not hardcode dark/light colors. Avoid creating a new design-system dependency unless repository review proves it necessary.

## 7. Feature-specific presentation standards

| Feature | Primary presentation | Progressive detail |
|---|---|---|
| Home | Personalized chart snapshot and active period | Daily Panchang, Rashi forecast, festivals |
| Kundli | Clear North/South chart with selected-planet focus | Exact degrees, house/sign data, chart metadata |
| Divisional charts | Varga selector and chart canvas | Dignity, placement and cross-varga comparisons |
| Planet strengths | Comparative visual summary | Shadbala components, dignity and source facts |
| Yogas | Readable yoga cards grouped by type/status | Forming planets, conditions and evidence |
| Dasha | Current period hierarchy and interactive timeline | MD/AD/PD boundaries, activation and evidence |
| Transit | Natal-versus-transit comparison | Exact positions, aspects and timing windows |
| Career/Wealth | Guided interpretation and key findings | Qualifications, limitations, supporting evidence |
| Predictive reports | Narrative, themes and timing windows | Confidence/completeness, methodology and evidence |
| Research | Dense, filterable technical workspace | Raw calculations, validation and rule references |

## 8. Beginner / Advanced presentation model

Provide a shared, contextual Simple / Advanced presentation mode:
- Simple: plain-language summary, key takeaway, relevant chart factors and definitions.
- Advanced: exact positions, dignity, lordship, divisional cross-checks, Dasha activation, calculation metadata and rule/evidence trace.
- The mode changes information density and explanatory depth, not calculation behavior or underlying result.
- Do not hide critical caveats or data-quality warnings in Simple mode.
- Remember the user's preference if persistence is already supported or added through a separately reviewed UI preference.

## 9. Data and status semantics

Use consistent labels and visual language for:
- Computed fact
- Derived indicator
- Interpretation
- Prediction / time window
- Evidence / rule trace
- Confidence or completeness (only where supported by an existing contract)
- Available, partial, unavailable, not assessed, loading and error

Do not invent numerical confidence scores, ratings, forecasts, or status semantics. Map existing typed states to accessible labels and explanatory copy.

## 10. Accessibility and motion

- Meet WCAG AA contrast targets for text and interactive controls.
- Keyboard-operable navigation, menus, dialogs and chart controls.
- Visible focus rings and logical focus order.
- Semantic headings, landmarks, labels and live status announcements.
- Respect `prefers-reduced-motion`.
- Motion should clarify transitions, selection and timeline changes; no continuous decorative animation by default.

## 11. Responsive breakpoints and spacing

Use the project's Tailwind responsive system and document actual breakpoints centrally. Initial layout targets:
- Small mobile: 320–639 px
- Large mobile/small tablet: 640–767 px
- Tablet: 768–1023 px
- Desktop: 1024–1279 px
- Wide desktop: 1280 px+

Use a consistent 4/8-point spacing rhythm. Define container widths, card padding, radii, border widths and elevation as tokens. Verify real layouts rather than relying on breakpoint labels alone.

## 12. Non-goals and constraints

- No astrology engine or domain-rule changes as part of UI work.
- No changes to Dasha/planetary calculations.
- No API/DTO contract changes without explicit separate approval.
- No replacement of tested calculation/chart components without parity tests.
- No invented sample output presented as real user data.
- No broad rewrite of the existing router; its source comment explicitly warns against adding responsibilities to `ProductPageRouter.tsx`.
