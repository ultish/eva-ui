// Runs one task per theme: all at once by default (each task launches its own
// browser), one at a time with --serial or EVA_SERIAL=1 for a loaded machine.
// A task logs through the `log` it is given; the lines are printed in theme
// order as each theme's turn comes, so both modes print the same lines.
export const serial = process.argv.includes('--serial') || process.env.EVA_SERIAL === '1';

export async function eachTheme(themes, task) {
  const logs = themes.map(() => []);
  const flushed = { next: 0 };
  const results = new Array(themes.length);
  const done = themes.map(() => false);
  const flush = () => {
    while (flushed.next < themes.length && done[flushed.next]) {
      for (const line of logs[flushed.next]) console.log(line);
      flushed.next++;
    }
  };
  const one = async (theme, i) => {
    try {
      results[i] = await task(theme, (line) => logs[i].push(line));
    } finally {
      done[i] = true;
      flush();
    }
  };
  if (serial) {
    for (const [i, theme] of themes.entries()) await one(theme, i);
  } else {
    await Promise.all(themes.map(one));
  }
  return results;
}
