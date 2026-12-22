import { describe, expect, it } from "vitest";
import {
  crowdedLayout,
  edgePoint,
  H,
  ringLayout,
  W,
} from "../../../../src/features/leaving/teamMap/layout";
import {
  backbone,
  initials,
  linksFrom,
  linksOf,
  pickFocus,
  presentOf,
  short,
  viewOf,
} from "../../../../src/features/leaving/teamMap/model";
import { contact, edge, member, teamMap } from "./fixtures";

describe("team map model", () => {
  it("drops a finished departure together with its links", () => {
    const data = teamMap();
    data.nodes[0] = member("ada", "Ada Lovelace", {
      departure: { id: "d1", lastDay: "2026-01-01", daysLeft: -1, step: "COMPLETE" },
    });

    const present = presentOf(data);

    expect(present.nodes.map((n) => n.id)).toEqual(["ben", "cleo", "bank"]);
    expect(present.edges).toEqual([edge("ben", "bank", 0.2)]);
  });

  it("scales the strength of a link from 1 to 3 and clamps what is outside", () => {
    const links = linksOf(teamMap({ edges: [edge("a", "b", -1), edge("a", "c", 2)] }));

    expect(links.map((l) => l.power)).toEqual([1, 3]);
  });

  it("lists a person's links heaviest first", () => {
    const links = linksOf(teamMap({ edges: [edge("a", "b", 0), edge("c", "a", 1)] }));

    expect(linksFrom("a", links).map((l) => l.id)).toEqual(["c", "b"]);
  });

  it("keeps only everybody's strongest links in the backbone", () => {
    const hub = ["b", "c", "d"].flatMap((x) => [edge("a", x, 1), edge(x, `${x}2`, 1)]);
    const inner = [edge("b", "c", 0)];

    const links = linksOf(teamMap({ edges: [...hub, ...inner] }));

    expect([...backbone(links)].some((l) => l.a === "b" && l.b === "c")).toBe(false);
  });

  it("shows everything in the full view", () => {
    const data = teamMap();
    const view = viewOf(data, linksOf(data), "all");

    expect(view.externalOnly).toBe(false);
    expect(view.selectable).toHaveLength(4);
    expect(view.shows("cleo")).toBe(true);
  });

  it("narrows the external view to contacts and the members in touch with them", () => {
    const data = teamMap();
    const view = viewOf(data, linksOf(data), "external");

    expect(view.selectable.map((n) => n.id)).toEqual(["ben"]);
    expect(view.shows("bank")).toBe(true);
    expect(view.shows("ada")).toBe(false);
  });

  it("ignores the external filter while there is no contact", () => {
    const data = teamMap({ nodes: [member("ada", "Ada")], edges: [] });

    expect(viewOf(data, [], "external").externalOnly).toBe(false);
  });

  it("selects the requested person, else a leaver, else anybody, else nobody", () => {
    const { nodes } = teamMap();

    expect(pickFocus(nodes, "ben")).toBe("ben");
    expect(pickFocus(nodes, "gone")).toBe("ada");
    expect(pickFocus([member("x", "X")], null)).toBe("x");
    expect(pickFocus([], null)).toBe("");
  });

  it("abbreviates names", () => {
    expect(initials("ada  king lovelace")).toBe("AK");
    expect(short("abcdefgh", 5)).toBe("abcd…");
    expect(short("abc", 5)).toBe("abc");
  });
});

describe("team map layout", () => {
  it("puts the selected person in the middle and leaves nobody out", () => {
    const data = teamMap();

    const nodes = ringLayout(data, "ada", linksOf(data));

    expect(nodes[0]).toMatchObject({ id: "ada", x: W / 2, y: H / 2, leaving: true });
    expect(nodes.map((n) => n.id).sort()).toEqual(["ada", "bank", "ben", "cleo"]);
  });

  it("keeps a large team on the map", () => {
    const nodes = Array.from({ length: 30 }, (_, i) => member(`m${i}`, `Member ${i}`));
    const data = teamMap({ nodes, edges: [edge("m0", "m1", 1)] });

    const placed = crowdedLayout(data, linksOf(data));

    expect(placed).toHaveLength(30);
    expect(placed.every((n) => n.x >= 0 && n.x <= W && n.y >= 0 && n.y <= H)).toBe(true);
  });

  it("ends a line on the outline of a circle and of a square", () => {
    const [from] = ringLayout(teamMap({ nodes: [contact("bank", "Nordbank")] }), "bank", []);
    const circle = { ...from, outside: false, x: 0, y: 0, r: 10 };
    const towards = { ...circle, x: 100, y: 100 };

    expect(Math.hypot(edgePoint(circle, towards).x, edgePoint(circle, towards).y)).toBeCloseTo(11);
    expect(edgePoint({ ...circle, outside: true }, towards).x).toBeGreaterThan(
      edgePoint(circle, towards).x,
    );
  });
});
