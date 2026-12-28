import * as THREE from "three";
import { describe, expect, it, vi } from "vitest";
import viejo from "../fixtures/family-viejo.json";
import { COLORED_PARTS, type Contribution, WEARABLE_PARTS } from "../src/contract";
import { toDoll } from "../src/viejo";

// Cloth is painted on a canvas, and Node has none. This one takes everything and paints nothing.
const gradient = { addColorStop() {} };
const context = new Proxy({} as Record<PropertyKey, unknown>, {
  get: (saved, key) => saved[key] ?? (() => gradient),
});
vi.stubGlobal("document", { createElement: () => ({ getContext: () => context }) });

const { CLOTH_COLORS, PIECES, POWDER } = await import("../design/doll.js");

type Build = (color?: string) => THREE.Object3D[];
const catalog = PIECES as unknown as Record<string, { title: string; op: Record<string, [string, Build]> }>;

function measure(objects: THREE.Object3D[]) {
  const group = new THREE.Group().add(...objects);
  let triangles = 0;
  group.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    const { index, attributes } = object.geometry as THREE.BufferGeometry;
    const copies = object instanceof THREE.InstancedMesh ? object.count : 1;
    triangles += ((index?.count ?? attributes.position?.count ?? 0) / 3) * copies;
  });
  return { box: new THREE.Box3().setFromObject(group), triangles };
}

it("the parts in the contract match design/doll.js", () => {
  expect(Object.keys(catalog)).toEqual([...WEARABLE_PARTS]);
});

for (const [part, { op }] of Object.entries(catalog)) {
  describe(part, () => {
    for (const [piece, [label, build]] of Object.entries(op)) {
      it(`${piece} meets the contract`, () => {
        expect(piece, "name in English camelCase, like strawHat").toMatch(/^[a-z][a-zA-Z0-9]*$/);
        expect(label.length, "display name, up to 16 characters").toBeGreaterThan(0);
        expect(label.length, "display name, up to 16 characters").toBeLessThanOrEqual(16);

        const objects = build("jade");
        if (piece === "none") return;
        expect(objects.length, "has at least one shape").toBeGreaterThan(0);

        const { box, triangles } = measure(objects);
        expect(triangles, "under 20 000 triangles").toBeLessThan(20_000);
        const room = new THREE.Box3(new THREE.Vector3(-1.8, -0.6, -1.8), new THREE.Vector3(1.8, 3.6, 2.2));
        expect(room.containsBox(box), "fits in the space of the viejo").toBe(true);
      });
    }
  });
}

describe("gunpowder", () => {
  for (const [type, powder] of Object.entries(POWDER)) {
    it(`${type} has everything it needs`, () => {
      expect(type).toMatch(/^[a-z][a-zA-Z0-9]*$/);
      expect(powder.name.length, "display name, up to 16 characters").toBeLessThanOrEqual(16);
      expect(powder.long, "lasts a few seconds").toBeGreaterThan(0);
      expect(powder.long, "lasts a few seconds").toBeLessThanOrEqual(4);
      const { box, triangles } = measure(powder.piece(powder.color));
      expect(triangles, "under 8 000 triangles").toBeLessThan(8_000);
      expect(box.max.y, "less than 1 tall").toBeLessThan(1);
      expect(box.max.x - box.min.x, "less than 1 wide").toBeLessThan(1);
    });
  }

  it("each one has its turn at midnight, and the mata suegra goes last", () => {
    const order = Object.entries(POWDER).sort(([, a], [, b]) => a.weight - b.weight);
    expect(new Set(order.map(([, { weight }]) => weight)).size).toBe(order.length);
    expect(order.at(-1)?.[0]).toBe("bigBang");
  });
});

it("every piece of the sample viejo exists, and only parts with a choice have a color", () => {
  for (const { part, piece, color, text } of viejo.contributions as Contribution[]) {
    if (part === "gunpowder") expect(POWDER).toHaveProperty(piece);
    else if (part === "sign") expect(text?.length).toBeLessThanOrEqual(34);
    else expect(catalog[part]?.op).toHaveProperty(piece);
    if (COLORED_PARTS.includes(part)) expect(CLOTH_COLORS).toContain(color);
    else expect(color).toBeUndefined();
  }
});

it("contributions turn into the doll the scene understands", () => {
  expect(toDoll([])).toMatchObject({ face: "calm", hat: "none", props: [], sign: "", gifts: [] });
  expect(toDoll(viejo.contributions as Contribution[])).toMatchObject({
    hat: "strawHat",
    hatColor: "bone",
    shoes: "sneakers",
    props: ["glasses"],
    sign: "Me voy debiendo",
    gifts: [{ type: "crackle" }, { type: "strip" }],
  });
});
