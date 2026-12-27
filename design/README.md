# Diseño de Quemá el Viejo

La landing, el sistema de diseño y un prototipo para probar cómo se siente la web. De aquí salen los colores, la letra, el logo, el muñeco y los textos.

La página ya usa de aquí `tokens.css`, `styles.css`, `logo.js`, `doll.js` y `map-data.js`; lo que cambiés en esos archivos cambia la portada. El prototipo sigue siendo una referencia: no guarda nada, y las cantidades del mapa y los nombres son de ejemplo.

## Verlo

Se abre con cualquier servidor de archivos, desde la raíz del repo:

```bash
python3 -m http.server 4000 -d design
```

Después entrá a `http://localhost:4000`. Arriba están las tres vistas: **Landing**, **Sistema de diseño** y **Prototipo**.

## Qué hay

| Archivo | Qué trae |
|---|---|
| `tokens.css` | Colores y letras. Todo lo demás los usa desde aquí |
| `styles.css` | Botones, fichas, campos, secciones y pantallas |
| `index.html` | Textos y estructura de la landing y del sistema de diseño |
| `logo/` | La tilde encendida en siete SVG: en una línea, en dos y el icono |
| `logo.js` | El mismo logo, para ponerlo con los colores de la página |
| `doll.js` | El viejo en 3D: piezas, pólvora, luces y explosión |
| `map-data.js` | El contorno de Nicaragua y el centro de cada departamento |
| `prototype.js` | Las pantallas para armar, meter pólvora, compartir, ver el mapa y quemar |
| `main.js` | La landing, el sistema de diseño y el paso de una vista a otra |

```mermaid
flowchart LR
    tokens["tokens.css"] --> styles["styles.css"] --> page["index.html"]
    three["three 0.160.1"] --> doll["doll.js"]
    doll --> prototype["prototype.js"]
    map["map-data.js"] --> prototype
    doll --> main["main.js"]
    logo["logo.js"] --> main
    prototype --> main
    main --> page
```

## Agregar una pieza

No hay modelos ni fotos que descargar: cada pieza es una función en `doll.js` que devuelve formas. Copiá una parecida dentro de `PIECES`, cambiale el nombre y miralo en **Sistema de diseño**, donde sale sola en el catálogo. Ahí también están las medidas del muñeco y las reglas para que calce.

Con el proyecto corriendo, `/demo/pieces` te deja ponérsela al viejo, y `pnpm test` revisa que cumpla el [contrato](../docs/contract.md).

## De dónde sale cada cosa

Las letras, el mapa y three.js son de otros, y están anotados en [CREDITS.md](../CREDITS.md). El logo y el viejo se hicieron para este proyecto y llevan la [licencia de los dibujos](../LICENSE-ART.md).
