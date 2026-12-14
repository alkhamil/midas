# Lag after Generate Design System: what was found and fixed (2026-12-14)

The complaint: Generate Design System was slow, and once the Design System page existed, selecting a component, opening the
Behavior tab and changing a prop there all lagged, while the Design panel felt instant. This note records how it was measured,
what each cause was, what was changed, and what is still open, so the next investigation starts from here.

## How it was measured

The test file is the one a user makes: a new blank file (Home, "New design file"), the Assets tab, Generate Design System.
The result is about 2,300 layers, 71 masters, 785 instances and 1,336 variables on the Design System page.

Pitfalls that cost hours. Read these before measuring:

- **Port 5174 can be a stale build.** The browser harness (`apps/studio/test/browser/harness.mjs`) uses `MIDAS_STUDIO_PORT`
  (default 5174), and a `vite preview` there serves `apps/studio/dist`, not the source. Run `npm run build --workspace
  @midas/studio` after every change, or point `MIDAS_STUDIO_PORT` at a `vite` dev server. Check the time of
  `apps/studio/dist/index.html` before you trust a number.
- **Waits on animation frames hang in headless Chromium.** `settle()`, `waitForFunction` with its default `raf` polling, and
  `requestAnimationFrame` sometimes never fire there. Poll with `setTimeout` inside `page.evaluate`, and click with
  `element.click()` inside the page, not with locators that wait for a stable box.
- **Headless paints with the CPU (Canvas 2D, no GPU).** One frame of a page this size takes 150 ms or more there. Measure the
  synchronous JavaScript of a handler (time around the `click()`), apart from the next frame.
- **A killed run leaves a `headless_shell.exe` alive** (under `ms-playwright`), and it slows the next run. Stop it.
- **CPU profiles.** Build without minifying (`npx vite build --minify false` in `apps/studio`) for readable function names,
  then use the CDP `Profiler` (`Profiler.start` / `stop`) around a single action. Start it only when the page is idle: five
  `setTimeout(0)` turns in a row that each return within 30 ms.
- **Pure engine functions** (`diagnoseDocument`, `behaviorProblem`, `validatePrototype`, `diagnoseSlots`) are fastest to
  time in Node. Save the document from the page (`JSON.stringify(window.midas.doc.data)`) and run `node --cpu-prof` on a
  small script that imports them.

## Causes and fixes

Times are headless on the development machine, on the file above.

| What | Cause | Fix | Before → after |
|---|---|---|---|
| Generate Design System | Each nested `transaction` (Auto Fix, one per template) ran the whole commit: full-page sync, layout, validation and a UI render | Only the outermost transaction commits (`transaction` in `midas.js`) | 11.4 s → 2.5 s |
| Behavior tab on every render | `diagnoseDocument` checked the whole file on every render. Inside it, `resolveTokens` rebuilt its variable index once per instance, and `childrenOf` filtered every layer on each call | One item index per run (`indexItems` in `tokens.js`, key separator NUL), a parent map built once, and the panel checks only the layer it shows (`diagnoseDocument(doc, { only })`, `documentFindings(n)`) | 627 ms → 6–11 ms per render |
| Prop edit from the Behavior tab | `setInstanceValueTo` commits through the full path: `syncComponents` re-synced all 785 instances of the page | The edit sets `commitOnly` (the edited instance's subtree), and `syncComponents`, `syncInstanceStructure` and `constrainInstanceLayers` visit only that | 1.1 s → 0.7 s per toggle |
| The same edit, layout | The page was laid out twice: `applyAllLayouts()` before the sync, and again in `renderInspector` because the sync moves the revision | An instance-only commit skips the pre-sync layout. It only exists to lay out masters before they are copied, and such an edit changes no master | 0.7 s → 0.5 s per toggle |
| After any edit, about 3 s busy | `requestTextFace` asks for a face for every text layer measured before it loads, and each arrival called `gfRefresh`: cache and atlas reset, full layout, inspector render. That ran hundreds of times | Arrivals are queued, and one `gfRefreshArrived` runs 50 ms after the last | about 3.4 s → 0.2 s busy |

End state: a hasIcon toggle on a Button instance takes about 0.37 s of synchronous work (it was 1.1 s), and the Behavior tab
opens in about 15 ms (it was about 170 ms).

Commits on `feat/fahmi`: `25f5ff95` (outermost commit only, findings cache), `2e3f8671` (instance-only sync, diagnostics
index), `ffd82440` (one layout per instance edit), and the commit that adds this note (findings for the shown layer only,
batched font refresh).

## Still open

- **Whole-page layout.** `doc.scene()` lays out every layer of the page, three passes at most, once per commit. It is now the
  largest part of a prop edit. A layout of only the changed subtree is the next step, and the largest and riskiest one.
- **Inspector render.** `renderInspector` rebuilds the whole panel on every commit.
- **Raster cache on a font arrival.** `gfRefreshArrived` still clears the whole raster cache. Rasters are keyed by content, and
  a face that loads keeps its family name, so text drawn with the fallback face would not be redrawn otherwise.
- **Version bumps.** The sync bumps the `version` of layers even when nothing in them changed. Whether that forces needless
  re-rasters was not measured.
- **Other commits** (Design panel edits on instances, undo, paste) still take the full page sync. Only `setInstanceValueTo`
  sets `commitOnly`.
- Every cost here grows with the page. The Design System page holds every master and demo instance, so ordinary pages are
  lighter.
