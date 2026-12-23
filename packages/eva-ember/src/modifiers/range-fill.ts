import { modifier } from 'ember-modifier';

/**
 * Keeps `--eva-pct` in sync with a range input, so that the Eva track fill draws. It reads `min`, `max` and `value` when it is installed and on every `input` event; it takes no arguments.
 */
export default modifier((el: HTMLInputElement) => {
  const sync = () => {
    const min = Number(el.min || 0);
    const max = Number(el.max || 100);
    const pct =
      max === min ? 0 : ((Number(el.value) - min) / (max - min)) * 100;
    el.style.setProperty('--eva-pct', `${pct}%`);
  };
  sync();
  el.addEventListener('input', sync);
  return () => el.removeEventListener('input', sync);
});
