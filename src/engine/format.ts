/** Down to the nearest 1/16", so a part never comes out too big for its space. */
export const r16 = (n: number) => Math.floor(n * 16 + 1e-6) / 16;

/** 23.625 -> `23 5/8"`, with a space that never wraps. */
export function inches(n: number): string {
  const sixteenths = Math.round(Math.abs(n) * 16);
  const whole = Math.floor(sixteenths / 16);
  let top = sixteenths % 16;
  let bottom = 16;
  while (top && top % 2 === 0) {
    top /= 2;
    bottom /= 2;
  }
  const sign = n < 0 && sixteenths ? '-' : '';
  if (!top) return `${sign}${whole}"`;
  return `${sign}${whole ? `${whole}\u00a0` : ''}${top}/${bottom}"`;
}

export const dollars = (n: number) =>
  n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
