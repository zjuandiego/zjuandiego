# JJ · MOTION — portafolio

Sitio estático para GitHub Pages. No necesita compilación: se suben los archivos y funciona.

## Qué editar

| Quiero cambiar… | Archivo |
|---|---|
| Proyectos, showreel, correo, redes, disponibilidad, foto, CV | `data.json` |
| Textos en español | `index.html` |
| Textos en inglés | `i18n/en.js` (misma clave que `data-i18n` en el HTML) |
| Colores, tipografías, espacios | variables al inicio de `css/main.css` |

### Datos del sitio (`data.json` → `site`)

- `email`: al escribirlo aparecen el correo y el botón «Copiar correo». Vacío, se ocultan.
- `photo`: ruta de tu foto, por ejemplo `img/juan.webp`. Vacío, se oculta.
- `cv`: ruta o enlace al PDF. Vacío, se oculta.
- `availability.open`: `true` o `false`.
- `socials`: agrega `{ "name": "Instagram", "handle": "@usuario", "url": "https://…" }`.

### Añadir un proyecto

Copia un bloque de `projects` y cambia los valores. `slug` es su dirección: `proyecto.html?p=slug`.

**Para que el enlace se comparta con su propio título e imagen** (WhatsApp, LinkedIn): duplica un archivo de `proyectos/`, llámalo `slug.html`, cambia dentro el slug, el título, la descripción y la imagen `img/og/slug.jpg` (1200 × 630), y añade `"page": true` al proyecto. Sin ese paso el proyecto funciona igual, pero con la vista previa genérica.

- `video`: `{ "provider": "youtube" | "vimeo", "id": "…" }`. Si no hay video, quita el campo.
- `frames` y `cover`: nombres sin extensión. Cada imagen necesita dos archivos en `img/`: `nombre.webp` y `nombre-sm.webp` (540 px de ancho en vertical, 720 px en horizontal).
- `focus`: encuadre de la miniatura, por ejemplo `"50% 26%"`.
- `featured: true`: aparece en «Destacados». Los reels no destacados van a la sección Reels.
- `tone`: color que se ve mientras carga la miniatura.
- `size: "full"`: ocupa todo el ancho de la cuadrícula.
- Sin imágenes, usa `glyph: "cube"` o `"ui"`.

Campos opcionales que aparecen solos en la página del proyecto cuando existen:
`role`, `goal`, `process`, `development` (texto `{ "es": "", "en": "" }`), `storyboard` y `styleframes` (listas de imágenes).

Las categorías sin proyectos no se muestran como filtro. Para activar «E-learning», basta con asignar `"e-learning"` en `cats` de algún proyecto.

## Ver en local

Los datos se cargan con `fetch`, así que abrir `index.html` con doble clic no funciona. Usa un servidor local, por ejemplo la extensión Live Server de VS Code.

## Publicar

Sube siempre juntos todos los archivos modificados. `data.json`, `index.html` y `js/` dependen entre sí: subir solo uno puede dejar la web a medias.
