import { EvaLineChart, type ChartDatum, type ChartSeries } from 'eva-ember';

const data: ChartDatum[] = [
  { month: 'JAN', sync: 41, field: 28 },
  { month: 'FEB', sync: 52, field: 34 },
  { month: 'MAR', sync: 63, field: 44 },
];
const series: ChartSeries[] = [
  { key: 'sync', label: 'SYNC', tone: 'amber' },
  { key: 'field', label: 'FIELD', tone: 'mint' },
];
const status = [{ label: 'UNIT', value: 'KESTREL-04' }];

<template>
  <EvaLineChart
    @data={{data}}
    @xKey="month"
    @series={{series}}
    @status={{status}}
    @dots={{true}}
    @legend={{true}}
    @title="Sync ratio"
  />
</template>
