# Logic Flow

The program-logic screen: a pannable, zoomable graph whose breaches travel along the links. Package: `eva-ember-flow`.

## When to use it

Use it to show wiring between stacks of cells and listings, and a fault or intrusion spreading through it.

For a status graph without dragging use `EvaSystemMap`.

## Install and setup

From `eva-ember-flow`, styled by `eva-daisyui`. In your app's CSS:

```
@import "tailwindcss";

@plugin "daisyui";

@import "eva-daisyui";

/* relative to this CSS file */
@source "../../node_modules/eva-ember-flow/dist";
```

Set the theme on `<html>` or any container. Without it the Eva colours are not defined:

```
<html data-theme="eva-original">
```

Import it in a template:

```
import { EvaFlow, EVA_FLOW_SAMPLE, EVA_FLOW_SAMPLE_FIT } from 'eva-ember-flow';
```

No xyflow stylesheet is needed, and there are no assets to serve.

```
<EvaFlow @graph={{EVA_FLOW_SAMPLE}} @fitViewOptions={{EVA_FLOW_SAMPLE_FIT}} />
```

## Examples

### The sample graph

`EVA_FLOW_SAMPLE` and its framing, `EVA_FLOW_SAMPLE_FIT`.

```gts
import { EvaFlow, EVA_FLOW_SAMPLE, EVA_FLOW_SAMPLE_FIT } from 'eva-ember-flow';

<template>
  <EvaFlow
    @graph={{EVA_FLOW_SAMPLE}}
    @fitViewOptions={{EVA_FLOW_SAMPLE_FIT}}
    @height={{420}}
  />
</template>
```

### Your own graph and a spreading breach

`EvaFlowIntrusion` plans the spread. Pass its `breached` ids to the graph.

```gts
import Component from '@glimmer/component';
import { on } from '@ember/modifier';
import { EvaFlow, EvaFlowIntrusion, type EvaFlowGraph } from 'eva-ember-flow';

const GRAPH: EvaFlowGraph = {
  nodes: [
    {
      id: 'a',
      type: 'stack',
      name: 'CORE',
      position: { x: 0, y: 0 },
      cells: [
        { id: 'a0', label: 'read' },
        { id: 'a1', label: 'sync' },
      ],
    },
    {
      id: 'b',
      type: 'stack',
      name: 'DMA',
      position: { x: 260, y: 40 },
      cells: [{ id: 'b0' }, { id: 'b1' }],
    },
  ],
  links: [{ id: 'l1', from: 'a.a0', to: 'b.b0', weight: 2 }],
};

export default class Intrusion extends Component {
  intrusion = new EvaFlowIntrusion(GRAPH, { origin: 'a0' });

  <template>
    <button
      type="button"
      class="btn btn-sm"
      {{on "click" this.intrusion.start}}
    >
      Start</button>
    <button
      type="button"
      class="btn btn-sm"
      {{on "click" this.intrusion.purge}}
    >
      Purge</button>
    <EvaFlow
      @graph={{GRAPH}}
      @breached={{this.intrusion.breached}}
      @height={{300}}
    />
  </template>
}
```

## API

### `<EvaFlow>` arguments

- `@graph` (`EvaFlowGraph`, required): Nodes and links.
- `@breached` (`readonly string[]`, optional): Controlled breach ids. Fixed cell and listing states still apply.
- `@defaultBreached` (`readonly string[]`, optional): Initial ids when the breach set is uncontrolled.
- `@onBreachedChange` (`(ids: string[]) => void`, optional): Called with the breach ids when the user toggles a cell.
- `@edgeBreach` (`'both' | 'either' | 'source'`, optional): When a link is red: `both` ends breached (default), `either`, or the `source`.
- `@interactive` (`boolean`, optional): Drag, select, delete, zoom and toggle cells. Default true.
- `@controls` (`boolean`, optional): Zoom and fit buttons. Defaults to `@interactive`.
- `@height` (`number | string`, optional): Frame height. Default 560.
- `@fitView` (`boolean`, optional): Frame the graph at first. Default true.
- `@fitViewOptions` (`EvaFlowFitOptions`, optional): What to frame and how much room to leave.
- `@phoneFit` (`boolean`, optional): At 600px and under, frame only the leftmost stack of the fitted nodes so the type stays readable; the rest is a pan away. Default true.
- `@onInit` (`(flow: EvaFlowInstance) => void`, optional): Receives the camera after the first measurement.

