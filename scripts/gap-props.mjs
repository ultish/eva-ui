// The properties whose reference/demo differences `pnpm check:styles --update` prints, and
// that `node scripts/check-gaps.mjs` holds against docs/COVERAGE.md.
export const GAP_PROPS = new Set([
  'backgroundColor', 'color', 'borderTopColor', 'borderTopWidth', 'borderRadius',
  'fontSize', 'fontWeight', 'fontFamily', 'letterSpacing', 'textTransform',
  'opacity', 'boxShadow', 'paddingTop', 'paddingRight', 'paddingBottom',
  'paddingLeft', 'minHeight', 'lineHeight', 'focus', 'transitionProperty', 'transitionDuration',
  'cursor', 'whiteSpace', 'rowGap', 'columnGap', 'userSelect',
]);
// Per-part extras and the press reading are gaps too.
export const EXTRA = new Set([
  'width', 'height', 'minWidth', 'display', 'touchAction', 'transform', 'backgroundImage', 'boxHeight', 'webkitTapHighlightColor', 'press', 'pressReduced',
  // the instruments: positioning, grid, animation, SVG paint and masks
  'position', 'inset', 'zIndex', 'overflow', 'containerType', 'gridAutoFlow', 'gridAutoColumns', 'gridTemplateRows', 'gridTemplateColumns', 'gridRow', 'alignItems',
  'alignSelf', 'justifyContent', 'flexDirection', 'pointerEvents', 'animationName', 'animationDuration', 'animationTimingFunction',
  'animationIterationCount', 'animationDelay', 'animationFillMode', 'animationDirection', 'fill', 'mixBlendMode', 'maskImage',
  'maskSize', 'maskPosition', 'maskRepeat', 'clipPath', 'aspectRatio', 'overscrollBehaviorX', 'scrollbarWidth', 'scrollbarColor',
  'transformOrigin', 'textAlign', 'filter', 'marginTop', 'marginBottom', 'marginLeft', 'marginRight', 'backgroundSize', 'backgroundPosition',
  'maxWidth',
  'outlineColor', 'fontStretch', 'textShadow', 'writingMode', 'flexGrow', 'flexShrink', 'flexWrap', 'verticalAlign', 'strokeWidth', 'stroke',
  'content', 'overflowX', 'overflowY', 'left', 'top', 'bottom', 'appearance', 'transitionTimingFunction', 'transition',
]);
