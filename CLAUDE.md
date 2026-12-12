# MacCibo — instrucciones para Claude

Recetario **de diario** de Óscar con menú semanal y lista de la compra (PWA estática en GitHub Pages: https://ojmac.github.io/maccibo/).
Hermano del Macarronomicón (`ojmac/macarronomicon`, platos especiales). Sin build ni dependencias: `index.html`, `app.css`, `app.js`, `sw.js`, `manifest.webmanifest`, datos en `recetas.json`, fotos en `fotos/`.
Oscar Fit 78 (`ojmac/oscarfit`) lee `https://ojmac.github.io/maccibo/recetas.json` para rellenar kcal y proteína al registrar comidas: no cambies el formato sin actualizarlo también allí.

## Regla principal
- Plato **de diario** que salga en un chat con Óscar → solo aquí (commit + push a `main`), sin que tenga que pedirlo.
- Plato **especial** → aquí (con `"especial": true`) **y** en el Macarronomicón.
- Si ya existe con otro enfoque, actualiza el existente o crea una variante con id distinto; pregúntale si dudas.
- Quiere mucha variedad y cosas sanas pero ricas: cocina casera española, raciones reales.

## Añadir una receta
Mismo formato que el Macarronomicón (ver su CLAUDE.md) **más** estos campos:

```json
{
 "kcal": 430,                  // por ración (o por "porcion" si existe), estimación realista
 "prot": 22,                   // g de proteína por ración
 "grupos": ["legumbre","cuchara","verdura"],   // legumbre, pescado, ave, carne, huevo, verdura, cereal, cuchara
 "tipo": "plato",              // plato | guarnicion | salsa | entrante | curado (solo "plato" entra en el planificador)
 "porcion": "1 pizza",         // opcional, si la ración no es "1 ración"
 "especial": true              // solo si también está en el Macarronomicón
}
```
- Categorías en `categorias` (puedes añadir). Cantidades para `raciones`; la app escala.
- "Ligero" = ≤ 450 kcal por ración (sale en cenas). Intenta ≥ 30 g de proteína en platos principales.
- Valida: `node -e "JSON.parse(require('fs').readFileSync('recetas.json','utf8'))"`.

## Fotos
Igual que en el Macarronomicón: `fotos/<id>.jpg`, lado largo 1600 px, calidad ~82, sin EXIF/GPS. Elige tú la mejor si manda varias.

## Cambios de código
- Si tocas `index.html`, `app.css`, `app.js` o `sw.js`, sube `VERSION` en `sw.js` (mcb-v2, mcb-v3…) y avisa a Óscar de cerrar y abrir la app.
- Estilo de diario: fondo crema, tarjetas blancas, rojo tomate + verde albahaca, detalles de cuadros vichy, títulos en Caveat (manuscrita) y texto en Nunito. Mantén el estilo.
- Estado en `localStorage` clave `maccibo` (S.sem = menús por lunes, S.com = comensales, S.compra, S.fijos = básicos de proteína).
