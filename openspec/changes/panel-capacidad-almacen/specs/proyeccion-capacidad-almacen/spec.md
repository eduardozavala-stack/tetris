# Spec Delta

## Purpose

Permitir que el equipo del almacén proyecte la preparación y la ocupación de los canales durante 24 horas y sepa cuándo un pedido quedará bloqueado por falta de espacio utilizable.

## ADDED Requirements

### Requirement: Configuración del escenario diario

La aplicación SHALL permitir configurar el máximo de paletas y la ocupación inicial de cada canal, el pedido asociado a cada canal ocupado, las horas de vaciado, la secuencia y cantidad pendiente de los pedidos, los descansos y la productividad en paletas por hora para cada tramo.

#### Scenario: Canales de distinta capacidad
- **WHEN** el usuario configura un canal de 8 paletas con 5 del pedido A y otro vacío de 12
- **THEN** la proyección comienza con 3 posiciones físicas libres en el primer canal y 12 en el segundo

#### Scenario: Ocupación inicial inválida
- **WHEN** el usuario introduce 9 paletas en un canal de 8 o deja sin pedido un canal ocupado
- **THEN** la aplicación indica el dato que debe corregirse y evita mostrar una proyección para esa configuración inválida

### Requirement: Preparación según el horario

La aplicación SHALL proyectar la preparación en el orden configurado, según la productividad de cada tramo. Durante los descansos se pausa la preparación. Los vaciados programados siguen ocurriendo.

#### Scenario: Vaciado en un descanso
- **WHEN** un descanso va de 09:00 a 09:30 y un canal se vacía a las 09:15
- **THEN** el canal queda disponible a las 09:15 y la preparación puede continuar a las 09:30 si hay un pedido pendiente y espacio utilizable

#### Scenario: Cola agotada
- **WHEN** se prepara la última paleta pendiente
- **THEN** la aplicación muestra que ya no hay pedidos pendientes y conserva la proyección de los canales y sus vaciados hasta el fin del día

### Requirement: Reserva exclusiva de un canal

La aplicación SHALL reservar cada canal ocupado para un solo pedido hasta su vaciado. Las posiciones de un canal reservado solo serán utilizables por su pedido, hasta el máximo configurado. Un mismo pedido podrá ocupar otro canal disponible si quedan paletas pendientes.

#### Scenario: Espacio físico reservado
- **WHEN** un canal de 8 posiciones contiene 5 paletas del pedido A y el siguiente pedido es B
- **THEN** las 3 posiciones libres de ese canal no se incluyen en la capacidad utilizable de B

#### Scenario: Un pedido requiere más de un canal
- **WHEN** quedan paletas de A por preparar, su canal está lleno y existe un canal vacío
- **THEN** la preparación de A puede continuar en el canal vacío y este queda reservado para A

### Requirement: Bloqueo y reanudación

La aplicación SHALL marcar el inicio de un bloqueo cuando, en un tramo productivo, el pedido pendiente no tenga espacio utilizable. La preparación SHALL continuar cuando ese pedido disponga de espacio y el equipo esté en horario de trabajo. El panel SHALL indicar el intervalo y la duración del bloqueo dentro del día.

#### Scenario: Capacidad física con todos los canales reservados
- **WHEN** a las 10:00 toca preparar C, todos los canales están reservados para otros pedidos y uno se vacía a las 10:30 durante el tramo de trabajo
- **THEN** el panel muestra 30 minutos de bloqueo y la reanudación a las 10:30

### Requirement: Línea de tiempo del almacén

La aplicación SHALL mostrar el periodo de 00:00 a 24:00 con una fila para el estado de preparación y una fila por canal. Los estados tendrán etiquetas visibles. Cada bloque de canal permitirá consultar el pedido asignado, las paletas ocupadas y la hora prevista de vaciado cuando exista.

#### Scenario: Transición entre marcas horarias
- **WHEN** se libera un canal a las 10:30
- **THEN** el bloque del canal cambia a las 10:30 en la línea de tiempo y el usuario puede consultar el detalle del intervalo mediante ratón o teclado

#### Scenario: Edición de capacidad
- **WHEN** el usuario modifica el máximo de paletas de un canal y la configuración sigue siendo válida
- **THEN** el panel recalcula y actualiza los estados de sus filas, la capacidad utilizable y los bloqueos del día
