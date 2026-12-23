<template>
  <div class="grid max-w-xl gap-4">
    <div class="alert alert-success" role="status">
      <div>
        <div class="eva-alert-head">
          <span class="eva-jp">通常待機</span>
          <span class="eva-alert-title">Umbilical nominal</span>
        </div>
        <p>Main supply synchronized.</p>
      </div>
    </div>
    <div class="alert alert-warning" role="alert">
      <div>
        <div class="eva-alert-head"><span class="eva-alert-title">Pattern blue
            detected</span></div>
        <p>Entity approaching Sector 07.</p>
      </div>
    </div>
    <div class="alert alert-error" role="alert">
      <div>
        <div class="eva-alert-head"><span class="eva-alert-title">Internal
            battery only</span></div>
        <p>Umbilical conduit severed.</p>
      </div>
    </div>
  </div>
</template>
