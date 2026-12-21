# Proposal

## Why

El equipo del almacén necesita anticipar en qué momento del día se quedará sin espacio para colocar mercadería preparada y cuánto tiempo podría detenerse la preparación. El panel mostrará cómo evolucionan la productividad y la disponibilidad de los canales durante las 24 horas.

## What Changes

- Mostrar una línea de tiempo de las 00:00 a las 24:00 con una fila por canal y una fila para el estado de preparación. Distinguir la capacidad física libre de la capacidad que puede usar el pedido actual. Marcar bloqueos y reanudaciones en el momento en que ocurren.
- Configurar la secuencia de pedidos y sus cantidades pendientes en paletas.
- Configurar los horarios de descanso y el ritmo de preparación por tramo del día. Los descansos pausan la preparación y la mercadería colocada conserva su espacio hasta que se libera el canal.
- Configurar por separado el máximo de paletas de cada canal, su ocupación inicial, el pedido asociado cuando ya está ocupado y las horas previstas de retiro. Los canales pueden tener capacidades distintas. La proyección se recalcula al editar estos datos.
- Reservar cada canal para un solo pedido hasta que se vacíe. Las posiciones libres de un canal reservado solo están disponibles para ese pedido. El panel muestra el pedido asignado, las posiciones libres y si el canal está disponible, reservado con espacio o lleno.
- Mostrar **Preparando**, **En descanso** o **Bloqueado por falta de espacio**. Durante un tramo de trabajo, la preparación se detiene si el pedido pendiente carece de un canal disponible o de espacio en un canal reservado para él. Se reanuda cuando vuelve a existir espacio utilizable y el equipo está en horario de trabajo.
- Medir la capacidad y la preparación en paletas.

### Ejemplo ilustrativo

A las 10:00, un canal de 8 posiciones tiene 5 paletas del pedido A y el otro canal está asignado al pedido B. Si toca preparar el pedido C, el panel marca un bloqueo aunque queden 3 posiciones libres en el primer canal. Si ese canal se vacía a las 10:30 y el equipo sigue trabajando, queda disponible para C y el bloqueo dura 30 minutos.

## Capabilities

### New Capabilities

- `proyeccion-capacidad-almacen` — Proyectar la preparación y la ocupación de los canales a partir de los horarios, la productividad y las liberaciones, y mostrar los intervalos de bloqueo.

### Modified Capabilities

## Impact

La primera versión se plantea como una simulación con configuración manual. La demo pública puede usar datos ficticios y ejecutarse en GitHub Pages.
