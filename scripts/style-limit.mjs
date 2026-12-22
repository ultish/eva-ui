// How long check-styles.mjs may run before it is called stuck, in seconds.
// The limit grows with the number of components, so a new one brings its own
// time. Serial reads the three themes one after another, so it gets three times
// as long. An explicit --deadline wins.
const START = 180;
const PER_COMPONENT = 18;

export function styleCheckLimit({ components, serial, deadline }) {
  if (deadline !== undefined) return deadline;
  return (START + PER_COMPONENT * components) * (serial ? 3 : 1);
}
