import assert from "node:assert/strict";
import test from "node:test";

import { findCurrentNavigationSection } from "../src/navigation.ts";

const pageSections = [
  { navigationId: "tools", top: 600 },
  { navigationId: "work", top: 1_050 },
  { navigationId: "retroir", top: 1_360 },
  { navigationId: "journey", top: 1_650 },
  { navigationId: "about", top: 1_890 },
];

test("the hero has no active section and each heading takes over at the marker", () => {
  assert.equal(findCurrentNavigationSection(300, pageSections), null);
  for (const section of pageSections) {
    assert.equal(findCurrentNavigationSection(section.top, pageSections), section.navigationId);
  }
});

test("the last section can be current even if it cannot reach the marker", () => {
  assert.equal(findCurrentNavigationSection(1_500, pageSections, {
    visibleTop: 1_320, target: undefined,
  }), "about");
});

test("anchors sharing the bottom scroll position select the requested section", () => {
  const end = { visibleTop: 1_320, target: "retroir" };
  assert.equal(findCurrentNavigationSection(1_500, pageSections, end), "retroir");
  assert.equal(findCurrentNavigationSection(1_500, pageSections, { ...end, target: "about" }), "about");
});

test("scrolling past a previous anchor releases its highlight at the bottom", () => {
  const end = { visibleTop: 1_550, target: "retroir" };
  assert.equal(findCurrentNavigationSection(1_730, pageSections, end), "about");
  assert.equal(findCurrentNavigationSection(1_730, [], end), null);
});
