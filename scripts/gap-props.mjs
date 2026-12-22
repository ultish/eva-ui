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
  'position', 'inset', 'zIndex', 'overflow', 'containerType', 'gridTemplateRows', 'gridTemplateColumns', 'gridRow', 'gridAutoFlow', 'gridAutoColumns', 'alignItems',
  'alignSelf', 'justifyContent', 'flexDirection', 'pointerEvents', 'animationName', 'animationDuration', 'animationTimingFunction',
  'animationIterationCount', 'animationDelay', 'animationFillMode', 'animationDirection', 'fill', 'mixBlendMode', 'maskImage',
  'maskSize', 'maskPosition', 'maskRepeat', 'clipPath', 'aspectRatio', 'overscrollBehaviorX', 'scrollbarWidth', 'scrollbarColor',
  'transformOrigin', 'textAlign', 'filter', 'marginTop', 'marginBottom', 'marginLeft', 'marginRight', 'backgroundSize', 'backgroundPosition',
  'maxWidth', 'fontStyle', 'fontVariantNumeric', 'borderTopStyle', 'borderBottomColor',
  'borderBottomStyle', 'borderBottomWidth', 'borderLeftColor', 'borderLeftStyle', 'borderLeftWidth',
  'gridColumn', 'textOverflow', 'strokeLinejoin', 'strokeLinecap',
  'outlineColor', 'fontStretch', 'textShadow', 'writingMode', 'flexGrow', 'flexShrink', 'flexWrap', 'verticalAlign', 'strokeWidth', 'stroke',
  'bottom', 'right', 'borderRightWidth', 'borderRightColor', 'strokeDasharray', 'strokeDashoffset', 'textDecorationLine',
  'textDecorationThickness', 'textUnderlineOffset',
  // the charts: SVG gradient stops, rect entry and settle, list markers
  'fillOpacity', 'stopColor', 'transformBox', 'transitionDelay', 'listStyleType',
  'content', 'overflowX', 'overflowY', 'left', 'top', 'appearance', 'transitionTimingFunction', 'transition',
]);

export function reportsGap(component, prop) {
  return component === 'topo-map' || GAP_PROPS.has(prop) || EXTRA.has(prop) ||
    prop.startsWith('reduced.') || prop.startsWith('hover.') || prop.startsWith('focused.') || prop.startsWith('attr.');
}
