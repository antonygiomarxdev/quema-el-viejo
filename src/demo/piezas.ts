import { CAPAS, type Parte } from "../contrato";
import { catalogo, pintarViejo } from "../viejo";

const galeria = document.querySelector("#galeria");

for (const { parte, pieza } of catalogo) {
  const cuadro = document.createElement("div");
  cuadro.className = "viejo";
  const cuerpo = CAPAS.filter((capa) => capa !== "accesorio" && capa !== parte).map((capa) => ({
    parte: capa,
    pieza: "relleno",
  }));
  pintarViejo(cuadro, [...cuerpo, { parte: parte as Parte, pieza }]);

  const elemento = document.createElement("li");
  elemento.append(cuadro, `${parte}: ${pieza}`);
  galeria?.append(elemento);
}
