import { modifier } from 'ember-modifier';

/** Keeps --eva-pct in sync with an <input type="range"> so the EVA track fill draws. */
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
