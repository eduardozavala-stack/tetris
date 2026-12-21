# Spec Delta

## Purpose

Mostrar el punto actual de la jornada del almacén y la cantidad de paletas adicionales que la simulación prevé terminar hasta el cierre del día.

## ADDED Requirements

### Requirement: Reloj local de la jornada

El panel SHALL leer la hora local del dispositivo al abrirse, actualizarla al menos una vez por segundo mientras la página esté visible y volver a leerla al regresar a la pestaña. La hora se representará con un marcador «Ahora» dentro de la línea de tiempo.

#### Scenario: Abrir el panel al mediodía
- **WHEN** el usuario abre el panel a las 12:40 en su dispositivo
- **THEN** aparece «Ahora» a las 12:40 en el gráfico y la consulta abre en modo «En vivo» a esa hora

#### Scenario: Regreso después de medianoche
- **WHEN** el usuario deja la pestaña abierta a las 23:59 y regresa al día siguiente a las 00:15
- **THEN** el marcador «Ahora» se ubica a las 00:15 y el cálculo usa el escenario diario desde la medianoche

### Requirement: Proyección desde ahora hasta el cierre

El panel SHALL mostrar cuántas paletas completas se prevé terminar después de la hora actual y hasta las 24:00 inclusive, considerando la secuencia, la productividad, los descansos, los bloqueos y los vaciados del escenario. El valor se identificará como una estimación.

#### Scenario: Producción ya proyectada
- **WHEN** la proyección prevé 42 paletas al cierre y 16 paletas terminadas a la hora actual
- **THEN** el indicador de producción restante muestra 26 paletas

#### Scenario: Bloqueo con reanudación prevista
- **WHEN** el pedido está bloqueado a la hora actual y después se libera un canal que permite terminar 6 paletas antes del cierre
- **THEN** el indicador muestra 6 paletas restantes durante el bloqueo

#### Scenario: Fin de la preparación
- **WHEN** ya no quedan paletas que puedan completarse en el resto del día
- **THEN** el indicador muestra 0 paletas

#### Scenario: Edición del escenario
- **WHEN** un cambio válido en la configuración altera la proyección
- **THEN** el indicador se actualiza a partir de la nueva proyección y de la hora local en ese momento

### Requirement: Consulta manual con reloj activo

El panel SHALL conservar la hora elegida al mover el cursor o seleccionar un intervalo. El marcador «Ahora» y la producción restante seguirán actualizándose con la hora local. La acción «Volver a ahora» sincronizará de nuevo el cursor de consulta con el reloj.

#### Scenario: Consultar un tramo anterior
- **WHEN** el usuario consulta las 09:00 mientras el reloj avanza de las 12:40 a las 12:41
- **THEN** el detalle permanece a las 09:00 y el marcador «Ahora» y la estimación usan las 12:41

#### Scenario: Regresar al seguimiento
- **WHEN** el usuario pulsa «Volver a ahora»
- **THEN** el cursor salta a la hora local y vuelve a avanzar con ella
