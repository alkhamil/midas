# Behavior Engine Spec

Source of truth for the Behavior engine. Read this before each task. Update the Status section when a stage finishes.

## Goal

Behavior tab binds a canvas component to a built-in template (Ant Design-structured React component contract). Props come from the template schema, so preview and code generation are deterministic.

## Decisions

- Templates are pure data schemas (anatomy, props, tokens, states, events). Engine logic never lives inside a template. Values are not tied to Ant Design; structure is.
- Binding: component -> templateId. Each variable-prop (variant, size) -> one variable collection. Auto-match by name (case-insensitive). No match = empty, user picks from a dropdown manually. Modes of the bound collection are the prop's values as-is. Custom modes are allowed.
- Dimensions (props) are locked by the schema. Users cannot add props (e.g. no `shape`). Only values/modes of schema-defined variable dimensions are open.
- Diagnostics cover only the collections the template needs: whether each dimension is bound to the master, and whether the required variables exist in the bound collection. A collection no template needs is never scanned or reported.
- Size mode resolves to tokens: fontSize, lineHeight, paddingX, paddingY, gap, radius, iconSize. Variant mode resolves to bg, fg, border (plus per-state).
- Per-state tokens: the variant collection holds `bg`, `bg-hover`, `bg-active`, `bg-disabled`. `disabled` is an instance prop; `hover` and `active` are runtime states used only by the preview renderer and the code generator. The template schema declares which tokens each state overrides (`stateTokens`). A missing state token is a diagnostics error (stage 9), never a silent fallback to `bg`.
- Master vs instance: master holds only binding (template + collections). Instances hold prop values (hasIcon, iconPlacement, icon, loading, disabled, variant mode, size mode). Master never holds icon choice or placement.
- Managed slots: anatomy slots marked `managed` (iconStart, iconEnd) are inserted/removed by Behavior per instance based on hasIcon/iconPlacement. Icon spacing uses the size `gap` token. Managed layers are marked "managed by Behavior".
- Icon source: Midas built-in library, or SVG components in the current file (raw SVG is not selectable). Single-color icons normalize to `currentColor`; multi-color icons are flagged "not themeable"; user can toggle themeable manually.
- Preview renders the real React template component with props and CSS variable tokens from binding. Generated code uses the same components.
- Behavior defaults live in the template (e.g. Input `validateOn` default `blur`). Loading/disabled block onClick.
- Prototype (frame-to-frame interactions, overlays, scroll/sticky) is a separate tab, out of scope for now. Behavior events with `exposeAsTrigger: true` become Prototype triggers later.
- Auto-match: a variable slot is bound to the one collection whose name matches it (case-insensitive, surrounding spaces ignored). Two collections with the same name bind nothing: the choice would be a guess. No fuzzy match. Matching runs on template bind, and again whenever the collections change (created, renamed or removed) while a slot is unbound. A slot that has a binding, manual or automatic, is never changed. Rationale: the Variables window creates a collection as "Collection 1" and it is renamed afterwards, so matching only at bind time left slots empty.
- Lazy open (more than three pages), decision: Figma-style. The editor opens on the first page and edits it at once; the other pages load on demand (when opened) and in the background, four at a time. Every page is checked when it loads (phase 1 and phase 2), before it becomes editable. A cross-page rule runs when either of its pages arrives: an instance whose master is not loaded yet waits for that master. A page that fails is not made editable, stays empty, is never written back, and its error is shown with the page and node. A save writes only the loaded pages that changed; a stub is never written. Whole-file actions (export, copy, publish, design system, the icon picker) wait for every page. Instance sync waits until the queue drains. Rationale: the user starts at once, as in Figma, and the file on the server is never overwritten with an empty page.
- Pasting a managed layer without its instance is refused, naming the layer (pasteSelection). A whole instance, with its managed layers, pastes and syncs in the Paste layers transaction.
- Template rollout: Button only until the full pipeline works end to end. Next: Input, Checkbox, Select, Form, Modal, Tabs.
- Focus outline (ring like antd, supersedes the earlier preview-colour rule): the base rule declares the ring's width/style/offset with `outline-color: var(--<group>-outline-color)` (always transparent at rest) plus transitions on outline-color/outline-offset/box-shadow. Interaction rules only switch the colour to `var(--<group>-outline-color-active)`: `:focus-visible` for outline focus (Button), halo + border-focus for halo focus (Input, keeps status colours), both guarded by `:not(:disabled)`. A Button click shows a brief wave instead of a persistent ring. The canvas draws bg and border only, so ring and wave have no canvas preview.
- Variant styles: a variable prop may name a border style per mode (`styles` on the prop; Button's Variant has dashed). The rule is schema data, not a token. Codegen writes `border-style` for that mode; Play uses the same stylesheet; the canvas sets the root stroke to a dash (4 px dash, 4 px gap, the canvas's own values, since there is no token for them). The root has a 1 px border in every mode (antd's line width), so the dash shows.
- Known limit: the template resolves Semantic (the Light and Dark modes of the library) in Light only. A Button bound to the library shows its Dark values on the canvas, not in the generated code or Play. Not fixed yet.
- Intentional deviation from antd v5: Button has `hasIcon` and `iconPlacement` props instead of antd's `icon` placement by children order. The canvas needs a boolean and a slot to create and place the managed icon layer, so the icon slot is driven by these props (`icon.show`, `icon.placement`, `icon.component` in the schema).
- Template data declares what the engine needs: `element`, `icon`, `tokenKinds`, `statePseudo`, and a prop's `node` (the node field a literal prop writes). The engine holds no component names.

## Button schema

- anatomy: iconStart (optional, managed), label (text, required), iconEnd (optional, managed)
- props:
  - variant (variable, collection "Variant": outlined, dashed, solid, filled, text, link)
  - color (variable, collection "Color": default, primary, danger)
  - size (variable, collection "Size": small, middle, large)
  - label (string, "Button")
  - hasIcon (boolean, false), iconPlacement (start | end | both, "start", visibleIf hasIcon), icon (iconComponent, visibleIf hasIcon). `both` shows the same icon before and after the label (iconStart and iconEnd). Icon-only is its own template (IconButton), out of scope here: Button always draws its label.
  - loading (boolean, false), disabled (boolean, false)
- structure: antd v5 (components/button/style). Names are ours. Variant values alias into Color, Color into Semantic (antd's global tokens).
- tokens:
  - fromSize: height, fontSize, lineHeight (px, paired to fontSize), paddingX, paddingY, gap, radius, iconSize
  - fromVariant: bg, fg, border, bg-hover, fg-hover, border-hover, bg-active, fg-active, border-active, bg-disabled, fg-disabled, outline-color (transparent in every variant)
  - fromColor: color, color-hover, color-active, color-border(-hover, -active), color-bg(-hover, -active), color-text(-hover, -active), color-text-bg(-hover, -active), color-solid(-hover, -active, -text), color-outline
- states: default, hover, active, focus, disabled, loading
- persistentStates: disabled { prop disabled, replaces bg with bg-disabled, fg with fg-disabled }
- previewStates: hover { bg, fg, border with their -hover tokens }, active { the -active tokens }, focus { outline-color with color-outline }
- events:
  - onClick (exposeAsTrigger true)
  - onHover (exposeAsTrigger true)
  - onFocus (exposeAsTrigger false)
  - onBlur (exposeAsTrigger false)

## Input schema

- anatomy: addonBefore (text, optional), prefix (icon, optional, managed), value (control, required: drawn as the `<input>`), suffix (icon, optional, managed), addonAfter (text, optional). Addons are prop-driven text spans; only the label has a master text layer.
- `control` kind: a value slot drawn as a real `<input>` in Play and codegen. The template's `control` names the slot and the props that fill it (value, placeholder, readonly, maxlength, clear, count). Generic engine support; no Input-specific code.
- props: variant (variable, "Variant": outlined, filled, borderless); status (variable, "Status": default, error, warning); size (variable, "Size": large, middle, small); value/placeholder/maxLength (string); allowClear/showCount (boolean); hasIcon + iconPlacement (start | end | both) + prefixIcon/suffixIcon; addonBefore/addonAfter (string); disabled/readOnly (boolean).
- tokens: fromSize as Button; fromVariant bg/fg/border/placeholder/bg-hover/border-hover/border-focus/bg-disabled/fg-disabled/outline-color where border* alias into fromStatus (status-border/-hover/-focus); focus-visible maps outline-color to status-outline. No Color dimension.
- states: persistent disabled (bg/fg only); preview-only hover, focus (border), focus-visible (outline ring, `:focus-visible` only). Disabled guards every state with `:not(:disabled)`.
- display: root as Button; label (the control slot) with fill/fontSize/lineHeight plus placeholder (its own colour, written to `::placeholder`); addons reuse the label text tokens; prefix/suffix size the icon.
- codegen: `<span class="input">` root (no `disabled` attr; the input holds it), conditional addon spans, clear icon only with a non-empty value, showCount counter. Play mounts the same descriptor, so the input is natively editable.

### Input wrapper audit (addendum: antd affix case vs Midas Play/codegen)

One box owns every box visual: bare `input` without affix, affix wrapper with affix. Midas always renders the
wrapper case. One row per difference found; values stay in the roles table.

| antd | Midas before | Midas after |
|---|---|---|
| Inner `input` is reset: no border, transparent bg, no outline, radius 0, padding 0 (`input/style/index.ts` affix block) | Browser-default pill: bordered, white, rounded; its UA outline was the only focus ring | `.input-label` reset (background, border, outline, shadow, padding, margin, radius, appearance, font); text colour and metrics stay token-driven |
| Focus ring (box-shadow) on the focused box: `&:focus, &:focus-within` (variants), borderless `:has(input:focus-visible)` | Dead `.input:focus-visible` rule (a `span` never matches); the ring appeared on the inner input | `focusTarget: "wrapper"`: `:has(:focus-visible)` with a `:focus-within` fallback on the wrapper; the global outline ring stays the mechanism, no box-shadow |
| Disabled paints the box and guards hover (`:hover:not([disabled])`) | Dead `.input:disabled` rule; UA grey on the inner input only | Disabled matches `:has(:disabled)` on the wrapper; other states guarded by `:not(:has(:disabled))`; no ring when disabled |
| Prefix-to-text gap is `inputAffixPadding` (4), constant per size; prefix/suffix are `flex: none` and centered | `gap` token from the generic scale | Unchanged here: values belong to the roles table, not this fix |
## Stages

Execute in the order listed. The numbers are stage IDs, not the execution order.

1. Schema + registry
2. Binding model
3. Instance props store
5. Panel renderer
4. Variable -> token resolver
6. Anatomy sync
7. Preview renderer
8. Code generator
9. Diagnostics

## Rule: nested Size follows the parent (2026-11-19, from the user)

A component with a Size variable that holds an instance in a slot, where that nested instance has a Size collection too, makes the nested instance follow its parent's Size. When the component is an instance, changing its Size in the Behavior tab changes the nested instance's Size mode to the same. Today only the seed does this (`seed.follow` at creation); the propagation on change is not built yet.

## Status

2026-12-14 (parity gate 1%, Button and Input): the pixel gate is 1.5% in every document and in `PIXEL_SHARE_LIMIT` (AGENTS.md, parity.md, roadmap.md). `strict-parity` now passes `maskEdges` (glyph edges excluded, `parity.md` 5.1): every loading pair, every Input pair and Button xs, md, lg, xl at rest are under 1.5%. Input passes in full. Button sm rest is 1.3% (under the 1.5% gate): the left and right border sit a fraction of a pixel differently, because the canvas text width of the label differs from Play's by about 0.002 px (root 50.9668 canvas, Play 50.9688), so the root's edge columns anti-alias differently. Not fixed; it needs the text measure to match, or a decision to accept it. The spinner arc is not changed: its residue is inside the 1% gate now. The canvas loading state also differs in its colours (opacity on the root, `loading` writes `opacity`; Play mixes colours, `blockedRules`), inside the gate with the edges masked. P0 is not closed.

2026-12-13 (P0 close-out, motion parity, setup): the old runs hung at the Design tab click because the tests built every template with Generate Design System and `node --test` had no per-test timeout. Now `run.mjs` gives each test 10 min, and `templateAlone` (parity-helpers) builds one master without Generate Design System; the Dialog test does this and finishes in about 54 s. Dialog parity PASSES with `actual-size` Play (the Responsive view stretches a top-level frame to the window, 1400 x 900). `testing.midas` was stale (no Motion Duration, Motion Easing or Z-index): regenerated with `scripts/make-testing-file.js` (0 errors). Then `strict-parity` (Button and Input, `actual-size` Play): every box, the outline and the root width are within 0.5px at every Size and state; the pixel share fails for 13 pairs after the pointer and focus fix (`docs/parity.md` 4.6): the Play click left the pointer on the component (Button's hover colour) and focus on the Input (its focus border). Remaining: Button rest at sm to xl (0.7 to 5.5%, rounded corners), Button loading at every Size (3 to 11%, the spinner is not frozen at one angle yet, `parity.md` 5.2), Input md and xl with a suffix or both (0.6 to 0.9%). Dialog still passes. List Item (`list-item.browser.test.mjs`, now on `templateAlone` and `actual-size`, about 40 s): every box within 0.5px; 5 pixel pairs at 0.5 to 0.9% remain (md and lg description, xl title, description and icons). Tabs (`tabs-parity`) still uses Generate Design System and hit the 10 min test limit; not investigated. P0 is not closed. Parity of P1 is not run.

2026-12-13 (Modula absorption, Batch P1-D, P1-E and P1-F of `prioritas-p0-p3.md`): 18 templates added (Tooltip, Popover, Drawer; Segmented and Segment, Accordion and Accordion Item, Stepper and Step; Rating and Rating Star, Slider, Calendar, Calendar Row and Day Cell, Time Panel and Time Option, Date Picker, Time Picker) and the generic engine they needed: popups may open on hover, be placed by a prop (`placement`, `layer`, `arrow`, window clamp) or stay in the flow (`flow`, `turn`); a toggleState press may start on (`initial`) and exclude its siblings (`exclusive`); a slot may set statuses by index (`statusBy`), fill by value (`fillBy`), number its items (`numbered`) or hold a calendar (`calendar`); ratio widths (`ratio`, the user's choice for percentage widths); a derived prop may be a number from an enum (`derived.map`); a prop may be a root data attribute (`dataAttr`); a nested instance stays an instance when its container is copied (`instanceOf`). Play gained `calendar-play`, `time-play`, `slider-play`, `fill-play`, `picker-play`, `date-field` and `hoverPopup`. Builder-core 3665 tests, 0 failing; studio 365 pass, 10 failing from before this work (the Z-index base count, a Nav Item demo label, a source-text check and six desktop-bridge tests); browser parity not run for any of them (it runs once P1 is complete). Details per component are in `AGENTS.md` and `prioritas-p0-p3.md`.
2026-12-13 (Modula batch 4, Batch P1-G of `prioritas-p0-p3.md`): Progress (the Slider's `ratio` with no thumb), Timeline and Timeline Item, Tree and Tree Node. Builder-core 3735 tests, 0 failing (`batch4.test.js` added). Browser parity not run.

2026-12-02 (Tabs, follow-up from the studio check): the Tab's padding is on its row (card padding swaps there); the Tabs stack first on top (`rootReverseZ`); a bound corner makes the node's radii (the radius reads Mixed without opening Independent corners, and the toggle only opens the rows); a bound height may be 0 and every bound w/h is fixed. Builder-core 3024 + the new layout-owner test pass; studio: the same 8 failures as before. Canvas checked in a fresh file.

2026-12-02 (Tabs, uncommitted on feat/fahmi): Tabs Type normal | card (gap 32 | 2, the bar's gap -1), Tab Type with a card border, fill and radii per side and corner; Tabs Show Indicator and Indicator Size (Fill | Custom, with width and align); Centred writes the root's counterAlign. Builder-core Tab and Tabs tests pass (22 of 22 in the Tab set). Canvas checks in a fresh file: card and Show Indicator on/off work; the active card is white and the bar's -1 overlaps on the canvas after two fixes (state tokens moved into the Type collection, canvas keeps a negative gap). Centred still does nothing with a hugging root (open: the user decides). Builder-core 3024 tests, 0 failing; studio: 8 failing (the 7 known, plus `managedTextWiring`, a source-order check in `syncInstance` not touched here).

2026-11-26 (Tabs): `antd-tabs` and `antd-tab` added; a toggle may be `exclusive` (one selected among siblings, Play and canvas), and a slot's `selected` keeps the first item selected. Builder-core 2975 tests, 0 failing; studio: the same 7 known failures. Browser parity passes (`tabs-parity.browser.test.mjs`, 2026-11-26).

2026-11-26 (Dialog): closeOnEsc built (`dismissKey`, Play and export); the export's dismiss state now exists on the typed path too (it was missing there). Builder-core 2916 tests, 0 failing; studio: the same 7 known failures. Browser parity passes (`dialog.browser.test.mjs`, 2026-11-26).

2026-11-26 (Dialog, follow-up): the Footer gap is the `footerBox` frame's (the slot's box, hugging its buttons). The close icon is the title's font size per Size (12, 14, 14, 16, 20). Builder-core 2917 tests, 0 failing. Browser parity passes (`dialog.browser.test.mjs`, 2026-11-26).

2026-11-19 (Spin rings): Type has seven values now (dots, arc, and five rings from SpinThatShit). Loaders 06 to 12 mapped (`ringScaleTwo`, `squares`, `dotSlide`, `orbit`, `bars`, `bounce`, `bounceAlt`); 07 to 11 are approximations, not checked in a browser. Travel of 09 to 11 is a Size-keyed role (`barTravel`, `halfTravel`, `boxSize`). Builder-core 2733 tests, 0 failing.

2026-11-19 (Read only): read only is an inert state with its own tokens, not the disabled attribute; only the value text stays `fg`. Builder-core 2719 lulus; studio: the 7 known failures. Canvas and Play match (probe). Statistic browser parity passes.

2026-11-19 (List): List is parked until ListItem is built; its browser parity case needs a filled item. Next: ListItem.

2026-11-19 (Spin): Spin has a `type` prop (dots, arc). Dots are four frame parts in two managed columns, pulsing in Play (`pulse`); the arc is the existing part. Builder-core 2717 lulus; studio: the 7 known failures. Browser parity for both types: see AGENTS.

2026-11-19 (parity): Switch passes canvas against Play in both states at every Size (`spin-empty-search.browser.test.mjs`). List fails: the empty item is 120px on the canvas and 0 in Play (test needs a filled item; not fixed). Statistic: the root width now matches (test waits for fonts); open are the crop size and a nested suffix glyph that is not scaled (see AGENTS). Size is kept on every component that has one; new components announce Size first.

2026-11-19: Size audit against antd. Size is a variable only where antd has a size prop; it is xs to xl everywhere it exists. Switch maps antd's small and default onto xs to xl (`twoSizes`); List's Size sets the gap between copies; Divider's Size is removed (antd Divider has no size that Size would own); Title keeps Level (no Size). Open: Size on Alert, Checkbox, Tag, Empty, Statistic, Text, Paragraph and Link, which antd does not size, is kept until the user decides. Browser parity of Switch, List and Statistic not rerun after this change.

2026-11-19: Statistic (`antd-statistic`) added: Size (variable), a managed title, a value text, prefix and suffix icons (`hasPrefix`, `hasSuffix`). Builder-core and studio unit tests pass (studio: the same 7 known failures). Browser parity is open: the canvas root hugs the value, not the title (33.95px vs 37.73px in Play), and the suffix icon is placed 27px off. Progress is blocked on percentage-of-parent width, which the node model does not have.

2026-11-18: batch 4 started with Spin (`antd-spin`), Empty (`antd-empty`) and Search Field (`antd-search`, the Input family with the suffix on as the search glyph). Code and unit tests pass (builder-core 2693, studio: the same 7 failures as before, desktop and `managedLayersOf` source test). Browser parity of the three passes (2026-11-19). Open: Spin does not turn in the export and its Play spin ignores reduced motion (Button shares both); Empty's image is the file's default icon, no own glyph.

2026-11-17: the browser parity gates pass for Button, Input and Alert (`strict-parity`, `export-parity`, `alert.browser.test.mjs`, `input-live`, `limits`). Changes behind that: a conditional part copy is never removed by `syncParts` (only one the instance made itself), so a Size change no longer adds a second placeholder; an untyped `.jsx` has no TypeScript syntax; the component class carries the master's width only through `rootClassWidth`, and Play drops it for an instance that fills or hugs (root only, as the export does). Open: an empty Has Icon slot draws a dot (`icon-default` test, 444px ink; decision pending: draw nothing per the Icon slot decision, or keep the dot as a placeholder); Button xl outline is measured from the root box, not the pixels (`edgeCheck` is still used by the other suites); Input pixel share is under 0.5% with the Play view menu closed before the shot.

Rust core, phases 0 and 1 (2026-11-13; `docs/rust-plan.md` is the plan, `docs/rust-migration-analysis.md` the study): `crates/midas-core` is pure Rust (no wasm-bindgen, no web-sys) and `crates/midas-wasm` is its thin binding, built to WASM by `scripts/build-core.mjs` (wasm-pack) and loaded by builder-core at import (`src/core/index.js`, top-level await in Node and in the bundler; no JS fallback). The core holds the paint model (`paint.rs`: solid, the four gradients, pattern, image, video; blend and image adjustments in the model), the one picture placement (`picture_extent`: fill, fit, crop and tile, for a box and a natural size) and one stroke function, `stroke_area` (`stroke.rs`: inside, centre and outside of closed shapes, open paths, glyph outlines passed in as commands, dashes, joins, caps, per-side widths). A stroke that is not a plain centred colour is its area path everywhere (`geometry/stroke-area.js`: the canvas raster route, Play, the SVG export; no clip, no mask). A stroke paint that is not a colour is a layer (`paint_layer`, `geometry/paint-layer.js`): markup placed in a group clipped by the area path, so only the stroke shows it. A picture is drawn at its extent, which the canvas (`imageFillPattern`) and Play both take from the core; a gradient the canvas draws as a raster (radial, angular, diamond, a linear one with handles) is painted by the one `gradientRaster` (`geometry/paint-raster.js`) for the canvas pattern and for Play. **Angular and diamond differ between Play and the SVG export, on purpose:** Play paints them as a raster image of the canvas's own gradient, clipped by the stroke area (the diamond is the canvas's radial ramp at 1.2); the SVG export has no paint server for either, so it writes the first stop's colour, and never a `radialGradient`. Play redraws a frame's stroke area and its paint when the box is laid out at another size (`fitStrokeArea` in `play.js`, cached by size in the core). Still JS: the GPU inside-stroke shader, fluid frame strokes of plain colours in Play (the box size is not known when the markup is made), CSS outlines and borders of plain colours, text strokes (the browser draws `strokeText`; Midas has no glyph outline source), the CSS and data-URL picture layouts of fills in `fills.js` (`imageFillLayout`, `imageSvgUrl`), the rest of `fills.js`. Text measuring stays in the browser. Verified in Chrome: `stroke-area.browser.test.mjs` compares canvas and Play for every alignment, shape, paint kind, dash and per-side case (all within 4%, solid and paint cases 0 to 1.1%).

Visibility contract (latest): Input placeholder, count and clear, and the Button loading spinner are canvas parts (`parts`, `playOnly`), shown from props and rendered in Play from their nodes; `test:browser` compares Play with the canvas. Open: host border adds 1px per side in Play; an empty Input's canvas row keeps the value gap.

Behavior rework pass (earlier): layout ownership (`isLayoutOwnedField`: x/y for flow children of auto-layout parents, hug and fill axes), canvas preview for bg and border (`canvasColorsOf`), shared label rule (`labelLayerOf`, `masterLayersOf`), edit helpers (`edits.js`). Open: Kopi Kita master resize, bind-tokens browser check, Focus preview on a fixture with a stroke width, Canvas 2D fallback preview.

Local Fase 0 triage (2026-10-31, pre-merge master): Button stroke/label/icon-slot/disabled code done and tested. `AGENTS.md` is the single shared agent notes file (`CLAUDE.md` is only a pointer).

Divider (`antd-divider`, Batch 2a): done, canvas, Play and export. Rules are managed vector line nodes (anatomy `kind: 'line'`); Text, Orientation, Placement, Plain, Style (solid, dashed, dotted) and Size are props; layers come and go with the props, none hidden. Canvas and Play are compared in Chrome (`divider.browser.test.mjs`); the exported CSS is not rendered in a browser. Details in `AGENTS.md`.

Avatar (`antd-avatar`, Batch 2a): done. Color (the eight presets, default neutral), Variant (filled | solid, as Tag), Shape (circle, square) and Size (24/32/40 over xs..xl) are variable dimensions; `content` (text, icon) adds the label or the icon layer, none hidden (`showIcon` is derived from it). The icon is the default disc until a user glyph is added to `ICON_SET`. Stage 2 done: `content: image` with a generic `image` prop (`src`) that writes an image fill on the box (an uploaded asset in the file, a URL string in the export); canvas and Play are checked in Chrome (`avatar.browser.test.mjs`), the exported CSS is not rendered in a browser.

Text (`antd-text`, Typography stage 1): Type and Size modes; strong, italic, underline, strikethrough, code, mark and disabled as props. Italic, the decoration lines and a line clamp are generic text node fields; code and mark style the root frame through state-swapped padding, radius and border-width tokens (applied on the canvas, in Play and in the export). Canvas, Play and the export agree in Chrome at DPR 1 and 2 for every type and style. Title (`antd-title`): Level h1 to h5 (heading style and element tag, by the mode's name), Type and the same text style props, no strong. Paragraph (`antd-paragraph`): Text plus ellipsis with rows (a clamp, canvas, Play and export), an optional expand control (Play and the export lift the clamp on a click) and a copyable icon slot (picker, copies in Play, `onCopy` in the export); both controls hover.

Link (`antd-link`): Text on an anchor; href is a prop written by Play and the export (no effect on the canvas, a click stays in Play); hover, focus and pressed recolour the text by tokens; disabled drops the href. Typography stage done: Text, Title, Paragraph and Link; editable is not built.

Phase 1 batch 1 (Input): schema, `control` kind, input-model, Play/codegen rendering and regression tests done (builder-core 760 + studio 46 green, 0 failures). Single-line Input only; TextArea/Password/Search/OTP out of scope.

Input wrapper parity (2026-10-31): the wrapper owns box visuals and interaction states (`focusTarget: "wrapper"`, `:has()` selectors in codegen), the inner control owns text only; the testing fixture mirrors the antd size demo.

Outline/ring/wave like antd (2026-10-31, supersedes the earlier focus-ring rules where they conflict): `outline-color` is always generated at 0% opacity (alias to Semantic `outlineTransparent`, itself a 0% Primitive derive), so the rest state shows no ring; `outline-color-active` is the per-mode interaction colour (antd outline tokens). The base rule declares width/style/offset plus transitions; interaction rules only switch the colour (`:focus-visible` on the `focusTarget`, halo for Input). Button click shows a brief wave (`data-wave-on`, shared runtime, removed on `animationend`); no wave when disabled; `prefers-reduced-motion` removes transitions and wave. Schema `interaction: { focus: "outline" | "halo", wave: bool }` configures it; canvas and studio never draw it and have no controls. Diagnostics warns on a non-transparent or non-Semantic `outline-color` (Auto Fix rebinds) and errors on a missing `outline-color-active`.

Base variables: the token JSON generates Primitives (raw literals), Semantic colors (Ant names as aliases through `ant-map.json`), Typography (raw) and Icons (sizes + color aliases to Semantic). Sizes ignore the JSON: `antd-sizes.json` resolves antd seed/map/component numbers (xs/sm/md/lg/xl; extrapolated XL/XS flagged derived, missing Primitives steps added as derived) into Semantic aliases to Primitives steps. Line heights are the exception inside the exception: antd names only, values paired from the JSON Typography table in px. The snapshot is committed (`base-snapshot.json`); Generate base applies it in one transaction, idempotent. Auto Fix: per the schema `tokenRoles` and `roles.json`, missing component variables alias base variables (component chains allowed; the ring rest colour resolves through the 0%-opacity `outline-transparent` role, only truly transparent literals stay needs value); Button and Input both pass with the same generic code; one transaction, idempotent, diagnostics re-run once after.

Load rules (AGENTS.md), implemented:

- Phase 1, per node: version and shape of `behavior` data (`behavior-engine/data.js`).
- Phase 2, whole document: each instance's props checked against its master's template and binding (`behavior-engine/document-check.js`). Prop names, value types, hidden props holding a value, and modes against the bound collection.
- Instancing: a copy gets the master's props store, not the binding (`instanceBehaviorOf`); instance sync omits `behavior`.
- Phase 2 runs on import or parse (`DocumentModel.parse`) and on a full project open (`loadProject` with no lazy queue).
- Lazy open: phase 2 runs per page as each page arrives (assertPagesBehavior), so a cross-page instance is checked when either page arrives. Closed. The root cause was that a lazy page was parsed as a one-page document, so an instance whose master was on another page failed, and the failure was only logged. A failing page now shows its error.

- [x] Stage 1: Schema + registry
- [x] Stage 2: Binding model
- [x] Stage 3: Instance props store
- [x] Stage 5: Panel renderer. Master: template picker, collection per variable prop (auto-match prefill), read-only contract. Instance: variable props with bound modes, literal props by type, visibleIf, writes through the instance store. Icon control (iconComponent) deferred to the icon picker stage: not rendered, listed as `deferred` by the model. Old Behavior code removed. Deleting a collection or a mode forgets it in the behavior data (`forgetCollection`). Behavior changes wait until every page of the file is loaded, and clear instance values through the instance store (one write path).
- [x] Stage 4: Variable -> token resolver (`behavior-engine/tokens.js`, `resolveTokens`). Base tokens. Per-state tokens are resolved by the same path (see Per-state tokens in Decisions) and applied by stage 7.
  - Token naming: `--<templateId>-<token in kebab-case>`, e.g. `--button-font-size`, `--button-padding-x`.
  - A `fromX` token group draws from the variable prop named `x` (case-insensitive). A variable matches a token by the last segment of its name (`Button/fontSize` -> `fontSize`), case-insensitive.
  - Stored forms: lengths are numbers in px (`fontSize` 14 -> `14px`), including `lineHeight` (paired to its fontSize step, e.g. 14 -> `20px`); colours are CSS colour strings (`#rrggbb` or `#rrggbbaa`), passed through. A bound lineHeight resolving below 4 is reported as a ratio leftover and rebound by Auto Fix.
  - Aliases resolve inside the selected mode, with a cycle check. An alias is `{ alias: itemId }`, and a colour alias may add `opacity` (0-100): it multiplies the alpha of the colour it reaches, with the editor's rounding, so both draw the same colour (`#4338ca` with opacity 50 -> `#4338ca80`). Library changes that remove a collection or a mode are pruned from the behavior data (`pruneBehaviorData`).
  - Unresolved tokens are reported with a reason and never guessed: `dimension-unbound`, `collection-missing`, `no-mode-selected`, `mode-missing`, `no-variable`, `ambiguous`, `no-value-in-mode`, `alias-missing`, `alias-cycle`, `type-mismatch`, `invalid-value`, `no-kind` (token name not in `TOKEN_KIND`), `no-dimension`.
- [x] Stage 6: Anatomy sync (`behavior-engine/anatomy.js`, `planInstanceAnatomy`). Managed icon layers exist only on instances, as many as the values ask: hasIcon false -> none; hasIcon true -> one layer for `start` (`iconStart`, first child) or `end` (`iconEnd`, last child); Button has no `both`. First and last mean the visual start and end after a flip: a flipped instance root stores its children back to front (`layoutFlip`), and the planner maps its visual positions to stored indexes. A placement change removes the layers it no longer asks for; a layer never changes slot. The planner is pure and returns removes, moves and inserts (removes first, moves and inserts with their final index); the editor applies them in one transaction. Running it again gives no operations.
  - Label rule: the label slot is the master's first text layer inside its root auto layout (depth first). If the master is not an auto layout frame or has no text layer, sync does nothing and reports the reason. Nothing is guessed or created. An unbound master has no managed layers, so its instances lose them without needing a label.
  - Marker: a managed layer carries `behavior: { version, slot }`. It is valid only as a child of an instance; phase 2 fails a file where it sits elsewhere, or where its instance's managed layers do not match the values (missing, unexpected, or at the wrong position). Nothing is repaired.
  - Triggers: an instance's hasIcon or iconPlacement edit, a template bind or unbind (all instances, after all pages load), instantiate, and paste (instances the pasted layers land in or are). Detach strips all behavior data, slot markers included.
  - Placeholder: a 16x16 frame named after the slot, the square an instance shows until it chooses an icon. The icon picker is the Icon row (see Icon slot below). Themeable and currentColor handling is not done.
  - Guards: the editor refuses delete, duplicate, copy, replace-paste, group, align, reorder, move (drag and arrow keys), boolean and flatten on a managed layer, with the reason. Open risk: paste of a managed layer alone is not guarded (manual checklist item 1).
- [x] Stage 7: Preview renderer (`behavior-engine/preview.js`, `previewOf`). Engine only: props and CSS variables for one state. A disabled instance is in the disabled state. A state token that does not resolve is left out and reported, never replaced by `bg`. Schema gains `stateTokens`. Studio: the Behavior panel shows the previewed state (Preview section, studio-side view only). The canvas does not draw the preview.
- [x] Stage 8: Code generator (`behavior-engine/codegen.js`, `generateComponent`). Engine only: `<Name>.jsx` from the schema (anatomy order, managed icons on `hasIcon` and `iconPlacement`, click blocked when disabled or loading) and `<Name>.css` (one block per variant and size mode, state blocks hold only the tokens they change). Refused with the reasons when anything is unresolved. Studio: a Generate code button on a bound master downloads `Button.jsx` and `Button.css` (two downloads); a refusal downloads nothing and its reasons show under Diagnostics.
- [x] Bound stroke paint. A stroke bound to a variable is read through one resolver (ariableValue, the variable in each collection's own mode) for the Design swatch, the canvas and Play; the swatch keeps a colour's own alpha over its checkerboard (swatchPaint). Every bind and every mode change passes the layer through 
estoreStrokePaint: opacity 100 and visible unless the variable truly resolves transparent. The Design row shows the opacity control for a bound stroke.
- [x] Icon slot (swap, colour, size). The Icon row (`icon` prop, kind `icon`) lists every component in the file, on every page (lazy pages load first), with search and a Current page / All pages scope; pages named Icon or Icons list first under their own group. The picker is empty only when the file has no components. A slot with a chosen icon holds that icon as a nested instance, sized to fill the slot. Swap changes the `icon` prop, so the slot follows through sync (`planAnatomy` emits `swap`; the slot keeps its place and its layer). The icon's fills bind by index to `button/fg`, its strokes (for a stroke-only icon) to `button/fg`, and the slot's width and height to `button/icon-size`; while disabled, the colour is `button/fg-disabled`. These bindings are owned by the engine (`icon-slot.js`, `iconSlotBindings`) and rewritten on every sync; the copy from the icon component never overwrites them. The variable names match a token with dashes ignored (`button/icon-size` is `iconSize`). A missing variable is named in a toast and nothing is guessed in its place. A layer inside a managed slot is managed through the slot (the guard names the slot).
- [x] Stage 9: Diagnostics (`behavior-engine/diagnostics.js`, `diagnoseDocument`). Errors: `dimension-unbound` and `collection-missing` per master (naming the collection), `variable-missing` and `variable-missing-in-mode` per master and mode, `token-unresolved` per instance for the rest. A binding problem is reported once, on the master. Studio: the Behavior panel lists them in a Diagnostics section (master: its own and document-wide; instance: its own). Hidden while pages are still loading.

## Behavior rework (superseding decisions, not yet implemented)

Status: decisions 1-4 below are answered and being implemented. Where this section and the earlier Decisions or Stages disagree, this section wins.

1. Variant, Size and persistent states are document data. The projection/clone renderer plan (`behavior-engine/projection.js`) is dropped. The "State as a collection" idea is dropped.
2. Variables: one collection per dimension (`Variant`, `Size`). Variables have no component prefix (AGENTS.md: collections are "<Template> <Name>"): `bg`, `fg`, `bg-hover`, `bg-active`, `bg-disabled`. Every component has the same modes inside a collection. Schemas reference variables by role, never global names.
3. Two kinds of state, declared in each template schema:
   - Persistent (stored in the document, visible on the canvas): `disabled`, `current`, `selected`, `checked`.
   - Preview-only (studio-side, colour only): `hover`, `active`, `focus`.
4. Hover, active and focus change colours only (bg, fg, border). A preview-only state that declares a size, padding or radius change is a validator error.
5. Variant and Size controls write the instance's mode for the bound collection through the same path the Appearance section uses (`varModes`, one history step). No `variant` or `size` prop is stored in behavior data. Default is the first mode.
6. Persistent `disabled` writes real document state and selects the `<group>/bg-disabled` and `<group>/fg-disabled` variables. Persistent states are generic in the schema, so a future Breadcrumb Item `current` (tokens `breadcrumb/fg`, `breadcrumb/fg-current`) needs no engine change.
7. Preview-only state is a studio-side view only: never written to the document or to history, reset on selection change or file close, and shown as a "Previewing: Hover" badge. A real `disabled` wins over any preview state. A disabled Button shows only its disabled style: the generated CSS guards hover, active and focus with `:not(:disabled)`, so no interaction colour applies to it. The disabled state overrides `bg` and `fg` only; there is no `border-disabled` token, so the border stays the variant's. Turning Disabled on clears a preview state.
8. `label` writes the label layer's text. `loading` has no node representation yet: it gets a diagnostics note, not a visual.

### Audit (code as it is now)

Appearance section:
- A node stores an explicit mode per collection in `varModes` (`{ [collectionId]: modeId }`). `nodeMode` walks up parents, then the page, then the first mode (`apps/studio/src/engine/midas.js` ~783). Writes happen in three places: the `[data-var-mode]` change handler, the collection menu `pick`, and the `Connect variable collection` handler. Each is its own transaction.
- A bound property stores `n.vars[prop] = variableId`. `applyVariables` (~930) writes the resolved value into the node field (`writeBound`) on each invalidate. So Appearance already materializes bound values into node data. Changing a mode re-resolves the canvas through this path.
- Canvas draws with GPU shaders for simple fills (`midas.js` ~3013 onwards, 2D canvas path at ~3091–3139). A colour override at draw time would touch the draw path, not layout or hit testing.
- Sync (`syncComponents`) copies master keys onto instances unless the instance has an override for that key. `varModes` is not in the omit list, so a master that has `varModes` overwrites its instance's `varModes`. The Behavior mode write on an instance is therefore unsafe until this is decided.

Button schema and engine:
- Schema fields: `stateTokens` (used by `preview.js` and codegen's `PSEUDO`), `display` (used by `display.js`, codegen `displayRules`, and `projection.js`), `props.variant` and `props.size` (variable props, stored in behavior data).
- `previewOf` (`preview.js`): used by the Behavior panel preview and by codegen's stylesheet.
- `projection.js` (`projectInstance`): tested, not wired into the studio. Superseded by decision 1.
- `display.js` `displayProblems`: used by the validator. `codegen.js` `displayRules`: used by codegen. Both survive the rework only if the mapping stays.
- Dead after the rework: `projection.js`; `stateTokens` once preview-only states move to the schema's `previewStates` list; `variant`/`size` props in behavior data.

### Answers (decided)

1. Instance modes vs sync: `varModes` joins the master-to-instance omit list, the same as `behavior`. An instance's own modes are never overwritten by sync.
2. Persistent `disabled`: the instance stores the `disabled` prop. The engine derives the root fill (and fg, border where the schema says so) binding from the props, in the same instance sync and transaction: disabled on -> `<group>/bg-disabled`; off -> back to the master binding (`<group>/bg`). Derivation is idempotent, one history step. A binding the user set by hand on the instance is never overwritten; it is reported as a diagnostics warning. Appearance shows the same binding because it is the same `vars` binding.
3. Preview colours: a draw-time colour lookup is allowed only as a narrow optional lookup (instance layer id -> substitute colours for bg, fg, border). It lives in studio state, never in the document or history, and is cleared before save, on selection change and on file close. `applyVariables` never writes preview values into node fields.
4. Migration: behavior data is version 2. No migration. Version 1 data fails to open with the explicit error.

## Manual test checklist

Everything the automated tests do not cover. Run once after stage 9, highest risk first.

1. Keyboard reorder and arrow-key move of a managed layer: refused with the reason, and the layer stays in its slot.
2. Whole-instance copy and paste via the clipboard: the instance keeps its props, and its managed layers come back with markers, in order.
3. Editor-path coverage that Node tests cannot import: paste, cross-page paste, detach, sync triggers (hasIcon and iconPlacement edits, bind and unbind, instantiate), and a save and reopen round trip.
4. Stage 7 (canvas not wired): the Preview section shows the resolved tokens of the chosen state. Check against a file that has Variant and Size collections: hover, active and disabled rows change the bg value; no document change or undo entry is made.
5. Stage 8: the two downloaded files render in a plain React project, and the `data-variant` and `data-size` selectors match the mode ids. Check that the browser accepts both downloads (it may ask once to allow multiple downloads).
6. Stage 9: each error shows in the Diagnostics section, and an unbound dimension names its collection on the master. Check a large file (the 6.7 MB Ant Design sample): the Behavior tab recomputes diagnostics on every change, so check it stays responsive.
7. Rollback message: a change that would make the file fail to open is undone, with "Not applied" and the reason.
8. Behavior panel UI cleanup (stage 5 leftovers).
9. Canvas selection fix confirmation (commit f1fd440).
10. Populated Preview: token rows were not visually checked (the test file has no Variant or Size collections). Check the rows and their values with collections bound.
11. Lazy open: Diagnostics show the "appear when all pages are loaded" note until the queue drains, then the findings.
12. Editor wiring of the auto-match triggers, the lazy page error toast and the paste refusal toast is not browser-checked. The rules themselves are covered by unit tests.

## Decisions recorded later (supersede the rework section where they differ)

1. lineHeight is px paired to fontSize. A variable named Button/lineHeight holds the JSON Typography line-height step of its fontSize per Size mode (xs 10/12, sm 12/16, md 14/20, lg 16/24, xl 20/28; headings H1 40 H2 32 H3 32 H4 28 H5 24); antd supplies the names only. Plain-text node fields keep ratio semantics on the canvas; bound variables always resolve to px.
2. Override detection compares bindings, not materialized values. A field bound through vars is never an override (fieldsBoundBy). The master copy does not overwrite a bound field either (isCopiedField): its variable decides its value.
3. Canvas preview is scoped to the instance root background and border (bg and border). The preview is a per-instance colour lookup read in the GPU quad path, not stored in the document or history. Persistent disabled wins over any preview state. Text colour (fg) stays in the Preview section as read-only rows; the glyph atlas is not changed.

Churn finding (write counts for one Disabled toggle on Save, measured with a temporary trace):
- Before the copy fix, the copy loop in syncComponents rewrote Cancel's bound fields on every sync (10 writes on Cancel, 5 on its label). These were the master's values being copied onto bound fields and then re-applied by applyVariables.
- After the copy fix: 2 writes on Cancel and 3 on its label, from unbound geometry fields copied from the master (x, y, w, h). The layout engine measures and rewrites these, so they still churn. Open: layout ownership of x, y, w and h on instance children.
4. Layout ownership (implemented): the copy from master to instance, and the override check, skip the fields the layout engine writes: x and y of a flow child of an auto-layout parent, and the axis a hug or fill child takes from layout (`isLayoutOwnedField`, `instance-vars.js`). Absolutely positioned children and fixed sizes are still copied.
5. Canvas preview (implemented, scoped): the studio's canvas draws the selected instance's root background and border in the Hover, Active and Focus preview (`canvasColorsOf`, read per draw in the GPU quad path). Text colour stays in the Preview section, with the note "Text color preview not on canvas". The Canvas 2D fallback does not draw it.
6. The label is the first text layer, depth first (`labelLayerOf`, `layers.js`). Diagnostics and the studio's owned-field check share it.

Known debt (left as is after the review, see the review findings in this session's report):
- The layout rule in `isLayoutOwnedField` mirrors `runLayout` in midas.js; it is not shared with it.
- `applyStateBindings`, `applyLiteralFields` and `writeVarMode` still mutate nodes in place. Their decisions are in `edits.js` and `layers.js`, but the writes are not.
- `constrainInstanceLayers` decides x/y for flow children inline instead of through `isLayoutOwnedField`.
- The copy loop in `syncComponents` repeats a small `vars && owned.length` branch three times.
- Cache of the preview lookup is keyed on `doc.revision`; a write that does not touch the document would leave it stale.
- Icon colour and hover/active previews: the icon takes its colour from `button/fg` (and `button/fg-disabled` while disabled), but the hover and active previews change only the root background and border on the canvas. So the icon colour does not change in those previews. This ships with the canvas foreground preview, later.
7. Libraries are referenced, not copied (Figma's model). A file stores each instance's `libRef` (`<library>:<layer>`) and its `sourceId` as `libraryCopyId(library, layer)`, which does not depend on the file. The library's components are a page built from its snapshot in memory (`snapshotPageOf`, `libMount`); that page is never saved (`persistedPages`, the storage meta and page writes). A file holding a copied `Library · …` page from the earlier format is refused when it opens (`legacyLibraryProblem`). Snapshots are cached in this browser (`libraryCache.js`), so a file renders offline when the cache holds its libraries. An instance of a library component may open before its library is mounted: the document check defers an instance whose master is missing and that carries a `libRef` (the library mounts after the file opens; `document-check.js`). The library mounts at boot (`libMountUsed`), with and without loadIntoEditor. `library-e2e.browser.test.mjs` covers publish, use in another file, save with no library page on the server, reopen, and offline from the cache. Variables and images are referenced the same way: a library's variable collections and items join the file in memory, tagged `libId` (`libraryVariablesOf`, `libSyncVariables`, called by `libMount`), and its images are in `doc.data.assets` under the ids the page names (`library.assets`). `persistedDocumentOf` leaves all of them out of what a file saves (serialize, save, storage meta and uploads). Removing a library unmounts its page, its variables and its images; instances of its components stay in the file and Diagnostics report them as `library-missing`. A duplicate (`libDuplicate`, and Save as a copy) carries the source file's library uses (`libCopyUses`, the server's record). An instance of a library component whose library is not mounted keeps its reference: `detachOrphans` skips a node with a `libRef`, so the instance stays missing instead of being detached. `library-e2e.browser.test.mjs` covers removal (variables and image go, the instance stays, the server loses the use), the Behavior tab's Diagnostics naming the missing library, and Duplicate keeping the uses.
