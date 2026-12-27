import { readdirSync, readFileSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CAPAS } from "../src/contrato";

const raiz = "src/piezas";

for (const parte of CAPAS) {
  describe(parte, () => {
    for (const archivo of readdirSync(`${raiz}/${parte}`)) {
      it(`${archivo} cumple el contrato`, () => {
        const ruta = `${raiz}/${parte}/${archivo}`;
        const svg = readFileSync(ruta, "utf8");
        expect(archivo, "nombre en minúsculas y con guiones").toMatch(/^[a-z0-9]+(-[a-z0-9]+)*\.svg$/);
        expect(statSync(ruta).size, "pesa menos de 20 KB").toBeLessThan(20 * 1024);
        expect(svg, "mide 400 por 600").toMatch(/viewBox="0 0 400 600"/);
        expect(svg, "sin texto, imágenes ni código").not.toMatch(/<(script|image|text|foreignObject)\b|\son\w+\s*=/i);
        expect(svg, "sin enlaces a otros sitios").not.toMatch(/href\s*=\s*["'](?!#)|url\(\s*["']?(?!#)/i);
      });
    }
  });
}

it("cada carpeta de src/piezas es una parte del viejo", () => {
  const carpetas = readdirSync(raiz, { withFileTypes: true }).filter((e) => e.isDirectory());
  expect(carpetas.map((c) => c.name).sort()).toEqual([...CAPAS].sort());
});
