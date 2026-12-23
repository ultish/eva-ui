import { EvaAreaChart, type ChartDatum, type ChartSeries } from 'eva-ember';

const data: ChartDatum[] = [
  { month: 'JAN', sync: 186, field: 80 },
  { month: 'FEB', sync: 305, field: 200 },
  { month: 'MAR', sync: 237, field: 120 },
];
const series: ChartSeries[] = [
  { key: 'sync', label: 'SYNC', tone: 'amber' },
  { key: 'field', label: 'FIELD', tone: 'red' },
];

<template>
  <EvaAreaChart
    @data={{data}}
    @xKey="month"
    @series={{series}}
    @stacked={{true}}
    @legend={{true}}
    @title="Field output"
  />
</template>
