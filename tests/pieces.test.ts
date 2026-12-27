import { readdirSync, readFileSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LAYERS } from "../src/contract";

const root = "src/pieces";

for (const part of LAYERS) {
  describe(part, () => {
    for (const file of readdirSync(`${root}/${part}`)) {
      it(`${file} cumple el contrato`, () => {
        const path = `${root}/${part}/${file}`;
        const svg = readFileSync(path, "utf8");
        expect(file, "nombre en minúsculas y con guiones").toMatch(/^[a-z0-9]+(-[a-z0-9]+)*\.svg$/);
        expect(statSync(path).size, "pesa menos de 20 KB").toBeLessThan(20 * 1024);
        expect(svg, "mide 400 por 600").toMatch(/viewBox="0 0 400 600"/);
        expect(svg, "sin texto, imágenes ni código").not.toMatch(/<(script|image|text|foreignObject)\b|\son\w+\s*=/i);
        expect(svg, "sin enlaces a otros sitios").not.toMatch(/href\s*=\s*["'](?!#)|url\(\s*["']?(?!#)/i);
      });
    }
  });
}

it("cada carpeta de src/pieces es una parte del viejo", () => {
  const folders = readdirSync(root, { withFileTypes: true }).filter((e) => e.isDirectory());
  expect(folders.map((f) => f.name).sort()).toEqual([...LAYERS].sort());
});
