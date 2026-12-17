const W = 1200, H = 360;
const LEFT = 36, RIGHT = W - 36;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Repeatable randomness, so the same year always draws the same sky. */
function seeded(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const r1 = (n) => Math.round(n * 10) / 10;
const escape = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const nice = (date) => `${MONTHS[Number(date.slice(5, 7)) - 1]} ${Number(date.slice(8, 10))}`;

/** The lower hem of the curtain, which folds back and forth across the sky. */
const hem = (x) => 226 + 17 * Math.sin(x / 118) + 9 * Math.sin(x / 47 + 1.3) - 12 * Math.sin(x / 390);

/** 0 for a day off, 1 for the busiest day. The square root keeps one huge day from hiding the rest. */
export function strengths(days) {
  const max = Math.max(1, ...days.map((d) => d.count));
  return days.map((d) => Math.sqrt(d.count / max));
}

/**
 * Draws a year of contributions as northern lights.
 *
 * @param {{date: string, count: number}[]} days  oldest first, dates as "2026-12-17"
 * @param {{user: string, total?: number}} info
 * @returns {string} an SVG document
 */
export function render(days, { user, total = days.reduce((sum, d) => sum + d.count, 0) }) {
  if (!days.length) throw new Error("contribution-aurora: there are no days to draw");
  const random = seeded(20261217);
  const step = (RIGHT - LEFT) / Math.max(1, days.length - 1);
  const xOf = (i) => LEFT + i * step;
  const power = strengths(days);
  const soft = power.map((_, i) => { // light from a busy day spills onto its neighbours
    let sum = 0, weight = 0;
    for (let k = -5; k <= 5; k++) {
      const w = Math.exp(-(k * k) / 8);
      sum += (power[i + k] ?? 0) * w; weight += w;
    }
    return sum / weight;
  });

  const stars = Array.from({ length: 120 }, () => {
    const y = random() * 250;
    return `<circle cx="${r1(random() * W)}" cy="${r1(y)}" r="${r1(0.5 + random() * 0.9)}" opacity="${r1(0.2 + random() * 0.6)}"/>`;
  }).join("");

  // Every day is one ray. Rays sit in seven groups that brighten and fade at their own pace.
  const groups = Array.from({ length: 7 }, () => []);
  days.forEach((day, i) => {
    const x = xOf(i), v = power[i], s = soft[i];
    const height = 34 + 62 * s + 112 * v + random() * 12;
    const opacity = Math.min(1, 0.13 + 0.3 * s + 0.62 * v);
    const width = step * (v > 0 ? 2.3 : 1.7);
    const fill = v > 0.62 ? "c" : v > 0 ? "b" : "a";
    groups[Math.floor(random() * groups.length)].push(
      `<rect x="${r1(x - width / 2)}" y="${r1(hem(x) - height)}" width="${r1(width)}" height="${r1(height + 7)}" fill="url(#${fill})" opacity="${Math.round(opacity * 100) / 100}"/>`);
  });
  const rays = groups.map((g, i) =>
    `<g class="r" style="animation-duration:${r1(4.2 + i * 1.1)}s;animation-delay:-${r1(i * 1.7)}s">${g.join("")}</g>`).join("\n");

  // A wide, blurred curtain behind the rays gives the sky its glow.
  const top = days.map((_, i) => `${r1(xOf(i))} ${r1(hem(xOf(i)) - 24 - 130 * soft[i])}`);
  const bottom = days.map((_, i) => `${r1(xOf(i))} ${r1(hem(xOf(i)) + 4)}`).reverse();
  const glow = `M${top.join("L")}L${bottom.join("L")}Z`;

  const spruce = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0-40 8-25H4L13-11H7L17 2H-17L-7-11H-13L-4-25H-8Z"/>`;
  const trees = [[58, 300, 1], [84, 303, 0.75], [112, 302, 1.15], [246, 300, 0.6], [268, 301, 0.8], [742, 301, 0.7], [1010, 300, 0.9], [1034, 302, 1.2], [1066, 300, 0.8], [1150, 301, 1]];

  const months = days
    .map((d, i) => ({ d, i }))
    .filter(({ d, i }) => d.date.endsWith("-01") && xOf(i) > LEFT + 14 && xOf(i) < RIGHT - 20)
    .map(({ d, i }) => `<text x="${r1(xOf(i))}" y="324">${MONTHS[Number(d.date.slice(5, 7)) - 1]}</text>`).join("");

  const best = days.reduce((a, b) => (b.count > a.count ? b : a));
  const count = `${total.toLocaleString("en-CA")} contribution${total === 1 ? "" : "s"} in the last year`;
  const busiest = best.count > 0 ? `Brightest night: ${nice(best.date)}, with ${best.count}` : "A quiet sky. The next commit lights it up.";

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="t d">
<title id="t">${escape(user)}: ${escape(count)}</title>
<desc id="d">A year of GitHub contributions drawn as northern lights, one ray for each day. ${escape(busiest)}.</desc>
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050914"/><stop offset=".7" stop-color="#0c1a30"/><stop offset="1" stop-color="#16304a"/></linearGradient>
<linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2bd98f" stop-opacity="0"/><stop offset=".85" stop-color="#2bd98f" stop-opacity=".7"/><stop offset="1" stop-color="#2bd98f" stop-opacity="0"/></linearGradient>
<linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#36a6ff" stop-opacity="0"/><stop offset=".45" stop-color="#2fe3a0" stop-opacity=".55"/><stop offset=".88" stop-color="#8dffcb"/><stop offset="1" stop-color="#ff6fae" stop-opacity="0"/></linearGradient>
<linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b06bff" stop-opacity="0"/><stop offset=".3" stop-color="#8f7bff" stop-opacity=".55"/><stop offset=".6" stop-color="#3dffb0" stop-opacity=".9"/><stop offset=".88" stop-color="#dcfff0"/><stop offset="1" stop-color="#ff5f9e" stop-opacity="0"/></linearGradient>
<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7d6bff" stop-opacity=".1"/><stop offset="1" stop-color="#2fe3a0" stop-opacity=".6"/></linearGradient>
<linearGradient id="snow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c5068"/><stop offset="1" stop-color="#0e1c2e"/></linearGradient>
<filter id="blur" x="-5%" y="-40%" width="110%" height="180%"><feGaussianBlur stdDeviation="16"/></filter>
<filter id="fuzz" x="-2%" y="-5%" width="104%" height="110%"><feGaussianBlur stdDeviation="1.1 2.4"/></filter>
<clipPath id="card"><rect width="${W}" height="${H}" rx="16"/></clipPath>
</defs>
<style>
text{font:600 15px system-ui,-apple-system,"Segoe UI",sans-serif;fill:#a9bfd2}
.n{font-size:21px;font-weight:700;fill:#f2f8ff}
.r{animation:shimmer 6s ease-in-out infinite alternate}
@keyframes shimmer{from{opacity:.62}to{opacity:1}}
@media (prefers-reduced-motion:reduce){.r{animation:none}}
</style>
<g clip-path="url(#card)">
<rect width="${W}" height="${H}" fill="url(#sky)"/>
<g fill="#fff">${stars}</g>
<path d="${glow}" fill="url(#g)" filter="url(#blur)"/>
<g filter="url(#fuzz)">
${rays}
</g>
<path d="M0 296C170 284 330 300 520 294S900 286 1200 297V${H}H0Z" fill="url(#snow)"/>
<g fill="#071120">${trees.map((t) => spruce(...t)).join("")}<path d="M560 297v-17h-5l21-15 21 15h-5v17Z"/><path d="M584 270v-11h5v14Z"/></g>
<path d="M566 284h7v7h-7ZM579 284h7v7h-7Z" fill="#ffc766"/>
<g text-anchor="middle">${months}</g>
<text class="n" x="${LEFT}" y="38">${escape(count)}</text>
<text x="${RIGHT}" y="37" text-anchor="end">${escape(busiest)}</text>
</g>
</svg>
`;
}
