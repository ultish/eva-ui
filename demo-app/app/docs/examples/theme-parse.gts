import { parseTheme } from 'eva-ember';

const describe = (value: string) => parseTheme(value) ?? 'not a theme';

<template>
  <p>eva-mono: {{describe "eva-mono"}}</p>
  <p>solarized: {{describe "solarized"}}</p>
</template>
