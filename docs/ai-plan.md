# AI design generation: investigation (2026-12-04)

Investigation only. No code changed. Every claim below is from the code at the paths given.

## 1. Where a document lives, and how a link resolves

- **Server only (Postgres + object storage).** The file row is `designFiles` (meta: name, variables, page list, behavior data); each page is `designFilePages` with its own `version`; assets go to object storage (`apps/server/src/lib/s3.ts`). Routes: `apps/server/src/routes/files.ts` (`PUT /api/files/:id` l.110, `PUT /api/files/:id/pages/:pageId` l.279, assets l.328).
- **Tauri desktop** only hosts the Studio window and tabs (`apps/studio/src/desktop/bridge.js`); it stores no document.
- **Link:** `/file/<id>?page=<pageId>&node-id=<id>` (`apps/studio/src/engine/midas.js` l.3811). `<id>` is the server file id (UUID). The MCP `list_files` tool returns the same id.
- Access: `findFile` (`files.ts` l.33) applies workspace, folder and grant checks. Viewers can change only `opened`, `starred`, `hiddenRecent` (`files.ts` l.161).

## 2. Live sync

- **No push channel.** Grep finds no WebSocket, SSE, or polling in `apps/server` or `apps/studio` (the only `setInterval` is in the desktop bridge, unrelated).
- **Save is optimistic.** Studio saves with `baseVersion` (`apps/studio/src/storage.js` l.198–221). The server returns 409 when the version moved (`files.ts` l.139).
- **What happens today when the server copy changes while Studio has it open:** nothing shows until Studio's next save. Then `save()` (`midas.js` l.9305) hits 409 and `resolveConflict()` (l.9378) asks "Reload the latest version?". Reload loads the server copy and drops the open tab's unsaved edits. Until then, the tab keeps showing its own copy.

## 3. The mutation layer

- **The document model is browser code.** `class DocumentModel` (`midas.js` l.7342, `add`/`touch`/`remove`, indexes) and `class History` (l.7711) are inside the 22k-line `midas.js`. They are not in `packages/builder-core`. Server code cannot import them.
- **Commands are browser functions.** Create layer, set props, insert instance, fill slot, bind variable: `instantiate` (l.12609), `setInstanceValueTo` (l.11613), `seedSlot` (l.11194, Plus), `bindVariable` (l.1281), `createFromPanel`/Generate Design System (`generateDesignSystem`, l.21923). Their sync steps (`syncInstance`, `syncSeparators`, `syncCount`, `syncBetween`) are also in `midas.js`.
- **What is pure in builder-core and reusable on the server:** the plans and checks: `planInstanceEdit` (`behavior-engine/instance-edit.js`), `instanceOf` and `applyTemplateToFrame` (`template-master.js`), `diagnoseDocument`, `assertBehaviorData` and `behaviorProblem` (`document-check.js`), `validateTemplateSchema`, `codegen` (`generateComponent`).
- **Undo granularity:** `transaction(label, fn)` (`midas.js` l.9801) takes one undo snapshot per outermost call (`history.begin`, `history.commit`). Nested calls join it. A failing backstop rolls back the whole transaction (`history.cancel`, `rolledBackForBehavior` l.9760), and the result is one undo step, or none.
- **Commit path:** `changed({ commit: true })` (l.9676) runs the backstop, then `saveSoon()` marks the file dirty and PUTs it. So one transaction = one saved version.

## 4. The eight MCP tools (`apps/server/src/routes/mcp.ts`)

Tools: `list_files`, `list_folders`, `get_file`, `get_page`, `get_layer`, `find_layers`, `list_components`, `get_variables` (defined from l.74; `tools/list` l.229 marks every tool `readOnlyHint: true`).

