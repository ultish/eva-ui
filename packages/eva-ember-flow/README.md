# eva-ember-flow

Logic Flow for Ember: the Evangelion program-logic screen, a pannable and zoomable graph whose breaches travel along the links. Ported from [EVA-UI](https://www.ff.bio/ui/evangelion)'s [Logic Flow](https://www.ff.bio/ui/evangelion/components/flow) (MIT), built on `@xyflow/system`.

## Install

Not published to a registry yet. Build a tarball in a checkout of this repo, then add it to your app:

```sh
pnpm install
cd packages/eva-ember-flow && pnpm pack --pack-destination /tmp
cd /path/to/your-app && pnpm add /tmp/eva-ember-flow-0.0.1.tgz
```

## Setup

Needs Ember 6 or later. Styled by `eva-daisyui`: install it and import it after Tailwind and daisyUI. No xyflow stylesheet is needed.

```css
@import "tailwindcss";

@plugin "daisyui";

@import "eva-daisyui";
```

```gts
import { EvaFlow, EVA_FLOW_SAMPLE, EVA_FLOW_SAMPLE_FIT } from 'eva-ember-flow';

<template>
  <EvaFlow @graph={{EVA_FLOW_SAMPLE}} @fitViewOptions={{EVA_FLOW_SAMPLE_FIT}} />
</template>
```

`EvaFlowIntrusion` drives a breach that spreads through a graph.

[Logic Flow](docs/flow.md) gives every argument, type and the breach driver.

## Original source

- Component page: <https://www.ff.bio/ui/evangelion/components/flow>
- React source: [`eva-flow.json`](https://www.ff.bio/r/eva-flow.json) in EVA-UI's shadcn registry. This repo keeps a copy in [`reference/evangelion-react/flow.tsx`](https://github.com/ultish/eva-ui/blob/main/reference/evangelion-react/flow.tsx).

MIT. See `LICENSE`.
