# Design

## Context

`app/settings.js` renderiza un formulario por canal y edita el escenario compartido. `app/scenario.js` valida los campos y actualmente solo acepta un pedido asociado si existen paletas en el canal. `app/simulator.js` usa esa ocupación para inferir disponibilidad en algunos puntos, y los vaciados ya eliminan el pedido asociado.

## Goals / Non-Goals

**Goals**

- Incorporar operaciones de tabla y lote sin introducir un segundo modelo de canales.
- Mantener consistente la asignación entre la configuración, la proyección y los indicadores.

**Non-Goals**

- El alcance se limita a canales y pedidos del escenario de Tetris. La importación de archivos y la sincronización con sistemas de almacén quedan fuera de esta propuesta.

## Decisions

### Tabla y operaciones por lote

En el cuadro de configuración, los canales tendrán una tabla con casillas de selección, edición individual y un contador de seleccionados. Colocar las acciones «Crear por rango» y «Asignar pedido» junto a la tabla. Mostrar la vista previa de cada operación en el mismo cuadro para evitar desplazarse hasta el final de una lista larga. Las casillas y ambas acciones serán utilizables con teclado.

La creación tendrá campos «Desde», «Hasta» y «Máximo de paletas». En canales nuevos se usará el formato `Canal 01`, `Canal 02` y siguientes. Al buscar por rango, los nombres existentes con ese patrón se compararán por su número para detectar que `Canal 1` y `Canal 01` equivalen. Los canales con otros nombres se seleccionarán por casilla. Los identificadores almacenados de los canales existentes se conservarán para que sus vaciados programados sigan apuntando al mismo canal.

Calcular el lote sobre el escenario actual, mostrar los canales y conflictos, y volver a validar al confirmar. Aplicar el lote entero o conservar la configuración anterior si hay un conflicto, como un número duplicado, un canal faltante o una reserva para otro pedido. Volver a proyectar una vez tras confirmar, con el flujo existente de validación y actualización.

### Reserva independiente de la ocupación

Usar el pedido asociado como señal de reserva y la cantidad ocupada como medida física. Con cero paletas y un pedido asociado, el canal sigue reservado. Un canal sin pedido es elegible para el siguiente pedido con paletas pendientes, aunque su reserva anterior haya terminado en ese mismo instante.

Durante un vaciado programado, poner la ocupación a cero y quitar el pedido asociado al canal. Los demás canales del lote conservan sus datos porque la asignación por rango solo agrupa la edición de canales individuales. La búsqueda de destino y el cálculo de posiciones utilizables compartirán la misma regla de elegibilidad. La fila y el detalle de la línea de tiempo mostrarán el pedido asignado y la ocupación, incluido el caso de 0 paletas reservadas.

## Risks / Trade-offs

- Un rango inválido puede cubrir canales existentes y faltantes a la vez. La vista previa identificará los conflictos y permitirá corregir la selección antes de confirmar.
- Un canal vacío reservado puede bloquear otros pedidos. La tabla y el gráfico mostrarán tanto la reserva como la cantidad ocupada para hacer visible el motivo.
- Los nombres de canal se usan en los vaciados existentes. Crear y seleccionar un rango solo cambiará las propiedades previstas para ese lote.

## Migration Plan

Los escenarios anteriores conservan su estructura y la aplicación sigue siendo estática para GitHub Pages. Antes de archivar este cambio, sincronizar con las especificaciones principales la capacidad base de `panel-capacidad-almacen`, ya implementada.
