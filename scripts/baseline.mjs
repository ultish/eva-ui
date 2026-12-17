// The saved side of a comparison, and which differences from it are expected.
//
// expected.json is a list of { why, lines }, each line "<section> | <line>" as
// styles.txt and cards.txt show it, without the leading `!`.
import { readFile, writeFile } from 'node:fs/promises';

export async function readJson(file) {
  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

export const writeJson = (file, value) =>
  writeFile(file, `${JSON.stringify(value, null, 1)}\n`);

/** Every `!` line of a report, named by its section. */
function differences(text) {
  let section = '';
  return text.split('\n').flatMap((line, index) => {
    // a chart's heading also counts its differences, which is no part of its name
    if (line.startsWith('## ')) section = line.slice(3).split(': ')[0];
    if (!line.startsWith('! ')) return [];
    return [{ index, name: `${section} | ${line.slice(2)}` }];
  });
}

// Sizes come from text, so they may move by a pixel between runs and machines.
const SIZE = / \| (card\d+ .* )?(width|height|box|margin(-left)?): live=/;
const NUMBER = /-?\d+(\.\d+)?/g;

/** The same difference: the same text, sizes within a pixel. */
function matches(recorded, found) {
  if (recorded === found) return true;
  if (!SIZE.test(recorded)) return false;
  const [a, b] = [recorded, found].map((line) => {
    const at = line.indexOf(': live=');
    return [line.slice(0, at), line.slice(at)];
  });
  if (a[0] !== b[0] || a[1].replace(NUMBER, '#') !== b[1].replace(NUMBER, '#')) {
    return false;
  }
  const other = b[1].match(NUMBER) ?? [];
  return (a[1].match(NUMBER) ?? []).every((n, i) => Math.abs(n - other[i]) <= 1);
}

/**
 * Splits the reports' differences into expected and unexpected. Expected lines
 * are marked `~` in the returned texts and unexpected ones stay `!`.
 */
export function judge(texts, expected) {
  const left = expected.flatMap((group) => group.lines);
  const unexpected = [];
  let count = 0;
  const marked = {};
  for (const [report, text] of Object.entries(texts)) {
    const lines = text.split('\n');
    for (const { index, name } of differences(text)) {
      const at = left.findIndex((recorded) => matches(recorded, name));
      if (at < 0) {
        unexpected.push(`! ${name}`);
        continue;
      }
      left.splice(at, 1);
      count++;
      lines[index] = `~${lines[index].slice(1)}`;
    }
    marked[report] = lines.join('\n');
  }
  return { texts: marked, unexpected, expected: count, gone: left.length };
}

/** Adds what is now unexpected to expected.json, to be given a reason by hand. */
export async function acceptLines(file, expected, texts) {
  const lines = judge(texts, expected).unexpected.map((line) => line.slice(2));
  if (lines.length) {
    await writeJson(file, [...expected, { why: 'not yet reviewed', lines }]);
  }
}
