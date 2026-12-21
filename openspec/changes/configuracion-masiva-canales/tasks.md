# Tasks

## 1. Reservas y simulación

- [x] 1.1 Ampliar la validación del escenario para permitir una reserva con cero paletas. Verificar que un canal ocupado sigue requiriendo pedido y que se admiten los escenarios anteriores.
- [x] 1.2 Aplicar una regla común de elegibilidad al asignar paletas y calcular capacidad utilizable. Verificar que un canal vacío reservado para A queda fuera de la capacidad de B y que un vaciado a las 11:00 permite a B utilizarlo a esa hora sin alterar otras reservas.
- [x] 1.3 Mostrar el estado reservado con cero paletas en la línea de tiempo y sus detalles. Verificar que el vaciado cambia al estado disponible en el instante programado y que los indicadores en vivo reflejan la proyección actualizada.

## 2. Configuración en grupo

- [x] 2.1 Implementar la creación por rango y la validación previa del lote. Verificar que el rango 1–30 a 8 paletas crea 30 canales y 240 posiciones, y que un identificador duplicado deja todo el escenario intacto.
- [x] 2.2 Mostrar los canales en una tabla editable con casillas, selección de rango y contador. Verificar que se puede seleccionar el rango 1–20, desmarcar el 7 con el teclado y obtener 19 canales seleccionados.
- [x] 2.3 Incorporar la vista previa y confirmación de la asignación de un pedido. Verificar que se pueden reservar 1–20 para A y 21–30 para B, que se detectan números ausentes o reservas incompatibles, y que un lote rechazado mantiene la selección y los datos previos.

## 3. Verificación integrada

- [x] 3.1 Probar la compilación estática en `/tetris/` con 30 canales. Confirmar los dos rangos, conservar una excepción de capacidad, verificar el vaciado inmediato de un canal a las 11:00 y confirmar que cambian la línea de tiempo y los indicadores de capacidad y producción restante.

## Workflow follow-up

- Sincronizar con las especificaciones principales la capacidad base de `panel-capacidad-almacen` antes de archivar este cambio.
