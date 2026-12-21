# Proposal

## Why

La jornada simulada se abre siempre a las 10:00 y muestra el total previsto a las 24:00. El equipo necesita empezar desde la hora actual y saber cuántas paletas estima poder preparar en lo que queda del día.

## What Changes

- Abrir la línea de tiempo en modo **En vivo**, usando la hora local del dispositivo y mostrando un marcador **Ahora** que avanza automáticamente.
- Mostrar **Producción restante estimada** como la producción adicional que permite el escenario entre ahora y las 24:00. El cálculo integra los pedidos pendientes, la productividad, los descansos, las reservas y los vaciados programados.
- Mantener disponible la consulta manual de cualquier hora. En ese modo, el reloj y la proyección restante siguen referidos al momento actual, mientras el cursor de consulta permanece en la hora elegida. **Volver a ahora** reactiva el seguimiento automático.
- Identificar la cifra como una proyección del escenario configurado. Las paletas que el simulador prevé haber terminado hasta el momento actual se descuentan del total previsto para hoy.

## Capabilities

### New Capabilities

- `seguimiento-capacidad-restante` — Sincronizar la consulta con la hora local y mostrar la producción adicional proyectada hasta el fin de la jornada.

### Modified Capabilities

## Impact

El cambio usa las instantáneas generadas por la proyección de `panel-capacidad-almacen` y afecta al resumen y la línea de tiempo del panel estático. La configuración del escenario y el cálculo de los estados de los canales siguen siendo la fuente de la proyección.