Blocks: none.

`...attributes` goes to an `HTMLDivElement`: The frame of the graph.

### Class `EvaFlowIntrusion`

Drives the spread. `start()` runs it against the clock (or jumps to the end under prefers-reduced-motion), `purge()` resets to all mint. Read `breached` for the ids that have fallen so far.

```ts
new EvaFlowIntrusion(graph: EvaFlowGraph, opts?: EvaFlowIntrusionOptions)
```

- `plan` (`ReturnType<typeof planEvaFlowIntrusion>`): The ordered flips, decided at construction.
- `step` (`number`): Ticks run so far.
- `total` (`number`): Ticks in the plan.
- `running` (`boolean`): Whether it is spreading.
- `done` (`boolean`): Whether the plan has finished.
- `breached` (`string[]`): Cell ids fallen so far; pass to `@breached`.
- `start` (`() => void`): Runs from the beginning, or jumps to the end with reduced motion.
- `stop` (`() => void`): Holds at the current step.
- `purge` (`() => void`): Resets to nothing breached.
- `complete` (`() => void`): Jumps to the end.

### Exported types

#### `EvaFlowFitOptions`

What `fitView` frames.

- `padding` (`number`, optional): Fraction of the frame left empty around the fitted nodes. Default 0.06.
- `nodes` (`{ id: string; }[]`, optional): Fit only these nodes.

#### `EvaFlowInstance`

The camera, given to `onInit`.

- `zoomIn` (`void`, required): Zooms in one step.
- `zoomOut` (`void`, required): Zooms out one step.
- `fitView` (`void`, required): Frames the graph, or the nodes named.
- `getViewport` (`Viewport`, required): The current pan and zoom.

#### `EvaFlowCell`

One cell of a stack.

- `id` (`string`, required): Unique across the whole graph: it names the cell's handles and its breach state.
- `label` (`string`, optional): Mnemonic printed beside the cell. Edges leaving the right side start at the label's end.
- `state` (`EvaFlowCellState`, optional): Fixed state.

#### `EvaFlowCellState`

Logic Flow data model, geometry and seeded listing. Ported from reference/evangelion-react/flow.tsx; the rules and numbers are the reference's.

```ts
type EvaFlowCellState = "ok" | "breach";
```

#### `EvaFlowGraph`

The whole graph. Pass a new object to reset what the user changed.

- `nodes` (`EvaFlowNodeSpec[]`, required): Stacks and listings.
- `links` (`EvaFlowLink[]`, required): Lines between them.

#### `EvaFlowIntrusionOptions`

How a spread runs.

- `seed` (`number`, optional): Seed for the spread. Same seed + graph = same sequence. Default 4.
- `origin` (`string`, optional): Where it starts: a node id (the whole stack floods first) or a cell id.
- `protect` (`string[]`, optional): Node ids the spread never enters (the main stack holds in the clip).
- `interval` (`number`, optional): Milliseconds between flips inside an infected node (a cascade outward from each entry point). Default 66, two frames at 30 fps.
- `extent` (`number`, optional): Fraction of reachable cells that fall before it stops. Default 0.9.

#### `EvaFlowListingSection`

A label beside a listing.

- `at` (`number`, required): Line index the section label sits on.
- `label` (`string`, required): Underlined label.
- `rows` (`string[]`, optional): Short mnemonic rows under the label, one per line.

#### `EvaFlowTag`

A boxed address tag beside a stack.

- `at` (`number`, required): Cell index the boxed tag sits against.
- `label` (`string`, required): Text, such as A-4.