- **Reads stay as they are.** They read the server copy, which lags until Studio saves. Results must say "as last saved" (a `savedAt` or `version` field).
- **Auth:** `/mcp` is exempt from session cookies (`app.ts` l.42) and uses the bearer token (`routes/tokens.ts`, hashed `mdt_…`). The token acts as its owner, so role and file access apply (`auth.ts`: roles `admin | editor | viewer`, l.10).
- **Writes need:** `editor` or `admin` role (viewers are refused as `files.ts` l.161 does), `findFile` access, and a token that allows writes. Tokens have no scope field today, so a write scope is a new column.
- **Change needed:** `docs/mcp.md` says "semua read-only" and the annotations say `readOnlyHint`. Both change only when a write tool exists. No existing tool changes its behaviour.

## 5. Screenshots

- **Only in a browser.** No server-side renderer or screenshot code exists in `apps/server` or `packages/builder-core`. `playwright` is a devDependency of the studio (`apps/studio/package.json` l.26) and is used only by the browser tests (`apps/studio/test/browser/harness.mjs`).
- **Cheapest route for an agent to see its result:** the open Studio tab renders the frame itself. `makeThumb()` (`midas.js` l.3968) already draws the first frame of a page to an image. A PNG of a frame, or a Play screenshot, is the same canvas path. The tab uploads it to the server with the ack (see option A).
- **Headless fallback:** `react-dom/server` on the generated JSX gives HTML (no pixels). Pixels need headless Chromium (Playwright), which runs only where the browser test harness runs.

## 6. Proposal: the smallest write path

Principle: one executor, the one that already has undo, the backstop, and the file open. That is the Studio tab, not the server.

**Option A (recommended): queued batches, applied by the open Studio tab.**
1. `POST /api/files/:id/ops` (editor or admin only, `findFile` check). Body: `{ label, ops: [...] }`, where each op is a declarative command (`addLayer`, `setProp`, `insertInstance`, `fillSlot`, `bindVariable`). Stores a row in a new table `file_ops` (id, fileId, batch JSON, status, reason, createdBy, createdAt). Returns `{ opId }`.
2. A push channel, `GET /api/files/:id/ops/stream` (SSE, one per open file). The server sends new batches. A small in-process emitter is enough for a single server instance. Reconnect with `Last-Event-ID`.
3. Studio (`midas.js`): on a batch, if `!conflictOpen` and no save in flight, run one `transaction('Agent: ' + label, () => applyOps(batch))`. `applyOps` maps each op to the existing command (`instantiate`, `setInstanceValueTo`, `seedSlot`, `bindVariable`) and then calls the existing sync. If the backstop rolls the transaction back, the reason is returned. Otherwise `saveSoon()` saves the new version.
4. Ack: `POST /api/file-ops/:opId/ack` with `{ status: 'applied' | 'rejected', reason, version, screenshot? }`. The MCP tool `get_operation` reads it.
5. MCP: one write tool `apply_changes` (editor, file access, label, ops). A rejected batch is undone whole (one step in history, none in the file).
- Gains: one undo step per agent call; validation and backstop unchanged; the in-app chat panel uses the same batch endpoint later.
- Costs: needs an open Studio tab for that file (batches wait otherwise, and expire after a time limit); the SSE route and the `file_ops` table are new; `applyOps` is new browser code, which must be tested in the browser harness, because `midas.js` has no unit test.

**Option B: server executor.** Move `DocumentModel`, `History`, and every sync and command out of `midas.js` into builder-core, run them on the server, and write versions through `PUT /api/files/:id`. Gains: works with no tab open. Costs: a large move (about 400 lines of model plus the sync functions, all of which read `doc` and UI state); two writers (server and tab) need the same conflict rule (409 and reload); undo lives on the server, not in the tab. Not recommended for the first step.

**Recommendation:** Option A, with the ops limited to the five commands above. Screenshots come from the open tab (`makeThumb` path) and are attached to the ack.

## 7. Open questions for the user

1. Is a Studio tab open for the file an acceptable requirement for an agent write (Option A), or must it work with no tab open (Option B)?
2. Should batches expire (suggest 10 minutes) or wait?
3. Which file-level rule applies when the user edits a layer the agent is also changing (last write wins, or the batch is rejected)?

## Status (2026-12-04): option A, first slice built

