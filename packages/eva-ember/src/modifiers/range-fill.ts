import { modifier } from 'ember-modifier';

/**
 * Keeps `--eva-pct` in sync with a range input, so that the Eva track fill draws. It reads `min`, `max` and `value` from the input when it is installed and on every `input` event. To follow a value that code changes, pass the value bound to the input, as in `{{rangeFill this.value}}`: the optional argument (`number` or `string`) reruns the modifier when it changes. The fill is still computed from the input, so changing only `min` or `max` does not move it.
 */
export default modifier(
  (el: HTMLInputElement, [value]: [value?: number | string]) => {
    void value; // reading it is what reruns the modifier when it changes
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
  },
);
