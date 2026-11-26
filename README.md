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

La app envía un `multipart/form-data` con los campos `productType`,
`specialObservations` e `images` (`images` se repite por cada archivo) al endpoint
de Genesis Estimator. Las observaciones especiales son opcionales y permiten
agregar contexto sobre la ubicación, el acceso u otras condiciones del negocio.
El texto se envía sin espacios al inicio o al final; si no se ingresan
observaciones, se envía una cadena vacía.

Ejemplo equivalente en PowerShell:

```powershell
curl.exe -X POST `
  "https://innova.genesisempresarial.com/genesis-estimator/analyze" `
  -H "x-api-key: TU_API_KEY" `
  -F "productType=abarrotes" `
  -F "specialObservations=Ubicado en una aldea; el acceso es de terraceria durante la lluvia" `
  -F "images=@.\local.jpg" `
  -F "images=@.\interior.png"
```

La app usa directamente la URL definida en `ANALYZE_URL` en `src/App.jsx` y envía
el encabezado `x-api-key`. El servicio debe permitir CORS desde el origen de la
interfaz. El proxy local de `vite.config.js` solo se utiliza si `ANALYZE_URL`
se cambia a `/analyze`.

### Respuesta esperada

```json
{
  "status": true,
  "message": "string",
  "businessFlow": "traditional",
  "details": {
    "matchesExpectedProductType": true,
    "estimatedMinimumRevenue": 0,
    "estimatedExpectedRevenue": 0,
    "estimatedMaximumRevenue": 0,
    "estimatedAverageTicket": 0,
    "estimatedInventoryValue": 0,
    "estimatedInventoryCoverageDays": 0,
    "estimatedMonthlyInventoryConsumptionPercentage": 0,
    "inventoryItems": [
      {
        "name": "string",
        "quantity": 0,
        "unitPrice": 0,
        "subtotal": 0
      }
    ],
    "estimatedWorkToolsValue": 0,
    "workTools": [
      {
        "description": "string",
        "quantity": 0,
        "unitPrice": 0,
        "approximatePrice": 0
      }
    ],
    "estimatedMonthlyExpenses": 0,
    "estimatedMonthlyProfit": 0,
    "productType": "string",
    "cleanlinessScore": 0,
    "stockingScore": 0,
    "organizationScore": 0,
    "visibilityScore": 0,
    "overallStoreScore": 0
  }
}
```

Cuando `businessFlow` es `traditional`, los resultados incluyen una visualización
de cobertura estimada del inventario y su consumo mensual, además del resumen
financiero, las puntuaciones y el detalle de artículos y herramientas.

Cuando `businessFlow` es `crop`, la vista presenta la salud de la planta y del
mercado, precios por unidad de venta y su fuente, canal comercial y fecha de
análisis. Los ingresos brutos por ciclo se muestran en una barra entre el mínimo
y el máximo, con una marca proporcional para el ingreso esperado. Los tres
importes se toman directamente de `estimatedMinimumRevenue`,
`estimatedExpectedRevenue` y `estimatedMaximumRevenue`; si falta alguno, se
muestran los disponibles sin dibujar la barra ni sustituir los faltantes por cero.

La producción y el rendimiento por hectárea destacan el valor `expected` junto
con sus rangos mínimo y máximo. También se muestran la ventana productiva, el
periodo sin producción, el ciclo completo, la superficie y los riesgos. La vista
crop ya no utiliza `minimumExpectedExpenses` ni `careDetails`.

Cuando existe `estimationMetadata`, se presentan la confianza del modelo y
visual, verificación, consistencia, observaciones, supuestos y advertencias.
Los ingresos se identifican como potencial bruto del canal indicado. Si
`details.landUsed.source` es `"assumed"`, la superficie se identifica como un
supuesto ilustrativo y no como una medición observada.
