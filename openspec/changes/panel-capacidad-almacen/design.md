# Design

## Context

Tetris parte de un repositorio con OpenSpec y una descripción del proyecto. La primera versión será una aplicación estática para GitHub Pages. El usuario configurará la simulación en la página y la demo cargará un escenario ficticio.

## Goals / Non-Goals

**Goals**

- Ejecutar un cálculo reproducible en el navegador, con resultados que se puedan verificar de forma independiente de la vista.
- Mantener las horas de los eventos aunque la línea de tiempo muestre marcas horarias.

**Non-Goals**

- Quedan fuera del alcance las integraciones con sistemas de almacén, la gestión de cuentas y la publicación de datos operativos.

## Decisions

### Escenario de trabajo

El escenario contiene canales ordenados con identificador, capacidad, ocupación inicial y pedido inicial si corresponde. Cada canal puede tener varios horarios de vaciado completo. La lista ordenada de pedidos contiene el identificador y las paletas pendientes, aparte de las que ya están en un canal. Los tramos productivos indican un ritmo global en paletas por hora. Los descansos se superponen al horario productivo y tienen prioridad. Fuera de ambos la fila de preparación muestra «Fuera de horario».

Para simplificar la primera versión, el vaciado retira todo el contenido presente en el canal en el momento programado. La cola conserva el orden indicado por el usuario. Para colocar una paleta se usa primero un canal del pedido con espacio y después el primer canal vacío de la lista. Así se puede completar un pedido que ocupe varios canales sin mezclar pedidos en ninguno.

### Simulación por eventos

Una función de simulación recibe el escenario validado y produce intervalos por canal y por estado operativo. El reloj avanza por cambios de horario, vaciados y terminaciones de paletas. Cuando coinciden, aplica primero los vaciados y los cambios de horario. Las paletas se cuentan como unidades completas. Los descansos y el tiempo sin espacio utilizable conservan el progreso de una paleta en curso y suspenden cualquier avance hasta que se pueda continuar. Cada intervalo pertenece a un solo estado operativo, por lo que el descanso queda separado de los minutos de bloqueo.

El periodo se representa como minutos desde las 00:00, con 24:00 como límite final. Los eventos se calculan con precisión suficiente para conservar tiempos fraccionarios cuando la productividad no da un número entero de minutos por paleta. Las filas se sincronizan con el mismo reloj.

### Línea de tiempo

La vista usa bandas horizontales alineadas y una regla horaria, con desplazamiento horizontal en pantallas estrechas. Una fila superior muestra el estado de preparación y las filas inferiores representan los canales. Los colores acompañan etiquetas visibles. Cada bloque interactivo permite consultar el intervalo, el pedido, la ocupación y el próximo vaciado previsto. Un resumen muestra el total de minutos bloqueados y distingue las posiciones físicas libres de las que puede usar el pedido actual.

## Risks / Trade-offs

- Los resultados dependen del orden de pedidos y de la hora que se programe para cada vaciado. La configuración mostrará ambos datos junto a la proyección para facilitar su revisión.
- Varios eventos juntos pueden producir bloques muy estrechos. El detalle accesible desde el teclado permitirá consultar cada bloque y su hora.
- Se validarán IDs únicos, cantidades en paletas enteras, capacidades positivas, ocupación dentro del límite, ritmos válidos y tramos productivos sin solapamientos antes de simular.

## Migration Plan

El proyecto publicará una compilación estática compatible con la ruta base del repositorio en GitHub Pages. El despliegue inicial servirá el escenario ficticio. Para revertir un despliegue se volverá a publicar una compilación anterior.
