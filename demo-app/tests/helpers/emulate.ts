// The test browser cannot take a phone's width or a touch pointer, so switch
// the matching media blocks of the real stylesheet on and read the cascade.
export default function emulate(condition: string): () => void {
  const matches: CSSMediaRule[] = [];
  const walk = (rules: CSSRuleList) => {
    for (const rule of rules) {
      if (rule instanceof CSSMediaRule && rule.conditionText === condition) {
        matches.push(rule);
      }
      if ('cssRules' in rule) walk((rule as CSSGroupingRule).cssRules);
    }
  };
  for (const sheet of document.styleSheets) walk(sheet.cssRules);
  for (const rule of matches) rule.media.mediaText = 'all';
  return () => {
    for (const rule of matches) rule.media.mediaText = condition;
  };
}
