import test from "node:test";
import assert from "node:assert/strict";
import { render, strengths } from "../render.js";

const year = (count) => Array.from({ length: 366 }, (_, i) => ({
  date: new Date(Date.UTC(2025, 11, 17 + i)).toISOString().slice(0, 10), count: count(i),
}));
const rays = (svg) => [...svg.matchAll(/<rect x="[^"]+" y="[^"]+" width="[^"]+" height="([^"]+)" fill="url\(#[abc]\)"/g)].map((m) => Number(m[1]));

test("draws one ray for every day", () => {
  assert.equal(rays(render(year((i) => i % 5), { user: "someone" })).length, 366);
});

test("busier days are stronger, and one huge day doesn't hide the others", () => {
  const [none, some, most] = strengths([{ count: 0 }, { count: 4 }, { count: 100 }]);
  assert.equal(none, 0);
  assert.equal(most, 1);
  assert.equal(some, 0.2);
});

test("the busiest day gets the tallest ray and is named", () => {
  const svg = render(year((i) => (i === 100 ? 40 : 1)), { user: "someone" });
  assert.equal(rays(svg).filter((h) => h > 150).length, 1);
  assert.match(svg, /Brightest night: Mar 27, with 40/);
});

test("a year with nothing in it still works", () => {
  const svg = render(year(() => 0), { user: "someone" });
  assert.match(svg, /0 contributions in the last year/);
  assert.match(svg, /A quiet sky/);
  assert.doesNotMatch(svg, /NaN|undefined|Infinity/);
});

test("a brand new account with a single day still works", () => {
  const svg = render([{ date: "2026-12-17", count: 1 }], { user: "someone" });
  assert.match(svg, /1 contribution in the last year/);
  assert.doesNotMatch(svg, /NaN|undefined|Infinity/);
});

test("the same year always gives the same picture", () => {
  const days = year((i) => i % 7);
  assert.equal(render(days, { user: "a" }), render(days, { user: "a" }));
});

test("names can't break out of the picture", () => {
  assert.doesNotMatch(render(year(() => 1), { user: '<script>"' }), /<script>/);
});

test("says so when there is nothing to draw", () => {
  assert.throws(() => render([], { user: "someone" }), /no days/);
});
