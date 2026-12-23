# System Map

A status graph of nodes and links, after the show's three-computer decision screen. Package: `eva-ember-topo`.

## When to use it

Use it to show the state of a small system at a glance: services, hosts and pods, or the units of a fleet, and which links between them are cut.

For a pannable graph the user edits, use `EvaFlow`. For positions on terrain, use `EvaTopoMap`.

## Install and setup

From `eva-ember-topo`, styled by `eva-daisyui`. In your app's CSS:

```
@import "tailwindcss";

@plugin "daisyui";

@import "eva-daisyui";

/* relative to this CSS file */
@source "../../node_modules/eva-ember-topo/dist";
```

Set the theme on `<html>` or any container. Without it the Eva colours are not defined:

```
<html data-theme="eva-original">
```

Import it in a template:

```
import { EvaSystemMap, systemMapTriad } from 'eva-ember-topo';
```

## Examples

### Three nodes and a centre

`systemMapTriad` is one of three ready-made data sets. Selecting a node shows its file block.

```gts
import { EvaSystemMap, systemMapTriad } from 'eva-ember-topo';

const TRIAD = systemMapTriad('contact');

<template>
  <EvaSystemMap
    @nodes={{TRIAD.nodes}}
    @links={{TRIAD.links}}
    @center={{TRIAD.center}}
    @plate={{TRIAD.plate}}
    @compact={{true}}
    @ariaLabel="Decision system"
  />
</template>
```

### Your own data and a cascading failure

Nodes and links you write, spread to failure by `SystemMapCascade`. Pass `cascade.data` to the map.

```gts
import Component from '@glimmer/component';
import { on } from '@ember/modifier';
import {
  EvaSystemMap,
  SystemMapCascade,
  type EvaSystemMapData,
} from 'eva-ember-topo';

const DATA: EvaSystemMapData = {
  nodes: [
    { id: 'gw', label: 'GATEWAY', kind: 'relay', status: 'ok' },
    { id: 'api', label: 'API', status: 'ok', value: 'CPU 41%' },
    { id: 'db', label: 'DB', status: 'warn', value: '82%' },
    { id: 'queue', label: 'QUEUE', status: 'ok' },
  ],
  links: [
    { from: 'gw', to: 'api' },
    { from: 'api', to: 'db', status: 'warn' },
    { from: 'api', to: 'queue' },
  ],
  layout: 'ring',
};

export default class Cascade extends Component {
  cascade = new SystemMapCascade(() => DATA);

  willDestroy() {
    super.willDestroy();
    this.cascade.stopLoop();
  }

  <template>
    <button type="button" class="btn btn-sm" {{on "click" this.cascade.start}}>
      Fail</button>
    <button type="button" class="btn btn-sm" {{on "click" this.cascade.reset}}>
      Reset</button>
    <EvaSystemMap
      @nodes={{this.cascade.data.nodes}}
      @links={{this.cascade.data.links}}
      @layout={{this.cascade.data.layout}}
      @ariaLabel="Services"
    />
  </template>
}
```

## API

### `<EvaSystemMap>` arguments

- `@nodes` (`SystemMapNode[]`, required): The nodes.
- `@links` (`SystemMapLink[]`, optional): Bars between nodes.
- `@groups` (`EvaSystemMapData['groups']`, optional): Named clusters, for the `clusters` layout.
- `@center` (`string`, optional): id of the node drawn as the centre plate
- `@plate` (`SystemMapPlate`, optional): Corner texts: code, lines, title and result.
- `@layout` (`SystemMapLayout`, optional): `auto` (default), `triad`, `clusters` or `ring`.
- `@selected` (`string | null`, optional): controlled selected node id
- `@defaultSelected` (`string | null`, optional): Initially selected node id when `@selected` is not given.
- `@onSelect` (`(node: SystemMapNode | null) => void`, optional): Called with the node selected, or null when the selection is cleared.
- `@compact` (`boolean`, optional): shorter frame and file block, for a dashboard card
- `@animate` (`boolean`, optional): packets on the live bars and the status flicker (default true)
- `@minScale` (`number`, optional): below this many CSS px per drawing unit the map scrolls sideways instead of shrinking (default 0.62)
- `@ariaLabel` (`string`, optional): Accessible name of the map.

Blocks: none.

`...attributes` goes to an `HTMLDivElement`: The frame around the map.

### Class `SystemMapCascade`

A failure that spreads link by link from one node until the whole map is down: each node goes amber as the wave reaches it, then red `stage` ms later, and every link to a red node severs. Members of a cluster fall one after another round their hub. Pass `.data` to EvaSystemMap; `start()` and `reset()` drive it. Reduced motion jumps to the end.

```ts
new SystemMapCascade(source: () => EvaSystemMapData, opts?: SystemMapCascadeOptions)
```

- `start` (`() => void`): Starts the cascade from the beginning.
- `reset` (`() => void`): Returns to the source data.
- `stopLoop` (`() => void`): call when the owner is torn down
- `running` (`boolean`): Whether it is still spreading.
- `done` (`boolean`): Whether every reachable node has failed.
- `data` (`EvaSystemMapData`): The source data with the failures so far; pass its members to `EvaSystemMap`.

### Exported types

#### `SystemMapCascadeOptions`

Where a cascade starts and how fast it spreads.

