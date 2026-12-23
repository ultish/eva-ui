<template>
  <div class="grid gap-2">
    <progress
      class="progress w-full"
      value="60"
      max="100"
      aria-label="Charge"
    ></progress>
    <progress
      class="progress progress-success w-full"
      value="30"
      max="100"
      aria-label="Nominal"
    ></progress>
    <progress
      class="progress progress-error w-full"
      value="85"
      max="100"
      aria-label="Critical"
    ></progress>
    <progress
      class="progress progress-grey progress-sm w-full"
      value="45"
      max="100"
      aria-label="Small"
    ></progress>
    <progress
      class="progress progress-lg w-full"
      value="62"
      max="100"
      aria-label="Large"
    ></progress>
  </div>
</template>
