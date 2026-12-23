import { EvaField } from 'eva-ember';

<template>
  <EvaField @label="Bridge operator log" as |field|>
    <textarea id={{field.id}} class="textarea w-full" rows="3"></textarea>
  </EvaField>
</template>
