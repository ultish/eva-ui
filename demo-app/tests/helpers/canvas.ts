type Rgba = string;

const context = (canvas: HTMLCanvasElement) => canvas.getContext('2d')!;

/** The colour of the pixel at a CSS position, as "r,g,b,a". */
export function pixel(canvas: HTMLCanvasElement, x: number, y: number): Rgba {
  const dpr = canvas.width / canvas.clientWidth;
  return context(canvas)
    .getImageData(Math.floor(x * dpr), Math.floor(y * dpr), 1, 1)
    .data.join(',');
}

/** The colour that covers most of the canvas: its ground. */
export function ground(canvas: HTMLCanvasElement): Rgba {
  const { data } = context(canvas).getImageData(
    0,
    0,
    canvas.width,
    canvas.height,
  );
  const counts = new Map<Rgba, number>();
  for (let i = 0; i < data.length; i += 4) {
    const key = `${data[i]},${data[i + 1]},${data[i + 2]},${data[i + 3]}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1])[0]![0];
}