- `origin` (`string`, optional): the node it starts at (default: the first node with kind "relay", else the first node)
- `duration` (`number`, optional): ms from start until the last node is red (default 2500)
- `stage` (`number`, optional): ms each node spends amber before it goes red (default 300)

#### `EvaSystemMapData`

A whole map, as the presets return it: pass each member as the argument of the same name.

- `nodes` (`SystemMapNode[]`, required): The nodes.
- `links` (`SystemMapLink[] | undefined`, optional): The links.
- `groups` (`SystemMapGroup[] | undefined`, optional): The groups.
- `center` (`string | undefined`, optional): id of the node drawn as the centre plate
- `plate` (`SystemMapPlate | undefined`, optional): The corner texts.
- `layout` (`SystemMapLayout | undefined`, optional): Placement. Default `auto`.

#### `SystemMapAlert`

Alert level of the `systemMapTriad` preset.

```ts
type SystemMapAlert = 'standby' | 'contact' | 'critical' | 'berserk';
```

#### `SystemMapGroup`

A named cluster of nodes, joined to it by their `group`.

- `id` (`string`, required): What nodes name in `group`.
- `label` (`string`, required): Name of the cluster.
- `code` (`string | undefined`, optional): Code printed beside the name.

#### `SystemMapLayout`

How nodes are placed: `auto` picks `triad`, `clusters` or `ring` from the data.

```ts
type SystemMapLayout = 'auto' | 'triad' | 'clusters' | 'ring';
```

#### `SystemMapLink`

A bar between two nodes.

- `from` (`string`, required): `id` of one end.
- `to` (`string`, required): `id` of the other end.
- `status` (`SystemMapStatus | undefined`, optional): "fail" severs the bar; a failed endpoint severs it too. "offline" draws no bar, only a dashed trace.
- `label` (`string | undefined`, optional): Text printed on the bar.
- `weight` (`1 | 2 | 3 | undefined`, optional): Bar thickness, 1 to 3.

#### `SystemMapNode`

One node of the map.

- `id` (`string`, required): Unique; links, `center` and `selected` use it.
- `label` (`string`, required): Name printed on the node.
- `code` (`string | undefined`, optional): printed after the label: CORTEX·2, API·7F9C
- `kind` (`string | undefined`, optional): free text: "chamber", "node", "pod", "vehicle" … Read out on select, exposed as data-kind.
- `status` (`SystemMapStatus | undefined`, optional): Colour and state word. Default `ok`.
- `verdict` (`SystemMapVerdict | undefined`, optional): Verdict plate: `approve`, `reject` or `pending`.
- `group` (`string | undefined`, optional): `id` of the group it belongs to.
- `hub` (`boolean | undefined`, optional): the group's hub in the clusters layout (default: the group's first node)
- `value` (`string | undefined`, optional): short live value printed in the slab: "62%", "CPU 41%"
- `meta` (`string[] | undefined`, optional): extra lines for the file block when the node is selected

#### `SystemMapPlate`

The corner texts of the map.

- `code` (`string`, optional): CODE : 204
- `lines` (`string[]`, optional): the file block under the code line
- `title` (`string`, optional): the large kanji title in the opposite corner, e.g. 決議
- `result` (`{ label: string; tone?: SystemMapStatus }`, optional): the boxed result beside the title

#### `SystemMapStatus`

State of a node or link.

```ts
type SystemMapStatus = 'ok' | 'warn' | 'fail' | 'offline' | 'idle';
```

#### `SystemMapVerdict`

A decision a node has given.

```ts
type SystemMapVerdict = 'approve' | 'reject' | 'pending';
```

### Helpers

- `const SYSTEM_MAP_STEP_MS = 70`: one step of the show's stepped motion, ms

- `systemMapFail(data: EvaSystemMapData, ids: readonly string[]): EvaSystemMapData`: Fail nodes: each turns "fail" (a verdict turns "reject"), and when it is a group's hub the rest of that group goes "offline". Links that touch a failed node sever on their own.

- `systemMapFleet(failed: readonly string[] = [], size?: { regions?: number; units?: number }): EvaSystemMapData`: A vehicle fleet: a ground hub in the centre, one relay per region, vehicles round their relay. Connectivity reads from the links: degraded links are amber, lost ones drop to a dashed trace. `failed` defaults to none.

- `systemMapKubernetes(failed: readonly string[] = ['node-c']): EvaSystemMapData`: A Kubernetes cluster: the control plane in the centre, four worker nodes as the group hubs, their pods round them. `failed` defaults to one worker down: its bars sever and its pods go offline.

- `systemMapTriad(alert: SystemMapAlert = 'standby', failed: readonly string[] = []): EvaSystemMapData`: The three-chamber decision screen for an alert level. Berserk: the third chamber fails and rejects. `failed` fails more chambers by id ("thalamus", "cortex", "medulla"); the result plate counts the votes.

## Accessibility and keyboard

- The map is a `group` named by `@ariaLabel`. Every node is a `button`: Tab reaches it, Enter or Space selects it and again clears it.
- A node's accessible name gives its label and status.
- With reduced motion nothing flickers or travels, and a cascade jumps to its end.
- Below `@minScale` the map scrolls sideways so the type stays readable.

## Themes

- Original: filled slabs with glow.
- Modern: hairlines and flat fills, no glow.
- Mono: greys, with alarm in white.

## Related

- Logic Flow: `EvaFlow` for a graph the user can drag.
- [Topo Map](topo-map.md): `EvaTopoMap` for terrain.
- Status plate: One state in words.
