# tetris
TETRIS LATAM

Tetris mostrará la capacidad disponible del almacén durante las 24 horas del día y cómo disminuye de una hora a otra.

## OpenSpec

Instala las dependencias con Node.js 22.20.0 o posterior y consulta los cambios activos.

```sh
npm ci
npm exec -- openspec list
```

La configuración, las especificaciones y los cambios se guardan en `openspec/`.

## Ejecutar el panel

```sh
npm ci
npm test
npm run build
python3 -m http.server 3000 --directory dist
```

La compilación estática queda en `dist/` y admite rutas base como `/tetris/`. El panel usa un escenario ficticio que puedes modificar en **Configurar escenario**.