Committed as ab961d2.

- **Server.** Migration `0009_file_ops` (table `file_ops`; `api_tokens.scope`, default `read`). `POST /api/files/:id/ops` (editor or admin, file access), `GET /api/files/:id/ops/stream` (SSE; a batch goes to one open tab at a time, and goes back to the pool when that tab closes), `POST /api/file-ops/:opId/ack` (only a pending batch takes an ack). MCP `apply_changes` (write token only, `readOnlyHint` false) and `get_operation`. Reads carry `version` and `savedAt`. Logic in `apps/server/src/lib/file-ops.ts`.
- **Studio.** `applyAgentOps` in midas.js runs the five ops through the existing commands (`instantiate`, `setInstanceValueTo`, `addSlotInstance` = Plus, `bindVariableOn`, a new layer). One `transaction('Agent: …')`. A failed op or a backstop rollback rejects the whole batch and leaves no history entry. A batch waits while a drag, a save, a conflict dialog or a lazy page load is in progress.
- **Tests.** Server: `apps/server/test/ops.test.ts` (auth, scope, expiry, ack, live stream). Browser: `agent-ops.browser.test.mjs` (all five ops through MCP, live update, one undo, a rejected batch changes nothing). Studio unit failures stay at the 8 that were already failing.

## Status (2026-12-04): slice 2, committed

Committed after ab961d2 (a commit cannot name its own hash; `git log` has it). Slice 1 is ab961d2.

