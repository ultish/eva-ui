import { EvaFlow, EVA_FLOW_SAMPLE, EVA_FLOW_SAMPLE_FIT } from 'eva-ember-flow';

<template>
  <EvaFlow
    @graph={{EVA_FLOW_SAMPLE}}
    @fitViewOptions={{EVA_FLOW_SAMPLE_FIT}}
    @height={{420}}
  />
</template>
