// Topo Map's body parts in every tone. The live examples never render most of
// them, so the same markup is put into the first map on each side and compared.
const TONES = ['amber', 'red', 'blue', 'yellow', 'mint'];

const callout = (tone) => `
  <div class="eu-tm-callout" data-tone="${tone}" style="position: static">
    <div class="eu-tm-callout-head"><span class="eu-tm-callout-name">NAME</span><span class="eu-tm-callout-tag">PINNED</span></div>
    <div class="eu-tm-callout-meta">GRID +0.10, +0.20</div>
    <div class="eu-tm-callout-detail">detail</div>
  </div>`;
const readout = (tone) => `
  <div class="eu-tm-readout-row" data-tone="${tone}">
    <span class="eu-tm-readout-k">KEY</span><span class="eu-tm-readout-v">0.94</span>
    <span class="eu-tm-readout-bar"><i style="width: 50%"></i></span>
  </div>`;

const MARKUP = `
  ${TONES.map(callout).join('')}
  <div class="eu-tm-readouts" style="position: static">${TONES.map(readout).join('')}</div>
  <div class="eu-tm-ruler" style="position: static; height: 80px">
    <div class="eu-tm-ruler-tick"><span class="eu-tm-ruler-bar"></span><span class="eu-tm-ruler-val">+100M</span></div>
  </div>
  <div class="eu-tm-telemetry" style="position: static"><span>AZM 022° · ELV 38°</span></div>
  <div class="eu-tm-foot">FOOT</div>`;

const PROPS = [
  'width', 'height', 'padding', 'borderTopWidth', 'borderTopStyle', 'borderTopColor',
  'borderRightColor', 'backgroundColor', 'color', 'fontSize', 'fontWeight',
  'lineHeight', 'letterSpacing', 'textTransform', 'boxShadow',
];

/** Computed styles of every element of the fixture inside the first map in `scope`. */
export function readTopoFixture(page, scope) {
  return page.$eval(
    `${scope} .eu-tm`,
    (map, markup, props) => {
      const box = document.createElement('div');
      box.style.cssText = 'position: absolute; top: 0; left: 0; width: 320px';
      box.innerHTML = markup;
      map.append(box);
      const result = {};
      [...box.querySelectorAll('*')].forEach((el, i) => {
        const toned = el.closest('[data-tone]');
        const name = `${i} ${toned ? `${toned.dataset.tone} ` : ''}${el.getAttribute('class') ?? el.tagName}`;
        const style = getComputedStyle(el);
        result[name] = Object.fromEntries(props.map((prop) => [prop, style[prop]]));
      });
      box.remove();
      return result;
    },
    MARKUP,
    PROPS,
  );
}
