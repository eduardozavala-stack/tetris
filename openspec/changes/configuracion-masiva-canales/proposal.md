# Proposal

## Why

Configurar canal por canal exige repetir los mismos pasos cuando decenas de canales comparten capacidad o pedido. La configuración por rangos permitirá preparar el escenario del almacén y comprobar las asignaciones en una sola vista.

## What Changes

- Mostrar una tabla de canales con capacidad, ocupación inicial y pedido asignado. Permitir seleccionar un rango inclusivo o marcar y desmarcar filas individuales, manteniendo la edición por canal.
- Crear varios canales consecutivos en una operación, con una capacidad inicial común y sin paletas colocadas. Mostrar los canales afectados antes de confirmar y señalar identificadores duplicados.
- Asignar un pedido a varios canales seleccionados. Por ejemplo, reservar los canales 1 al 20 para A y los canales 21 al 30 para B. Mostrar el resultado previsto y los conflictos antes de aplicar cada lote.
- Permitir que un canal vacío quede reservado. Los espacios de un canal reservado solo podrán usarse para su pedido. Cuando se produzca su vaciado programado, la reserva de ese canal terminará inmediatamente y el canal quedará disponible para el siguiente pedido de la cola que pueda utilizarlo.
- Recalcular la línea de tiempo y la producción restante estimada al confirmar un lote válido.

## Capabilities

### New Capabilities

### Modified Capabilities

- `proyeccion-capacidad-almacen` — Añade configuración por lotes y amplía la reserva exclusiva a canales inicialmente vacíos.

## Impact

Afecta al formulario de configuración, la validación del escenario, la asignación de canales del simulador y la presentación de los canales en la línea de tiempo. La especificación base se encuentra en el cambio implementado `panel-capacidad-almacen`, que deberá sincronizarse con las especificaciones principales antes de archivar este cambio.
