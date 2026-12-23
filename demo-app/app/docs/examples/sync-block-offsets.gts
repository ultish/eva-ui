import { EvaSyncBlock, type SyncChannel } from 'eva-ember';

const channels: SyncChannel[] = [
  { id: 'a', label: 'REPLICA 1' },
  { id: 'b', label: 'REPLICA 2' },
];
const offsets = { a: 3, b: 41 };

<template>
  <EvaSyncBlock
    @channels={{channels}}
    @offsets={{offsets}}
    @source="ORDERS DB · REPLICATION"
    @showScope={{false}}
  />
</template>