- **Result fields.** Ack and `get_operation` carry `created` (op index → the real id: addLayer's own id, insertInstance's root, fillSlot's new row), `saved` (false when the save failed after the batch applied; the version is then the last saved one), and `image`. Migration `0010_file_ops_result`.
- **Picture.** After an applied batch the tab renders the top-level frame the batch touched (`touchedFrameShot`, at most 1200px on the long side, PNG). It goes up with the ack, is stored under `file-ops/<id>.png` (2 MB cap; a non-PNG or oversized picture is dropped and the ack still succeeds). `get_operation` returns it as MCP image content.
- **Guide.** `get_design_guide` serves `docs/ai-design-guide.md`, read at each call.
- **list_components.** Each master gives `templateId`, `props` (variable props with their modes, literal props with their options and default) and `slots` (`addable`, `addTemplate`), from `TEMPLATES` and `slotListOf` at the sample props.
- **Token screen.** Create has an Access choice (Read only by default, Read and write with a warning); the list shows each token's access.
- **Closed before the commit.** `setProp` on a variable prop (Size, Variant) sets the instance's Appearance mode by name (`setBehaviorMode`); an unknown name is refused with the names it has. `insertInstance` x and y are the top-left in the parent. `list_components` includes the file's Custom templates. The agent's own picture is checked for structure (at least 10% of its pixels differ from its main colour) and kept in the test artifacts.

Open:

- Routing is in memory: one server process only.
- No chat panel, no eval prompts.

## Slice 3: move, resize and delete ops (built)

Scope: three ops for `apply_changes`, nothing else. They let an agent correct a batch it made without undoing the whole thing.

- `moveLayer` `{ layer_id, x, y }`: top-left in the parent, as `insertInstance`. Refused for a child of an auto-layout frame (the layout owns its position) and for a managed layer.
- `resizeLayer` `{ layer_id, w, h }`: refused for an axis bound to a variable (`fixBoundAxes`) and for a managed layer.
- `deleteLayer` `{ layer_id }`: refused for a managed layer, a layer a box slot holds as an instance (`refusedBoxItem`), and a layer that is a template part.

Each maps to the command a click runs (the existing move, resize and delete commands), in the same batch transaction, with the same backstop. Ids come from `created` or `find_layers`.

Guide: add the three ops with one example each, and the refusals.

Tests: server unit tests for the schema (bad values, missing ids). Browser test in `agent-ops.browser.test.mjs`: move and resize a layer the agent made, delete one, undo each batch, and a refused op (a managed layer) rejects the batch with nothing changed.

Decided: an instance the agent placed can be deleted, and an unbound axis of an instance can be resized (the user, 2026-12-04). A child of a plain frame can be moved, as on the canvas (the one open question, decided the same way). Built: the three ops, the refusals above, and the guide entries.

Committed after 7525444 (slice 2). Tests: `ops.test.ts` (the schema takes the ops and refuses bad values); `agent-ops.browser.test.mjs`: a move, resize and delete test (one undo, a refused resize on a managed label), and a gap test: a bound Tag height is refused, a List row delete is refused, and a resized auto-width text keeps its width after a layout pass and a reload. The gap test found that agent-made text was not auto-width; `addLayer` text now is, as the Text tool makes it.

## Save retry: a batch saved later (built, 2026-12-04)

Current: the tab applies a batch, saves, and acks `applied` with `saved` set from the tab's dirty flag. If the save fails (server down, a 5xx), the tab retries on its own (`retryTimer`, 5 s), and the operation keeps `saved: false` with nothing ever changing it. An agent that reads `get_operation` later still sees `saved: false`. A conflict opens the conflict dialog, outside this spec.

Desired: when a later save of the file succeeds, the tab tells the server each batch it had acked unsaved, with the saved version, and `get_operation` then shows `saved: true` and that version.

`saved: false` triggers nothing by itself: the agent reads it in `get_operation` and waits (or reads again). It is not a failure.

Server: `POST /api/file-ops/:opId/saved` with `{ version }`, editor or admin with file access. It sets `saved` true and the version on an applied batch whose `saved` is not true; otherwise 409. A pending or rejected batch is refused.

Studio: after a successful save, each unsaved batch of that file gets the call. The list lives in memory and is per file: a file switch keeps the other file's entries.

Limits: a batch dropped by "Reload the latest version" in the conflict dialog stays `saved: false` for good, because its edits are gone. A batch kept in a copy stays `saved: false` on the original file. The list is in tab memory: a reload before a retry succeeds loses the batch's edits (as any unsaved edit), and the batch stays `saved: false`. A retry that lands in the same moment as the batch's own ack is not marked (the server answers 409 for it); the next save does not retry it.

Tests: server (the route: applied and unsaved accepted, a second call 409, pending 409, a foreign file 404). Browser: the first meta save of the file fails (Playwright route, 500); a batch is applied; `get_operation` shows `saved: false`; after the retry it shows `saved: true` with a newer version.

## Status (2026-12-04): committed through a2e429c

Committed: slice 1 `ab961d2` (queued batches, the tab applies them), slice 2 `7525444` (created ids, the saved flag, the frame picture, the guide, list_components fields and Custom templates), slice 3 `8c0f73a` (moveLayer, resizeLayer, deleteLayer), save retry `a2e429c` (a batch acked unsaved is marked saved by the next save, at the file's own version).

Open:

- Routing is in memory: one server process only. The first open tab takes every batch; there is no sharing across tabs.
- An unsaved batch is lost on reload. Its edits were never saved, so reloading drops them; the operation stays `saved: false`. The same holds when "Reload the latest version" is picked in the conflict dialog. A batch kept as a copy stays `saved: false` on the original.
- A save that lands in the same moment as a batch's own ack is not marked (the server answers 409), and nothing retries it.
- The picture covers only the first top-level frame a batch touched.
- Flaky browser test: in `agent-ops.browser.test.mjs`, the first test failed once on undo (a Tag master's width differed by about 2px) and passed on rerun. Not investigated; likely the undo re-measures text before the font is ready.
- Not built, by decision: an in-app chat panel and eval prompts.

## Status (2026-12-04): committed through 03719d8

Commits since 865fa3c: text measured once its web face has loaded (`c13b51c`), a saved mark retried once with the file version it is answered with (`0cfdd8d`), a picture for every top-level frame a batch touches, up to three (`03719d8`).

Open:

- Routing is in memory: one server process only. The first open tab takes every batch; there is no sharing across tabs.
- An unsaved batch is lost on reload. Its edits were never saved, so reloading drops them; the operation stays `saved: false`. The same holds when "Reload the latest version" is picked in the conflict dialog. A batch kept as a copy stays `saved: false` on the original.
- A save that lands between a batch's own ack and its saved call is retried once. A second such change in the same moment is not retried.
- Browser harness flake (open, 2026-12-07): `agent-ops.browser.test.mjs` failed in 3 of 60 runs before the ack change. Bounded and tested: the save requests (kv write, index PATCH, metadata PUT abort after 15 s, `SAVE_TIMEOUT_MS`; `agent-save-timeout.browser.test.mjs`), the thumbnail render (gives up after 10 s, `THUMB_TIMEOUT_MS`), and the batch ack (10 s timeout, three retries with backoff in `ackFileOp`; an ack that still fails is sent again every 10 s; the server answers an exact repeat with the stored result; `agent-ack-retry.browser.test.mjs`). A traced run of 40 with all three bounds in place was clean: 40 of 40, no late ack and no failed render, which is not proof at a 5 percent rate (about a 13 percent chance of 40 clean by luck). Still open, cause not proven: a batch once stayed `pending` (two runs in the first test), and a batch once landed with no picture (1 run in the loops; again in a full agent-ops run after the ack review fixes, `images` 0). Known flake: the picture is missing (`frameShot` returns null: a render that times out, or a frame not yet laid out; not separated by trace). Not fixed: no proof of the cause. Also open: a batch whose ack is still queued in memory when its tab reloads may be applied again by the reloaded tab (the server gives unheld pending batches to the next stream). Not reproduced: undo history at 0 after a batch landed (1 run, earlier).
- Pictures are rendered in the open tab only; a batch whose tab is closed before the ack gets no pictures.
- Not built, by decision: an in-app chat panel and eval prompts.

## Status (2026-12-07): ack and save bounds committed; next is Fase 1

Commits: `4373995` (save requests bounded at 15 s, tests: a hung kv write does not stop the import, a hung save acks unsaved then saved), `e624033` (render bounded at 10 s, test: a hung render gives no picture and the next batch applies), `8e32f93` (ack sent with a 10 s timeout and three retries; an unsent ack is re-sent every 10 s from memory; the server answers an exact repeat with the stored result, a different result is still 409), `8b22568` (review fixes: a batch is marked saved only after its ack reached the server; a 4xx ack is shown once and dropped; one queue helper; `shortcut:` comment and an AGENTS.md line).

Checks at `8b22568`: Studio unit tests 362 of 370 (8 failures, the baseline); server suite 54 of 54; server typecheck clean; ack, save-timeout and picture-timeout browser tests pass.

Loops: 40 sequential runs of the first agent-ops test with traces (after the save and render bounds, before the review fixes) passed 40 of 40, with no pending batch, no late ack and no failed render. Before the bounds, 3 of 60 runs failed (2 stuck pending, 1 with no picture). 40 clean runs at a 5 percent rate happen by chance about 13 percent of the time, so this is not proof.

Open (cause not proven):

- A batch stayed `pending` in 2 earlier runs. Its ack path is now bounded and retried, but no run has shown whether that was the cause.
- A batch landed with no picture: `frameShot` returns null when the render times out or the frame is not laid out yet. Seen in one loop run and once in a full agent-ops run after the review fixes. Not separated by trace; no fix made.
- Reload redelivery: an ack still queued in memory when its tab reloads leaves the batch pending on the server, and the server gives unheld pending batches to the next stream. The reloaded tab may apply the batch again. Not verified in a browser.
- Undo history at 0 after a batch landed (1 run, earlier): not reproduced; the only code that clears the history is `loadIntoEditor`.
- Two `ui-craft-detect` hook findings on `storage.js` and `midas.js` (aria, z-index, placeholders) are on code this work did not touch; treated as false positives.

Next: Fase 1 of `docs/roadmap.md` (component schema, templates and behavior), gap list in `docs/fase-1-gaps.md`. Read `docs/behavior-spec.md` Status before starting.
