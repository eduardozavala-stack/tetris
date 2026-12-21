# Spec Delta

## ADDED Requirements

### Requirement: Creación de canales por rango

La aplicación SHALL permitir crear un rango inclusivo de canales numerados con un máximo común de paletas. Antes de confirmar, mostrará los canales y la cantidad que se crearán. Cada canal comienza vacío y disponible y permite editar su capacidad individual.

#### Scenario: Crear treinta canales
- **WHEN** el usuario indica desde el canal 1 hasta el canal 30, configura 8 paletas por canal y confirma
- **THEN** se crean 30 canales con 8 posiciones cada uno, 240 posiciones en total y sin ocupación inicial

#### Scenario: Rango con un identificador existente
- **WHEN** el rango de creación incluye un canal que ya existe
- **THEN** la aplicación identifica el canal duplicado y conserva la configuración completa hasta que se corrija el rango

### Requirement: Selección y asignación de canales en grupo

La aplicación SHALL mostrar una tabla con canal, capacidad, ocupación inicial y pedido. El usuario podrá seleccionar un rango inclusivo de canales numerados, ajustar la selección con casillas y asignar un pedido de la cola a los canales elegidos. Antes de confirmar, la aplicación mostrará el pedido y la cantidad de canales seleccionados.

#### Scenario: Asignar dos rangos a pedidos distintos
- **WHEN** el usuario asigna los canales 1 al 20 al pedido A y los canales 21 al 30 al pedido B
- **THEN** la tabla muestra 20 canales reservados para A y 10 para B, y sus ocupaciones iniciales conservan el valor anterior

#### Scenario: Quitar un canal de la selección
- **WHEN** el usuario selecciona los canales 1 al 20 y desmarca el canal 7 antes de confirmar
- **THEN** se asignan 19 canales y el canal 7 conserva su configuración

#### Scenario: Rango de asignación incompleto
- **WHEN** se selecciona un rango que incluye números de canal inexistentes
- **THEN** la aplicación indica cuáles faltan y permite corregir el rango antes de aplicar el lote

#### Scenario: Canal reservado para otro pedido
- **WHEN** el lote para B contiene un canal reservado para A
- **THEN** la aplicación identifica el canal y el pedido en conflicto, y la asignación grupal queda sin aplicar

#### Scenario: Confirmar un lote válido
- **WHEN** el usuario confirma una creación o asignación válida
- **THEN** la tabla, la línea de tiempo y la producción restante estimada incorporan la nueva configuración

## MODIFIED Requirements

### Requirement: Configuración del escenario diario

La aplicación SHALL permitir configurar el máximo de paletas y la ocupación inicial de cada canal, una reserva de pedido con o sin paletas, las horas de vaciado, la secuencia y cantidad pendiente de los pedidos, los descansos y la productividad en paletas por hora para cada tramo. Los canales inicialmente ocupados requieren un pedido asociado.

#### Scenario: Canales de distinta capacidad
- **WHEN** el usuario configura un canal de 8 paletas con 5 del pedido A y otro vacío de 12
- **THEN** la proyección comienza con 3 posiciones físicas libres en el primer canal y 12 en el segundo

#### Scenario: Ocupación inicial inválida
- **WHEN** el usuario introduce 9 paletas en un canal de 8 o deja sin pedido un canal ocupado
- **THEN** la aplicación indica el dato que debe corregirse y evita mostrar una proyección para esa configuración inválida

#### Scenario: Canal vacío con una reserva
- **WHEN** el usuario asigna A a un canal vacío de 8 posiciones
- **THEN** el canal muestra 0 de 8 paletas, asociado a A y con 8 posiciones utilizables para A

### Requirement: Reserva exclusiva de un canal

La aplicación SHALL permitir un solo pedido por canal. Las posiciones libres de un canal reservado solo serán utilizables por su pedido hasta que un vaciado programado termine la reserva. El vaciado hará que el canal quede disponible en ese mismo instante. Un pedido podrá utilizar varios canales si quedan paletas pendientes.

#### Scenario: Espacio físico reservado
- **WHEN** un canal de 8 posiciones contiene 5 paletas del pedido A y el siguiente pedido es B
- **THEN** las 3 posiciones libres de ese canal no se incluyen en la capacidad utilizable de B

#### Scenario: Un pedido requiere más de un canal
- **WHEN** quedan paletas de A por preparar, su canal está lleno y existe un canal vacío y disponible
- **THEN** la preparación de A puede continuar en el canal vacío y este queda reservado para A

#### Scenario: Canal vacío reservado para otro pedido
- **WHEN** un canal vacío está reservado para A y se proyecta la preparación de B
- **THEN** el canal permanece reservado para A y sus posiciones se excluyen de la capacidad utilizable de B

#### Scenario: Liberación de un canal del rango
- **WHEN** los canales 1 al 20 están reservados para A y se programa el vaciado del canal 7 a las 11:00
- **THEN** el canal 7 queda disponible desde las 11:00 y los otros 19 conservan sus reservas hasta sus propios vaciados

#### Scenario: Vaciado programado de una reserva sin paletas
- **WHEN** llega el vaciado programado de un canal reservado que se mantuvo vacío
- **THEN** el canal pierde la reserva en ese instante y puede recibir el siguiente pedido de la cola
