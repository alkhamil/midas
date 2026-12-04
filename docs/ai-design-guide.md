# Midas design guide for agents

Read this before the first `apply_changes`. It is served by `get_design_guide`. Edit this file to change what agents are told.

## Work in a loop

1. `get_file` and `get_page` to see the frame and its layers. Reads show `version` and `savedAt`: the last saved state.
2. `list_components` for the template ids, props and slots. `get_variables` for the variable ids.
3. `apply_changes` with a small batch (a few ops). It returns `operation.id` and `open_tabs`. With `open_tabs: 0` nothing applies until a Studio tab has the file open.
4. `get_operation` until `status` is not `pending`. `applied` gives `created` (op index to layer id) and a picture of the frame the batch touched. `rejected` gives a `reason`; fix that and send a new batch.

A batch is one undo step. Its ops run in order. If any op fails a check, the whole batch is rejected and nothing changes. A batch expires after 10 minutes if no tab applies it.

## Rules

- **Use components, not raw shapes.** If a component exists for a thing (Button, Input, Tag, Alert, Card, List, Tabs, and so on), place an instance of it with `insertInstance`. Do not draw a rectangle with a text layer that looks like one.
- **Lists and repeated rows: Plus.** A slot with `addable: true` in `list_components` takes more rows with `fillSlot`. Do not copy layers by hand.
- **Colours, spacing, radius and type come from variables.** Bind them with `bindVariable` (look up ids with `get_variables`). Never write a hex value or a pixel number as a style: `apply_changes` has no op for it.
- **No hidden layers.** Do not add a layer with `visible: false`. Do not remove a layer a template makes for you (its label, its icon slot). Set the prop that shows or hides it instead.
- **Set behaviour through props.** `setProp` takes any prop of the component (see `list_components`). For a variable prop (Size, Variant, Color), the value is a mode name from its `allowed` list, for example `"lg"`. Any other name is rejected and the reason lists the names. For a literal prop, the value has the prop's type.
- **Keep text in the text layer.** A component's label is its prop: set it with `setProp`, not by editing a text layer inside an instance.
- **Frames are for structure.** Use `addLayer` with `kind: "frame"` for a section, a card group or an auto-layout row that holds components. Use `kind: "text"` only for a heading or caption that no component already covers.

## Finding things

- Template id, props and slots: `list_components`. Each component has `templateId`, `props` (with `allowed` values and a `default`), and `slots` (each with `addable` and `addTemplate`).
- The `id` of a component entry is what `insertInstance` takes as `component_id`.
- Variables: `get_variables` gives each variable's `collection`, `type` and value per mode. A colour variable binds to a colour property; a number variable to a size property.
- Layers on the open page: `find_layers` by name or text. `get_layer` shows one layer and its children.

## The five ops

Each op is one JSON object in the `ops` array. The `id` you choose for `addLayer` must be new in the file. For `insertInstance` the id is only for later ops in the same batch; the real id comes back in `created`.

Add a frame (structure):
```json
{ "op": "addLayer", "id": "pricing-section", "kind": "frame", "name": "Pricing", "parent_id": "<frame id from get_page>", "x": 0, "y": 0, "w": 360, "h": 240 }
```

Place a component instance (`x` and `y` are its top-left corner inside `parent_id`, or on the page without a parent):
```json
{ "op": "insertInstance", "id": "cta", "component_id": "<id from list_components>", "parent_id": "pricing-section", "x": 24, "y": 24 }
```

Set a prop on an instance (a literal, or an allowed mode of a variable prop):
```json
{ "op": "setProp", "layer_id": "cta", "prop": "label", "value": "Start free" }
```

Add one row to a list or box slot (Plus). The slot id comes from `list_components`:
```json
{ "op": "fillSlot", "layer_id": "<list instance id>", "slot": "items" }
```

Move a layer (top-left inside its parent). Refused for a layer in an auto layout frame, and for a layer its instance manages:
```json
{ "op": "moveLayer", "layer_id": "<layer id>", "x": 50, "y": 60 }
```

Resize a layer. Refused for an axis bound to a variable, and for a layer its instance manages. A hugging axis becomes fixed:
```json
{ "op": "resizeLayer", "layer_id": "<layer id>", "w": 120, "h": 80 }
```

Delete a layer, and what is inside it. Refused for a layer its instance manages, and for a row of a box slot (remove that row with the Plus slot's minus in the Behavior tab):
```json
{ "op": "deleteLayer", "layer_id": "<layer id>" }
```

Bind a variable to a layer property. The `prop` is a layer property such as `fills.0` (the first fill), `stroke`, `radius`, `padH` or `padV`:
```json
{ "op": "bindVariable", "layer_id": "pricing-section", "prop": "fills.0", "variable_id": "<colour variable id>" }
```

## One batch, end to end

```json
{
  "file_id": "<file id>",
  "label": "Add a start-free call to action",
  "ops": [
    { "op": "insertInstance", "id": "cta", "component_id": "<button master id>", "parent_id": "pricing-section", "x": 24, "y": 180 },
    { "op": "setProp", "layer_id": "cta", "prop": "label", "value": "Start free" }
  ]
}
```

Then `get_operation` with the returned `operation.id`. Its `created.0` is the real id of the button. Use that id, not `cta`, in the next batch.

## Limits

- At most 50 ops per batch. Keep batches small: one section or one change at a time.
- Ids of `addLayer` must be unique in the file. A duplicate is rejected.
- A layer id must be on the page the Studio tab has open. A layer on another page is rejected.
- A variable must fit the property: a colour variable on a colour property, a number on a number. A mismatch is rejected with its reason.
- A prop or slot the component does not have is rejected. Check `list_components` first.

## Checking your work

- Read the picture from `get_operation` (the frame the batch touched). If it looks wrong, say so in the next batch's label and fix it.
- Read `get_file` for `version` and `savedAt`. The Studio saves after each applied batch; `saved: false` in the operation means it is applied in the open tab but not saved yet.
- Do not guess ids. Every id you use comes from `list_components`, `get_variables`, `find_layers`, or `created`.

## What the tools do not do yet

- No content slots filled by arbitrary components beyond what `list_components` lists as `addable` or `accepts`.
- No eval of your result against a brief: check it yourself against the picture.
