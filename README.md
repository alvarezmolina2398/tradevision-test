# Trasdevision FE

Interfaz single-page para el análisis visual de tiendas. Sube imágenes (JPG, PNG, WEBP)
y consume el endpoint `POST /analyze` que devuelve estimaciones de ingresos y puntuaciones.

## Stack

- Vite 6 + React 18
- Tailwind CSS v4 (plugin oficial de Vite)
- pnpm como gestor de paquetes

## Uso

```bash
pnpm install
pnpm dev        # servidor de desarrollo en http://localhost:5173
pnpm build      # build de producción en dist/
pnpm preview    # previsualiza el build
```

## Backend / endpoint

La app envía un `multipart/form-data` con el campo `images` (uno por cada archivo)
a `POST /analyze`, equivalente a:

```bash
curl -X POST http://localhost:3000/analyze \
  -F "images=@/ruta/imagen1.jpg" \
  -F "images=@/ruta/imagen2.png"
```

Durante el desarrollo, Vite hace proxy de `/analyze` hacia `http://localhost:3000`
(ver `vite.config.js`) para evitar problemas de CORS. Si tu backend vive en otra URL,
ajusta el `target` del proxy o cambia `ANALYZE_URL` en `src/App.jsx`.

### Respuesta esperada

```json
{
  "status": true,
  "message": "string",
  "details": {
    "estimatedMinimumRevenue": 0,
    "estimatedExpectedRevenue": 0,
    "estimatedMaximumRevenue": 0,
    "productType": "string",
    "cleanlinessScore": 0,
    "stockingScore": 0,
    "organizationScore": 0,
    "visibilityScore": 0,
    "overallStoreScore": 0
  }
}
```
