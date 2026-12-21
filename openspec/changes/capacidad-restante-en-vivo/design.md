# Design

## Context

`app/main.js` inicializa la consulta en el minuto 600 y usa el mismo cursor para seleccionar un instante y mostrar el detalle. `app/simulator.js` ya devuelve el total de paletas proyectadas y una serie ordenada de instantáneas con el acumulado preparado.

## Goals / Non-Goals

**Goals**

- Reutilizar la simulación de 24 horas para que el total restante y el gráfico partan del mismo escenario.
- Mantener la consulta temporal operable con ratón y teclado durante las actualizaciones del reloj.

**Non-Goals**

- La propuesta se limita al reloj del dispositivo y al escenario de Tetris. El registro de avance real del almacén y la consulta de jornadas históricas quedan fuera del alcance.

## Decisions

### Hora local y actualización

Leer la hora civil del navegador y convertir horas, minutos, segundos y milisegundos al minuto fraccionario del eje actual. El sitio estático puede así actualizarse sin un servicio de hora. Cada actualización obtiene la hora de nuevo, incluidas las actualizaciones al recibir foco o volver a estar visible. La simulación se recalcula al editar el escenario. El avance del reloj solo consulta las instantáneas y actualiza los elementos pertinentes.

### Métrica de capacidad restante

Restar del total preparado a las 24:00 el acumulado de la última instantánea con hora menor o igual a «Ahora». Se cuentan paletas terminadas después de «Ahora», incluso cuando parte de su preparación ya estaba en curso. Un bloqueo actual puede dejar producción para después de un vaciado. La hora de medianoche vuelve al minuto cero del mismo escenario, que se interpreta como un perfil diario repetible.

### Estado de la consulta

Conservar dos valores independientes, uno para la hora actual y otro para el detalle seleccionado. El modo en vivo vincula el detalle al reloj. Un gesto de consulta pasa a modo manual y «Volver a ahora» restablece el vínculo. El marcador actual y el cursor manual se distinguen con etiquetas, además del color. Actualizar texto y posición en el DOM sin reconstruir el gráfico en cada segundo, para conservar foco y desplazamiento.

## Risks / Trade-offs

- El reloj refleja la hora y zona configuradas en cada dispositivo. La interfaz identificará la hora como local.
- El eje representa 24 horas civiles del escenario. Un ajuste del reloj, incluida la medianoche o un cambio horario, mueve «Ahora» al nuevo punto del eje.
- El indicador depende del escenario ingresado. La etiqueta «Producción restante estimada» lo distingue del avance registrado en el almacén.