#### `EvaFlowLink`

A line between two cells or ports.

- `id` (`string`, required): Unique among links.
- `from` (`string`, required): "nodeId.cellId"
- `to` (`string`, required): "nodeId.cellId" (or "nodeId.portId" for a listing)
- `fromSide` (`"left" | "right"`, optional): Which side of the source cell the line leaves from. Default "right".
- `toSide` (`"left" | "right"`, optional): Which side of the target cell it lands on. Default "left".
- `double` (`boolean`, optional): Two parallel lines.
- `weight` (`1 | 2 | 3`, optional): 1 hairline, 2 trace, 3 trunk. Default 1.

#### `EvaFlowListingNode`

A box of generated assembly listing.

- `id` (`string`, required): Unique among nodes.
- `type` (`"listing"`, required): Marks a listing.
- `position` (`{ x: number; y: number }`, required): Top left corner in graph units.
- `title` (`string`, optional): Text on the box.
- `lines` (`number`, optional): Number of listing lines. Default 64.
- `seed` (`number`, optional): Seed for the generated listing.
- `width` (`number`, optional): Width of the box. Default 220.
- `sections` (`EvaFlowListingSection[]`, optional): Underlined section labels and their rows, to the left of the box.
- `sideWidth` (`number`, optional): Width of the column to the left of the box. 0 hides it. Default 96.
- `ports` (`{ id: string; at: number }[]`, optional): Connection points on the box's left edge, at a line index. Ids share the cell namespace.
- `state` (`EvaFlowCellState`, optional): "breach" pins the whole listing red, like the second panel on the show's screen.

#### `EvaFlowNodeSpec`

Any node.

```ts
type EvaFlowNodeSpec = EvaFlowStackNode | EvaFlowListingNode;
```

#### `EvaFlowStackNode`

A column of cells.

- `id` (`string`, required): Unique among nodes.
- `type` (`"stack"`, required): Marks a stack.
- `position` (`{ x: number; y: number }`, required): Top left corner in graph units.
- `name` (`string`, optional): Slab name under the stack ("SYNCsys").
- `namePosition` (`"top" | "bottom"`, optional): Default `bottom`.
- `size` (`"md" | "lg"`, optional): "lg" is the big main stack: taller cells and a wider column.
- `tags` (`EvaFlowTag[]`, optional): Boxed address tags in the gutter (A-4, B-4 …).
- `cells` (`EvaFlowCell[]`, required): Top to bottom.
- `banner` (`{ text: string; sub?: string[] }`, optional): A huge vertical word under the stack (MAIN) with a few lines of tiny text.
- `gutterWidth` (`number`, optional): Width of the tag column.
- `cellWidth` (`number`, optional): Width of the cells.

### Helpers

- `const EVA_FLOW_SAMPLE: EvaFlowGraph`: The graph from the show, ready to pass as `@graph`.

- `const EVA_FLOW_SAMPLE_FIT = { padding: 0.03, nodes: [{ id: "dma" }, { id: "sync" }, { id: "kr" }, { id: "qprog" }], }`: Frames the sample like the camera: MAIN and the trace panel are cropped at the edges.

## Accessibility and keyboard

- Nodes are focusable groups. Enter or Space selects one, Escape deselects, the arrow keys move a selection (with Shift in bigger steps) and Backspace removes it.
- With a pointer, drag the background to pan and use the wheel to zoom; holding Space pans from anywhere, and Shift-drag selects a box.
- Cells are switches while `@interactive` is on: Enter or Space breaches or restores one.
- The zoom and fit controls are named buttons. A move is announced to screen readers.
- With reduced motion `EvaFlowIntrusion` jumps to the end.

## Themes

- Original: mint lines, breaches in red with glow.
- Modern: hairlines, no glow.
- Mono: greys, breaches in white.

## Related

- System Map: `EvaSystemMap` for a fixed status graph.
- Connectors: The connector wall.
