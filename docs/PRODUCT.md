# Quemá el Viejo: el producto

Status: Draft

## Summary

Quemá el Viejo es una página web para armar un viejo, solo o en grupo, y verlo reventar a la medianoche del 31 de diciembre en Nicaragua. Es para familias y amigos que quieren quemarlo juntos aunque estén lejos. Las reglas que más importan: todos ven la explosión en el mismo instante, nadie necesita cuenta, y lo que se escribe solo se ve con el link.

Last change: 2026-12-28, con la forma de reportar y ocultar un viejo, con lo nuevo que le cae encima al volver y con los farolitos de los deseos

Decisiones que faltan pasar a su documento: [DECISIONS.md](DECISIONS.md). Palabras del proyecto: [GLOSSARY.md](GLOSSARY.md).

## 1. Problema

El 31 se quema un muñeco con pólvora para despedir el año. Es una costumbre [de Nicaragua, Honduras, Ecuador, Colombia y México](https://remezcla.com/culture/ecuador-honduras-colombia-others-share-examples-ano-viejo-creations/), entre otros países. Se arma entre varios, y quien está lejos esa noche no puede poner su parte ni verlo reventar con los suyos.

## 2. Producto

```mermaid
flowchart LR
  A[Alguien crea un viejo] --> B[Pasa el link de armar]
  B --> C[Cada quien pone una pieza y pólvora]
  C --> D[Cuenta regresiva]
  D --> E[Quema a medianoche]
  E --> F[Cenizas y mapa]
```

## 3. Para quién

- **Quien crea el viejo:** le pone nombre, decide a quién le pasa el link de armar y puede quitar piezas.
- **Quien aporta:** entra con el link de armar, pone una pieza o mete pólvora.
- **Quien mira:** entra con el link de ver, espera la medianoche y la ve reventar.

## 4. Principios

1. **La medianoche es una sola.** Es la de Nicaragua, también para quien vive fuera: en Miami sería la 1 AM. Todos ven reventar el viejo en el mismo instante, aunque su teléfono tenga mal la hora.
2. **Entrar no cuesta nada.** Nadie crea una cuenta, instala algo ni da su correo.
3. **El viejo es del grupo.** Quien lo creó decide quién entra, y lo que se escribe solo se ve con el link.
4. **El mapa no señala casas.** Un viejo sale solo si quien lo creó quiere, viene apagado de entrada, y nunca se ubica más cerca que su departamento.
5. **Sirve en el teléfono que haya.** Si algo se ve lindo pero traba un Android modesto con datos móviles, no entra.
6. **Es de todos.** No hay personas reales, partidos ni marcas entre las piezas.

## 5. Casos de uso

| ID | Nombre | Descripción |
|---|---|---|
| UC-1 | Crear un viejo | Alguien le pone nombre y, si quiere, una frase libre de hasta 100 letras, y entra a armarlo. Su teléfono guarda las llaves, sin mostrarlas, y desde ahí invita a los demás. |
| UC-2 | Armarlo en grupo | Cada quien pone una pieza o mete pólvora, y se ve quién puso qué. El viejo abre solo con lo que de verdad tiene: al tocar una pieza se le prueba, y no queda puesta hasta tocar el botón. Si dos quieren la misma parte, gana el primero, y al otro se le avisa. Quien vuelve encuentra al viejo como lo vio la última vez, y lo nuevo le cae encima con el aviso de quién lo puso. Una de las partes es el cartel, con hasta 34 letras, que se lee desde que se pone. Con cualquier aporte puede ir un deseo para el año nuevo, de hasta 60 letras. El papel se enrolla, se vuelve un farolito y sube al cielo del viejo, que se pone más cálido con cada uno. |
| UC-3 | Esperar la medianoche | Cualquiera con un link ve el viejo y cuánto falta. |
| UC-4 | Verlo reventar | A medianoche explota en todos los teléfonos, más grande con más pólvora, y se abren los deseos. Antes de esa hora nadie los puede leer, ni quien creó el viejo. |
| UC-5 | Llegar tarde | Quien entra a media quema la ve desde ahí; después ve las cenizas y puede repetirla. |
| UC-6 | Ver el mapa | Cualquiera ve la pólvora de cada departamento, y a medianoche revientan todos. Al tocar un departamento se ven los muñecos de quienes aceptaron salir, sin nombres, cartel, textos ni links. |
| UC-7 | Cuidar el viejo | Quien lo creó quita piezas, cambia el link de armar o lo borra. Cualquiera con el link puede reportarlo en dos toques, sin que se guarde quién avisó. Un reporte no oculta nada por sí solo: lo decide quien mantiene el proyecto, o alguien a quien le dio permiso, que lo oculta con su frase, su cartel y sus deseos, y lo puede volver a mostrar. Queda anotado quién lo decidió y cuándo. Mientras está oculto nadie lo ve, y quien lo creó solo puede borrarlo. |

## 6. Alcance

En esta versión: Nicaragua, a la medianoche de Managua del 31 de diciembre de 2026. Si el tiempo no alcanza, el mapa sale solo con la pólvora de cada departamento, sin los muñecos. Después: otros países a su propia medianoche, y colores que siguen la hora del día. Fuera: fotos, chat entre personas, cuentas, pagos y avisos.

## 7. Partes

| Parte | Carpeta | Qué cubre | Casos de uso |
|---|---|---|---|
| viejo | `docs/viejo/` (por escribir) | Crear, armar en grupo, esperar y cuidar | UC-1, UC-2, UC-3, UC-7 |
| quema | `docs/burn/` (por escribir) | Explosión, cenizas y repetición | UC-4, UC-5 |
| mapa | `docs/map/` (por escribir) | Pólvora por departamento | UC-6 |

## 8. Cómo sabremos que salió bien

- La noche del 31, dos teléfonos que miran el mismo viejo revientan con menos de un segundo de diferencia.
- Alguien que nunca vio la página arma un viejo en menos de un minuto.
- La página responde durante toda la noche del 31.

## 9. Datos que nos limitan

| Dato | Efecto | Comprobado |
|---|---|---|
| La medianoche de Nicaragua es las 06:00 UTC del 1 de enero | Es el instante de todos los viejos | Base de zonas horarias, 2026-12-27 |
| Quedan cuatro días | Lo que no hace falta esa noche queda para después | 2026-12-27 |
| Un destello que se repite más de 3 veces por segundo puede dañar a personas con epilepsia fotosensible | La quema respeta ese límite | [WCAG 2.3.1](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html) |

## 10. Open questions

Ninguna.
