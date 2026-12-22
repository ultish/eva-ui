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

/** Says the user does or does not ask for reduced motion; returns the undo. */
export function preferReducedMotion(reduce: boolean): () => void {
  const real = window.matchMedia.bind(window);
  window.matchMedia = (query: string) => {
    const list = real(query);
    if (!query.includes('prefers-reduced-motion')) return list;
    return Object.defineProperty(list, 'matches', { get: () => reduce });
  };
  return () => (window.matchMedia = real);
}

/** Whether the picture changes: watched for up to 4s, so a slow frame is not missed. */
export async function moves(canvas: HTMLCanvasElement): Promise<boolean> {
  const wait = (ms: number) =>
    new Promise((resolve) => setTimeout(resolve, ms));
  await wait(300); // let the first frames and the observers land
  const before = canvas.toDataURL();
  for (let i = 0; i < 40; i++) {
    await wait(100);
    if (canvas.toDataURL() !== before) return true;
  }
  return false;
}
