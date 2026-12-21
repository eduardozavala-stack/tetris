# Tasks

## 1. Configuración del escenario

- [x] 1.1 Crear la base de la aplicación estática y comprobar que su compilación carga desde la ruta `/tetris/`.
- [x] 1.2 Definir y validar los canales, los pedidos, los tramos productivos, los descansos y los vaciados. Verificar que se aceptan canales de distinta capacidad y se rechazan ocupaciones superiores al máximo, canales ocupados sin pedido y tramos productivos solapados.
- [x] 1.3 Crear el formulario y precargar un escenario ficticio. Verificar que editar un dato válido recalcula el panel y que una entrada inválida identifica el campo que hay que corregir.

## 2. Simulación de la jornada

- [x] 2.1 Calcular la preparación por tramo y los vaciados hasta las 24:00. Verificar que un vaciado a las 09:15 durante un descanso deja el canal libre y que la preparación se puede reanudar a las 09:30.
- [x] 2.2 Aplicar la reserva exclusiva y la asignación de canales respetando el orden de pedidos. Verificar que un pedido puede usar otro canal vacío y que el espacio de un canal reservado se excluye para otros pedidos.
- [x] 2.3 Calcular los estados operativos y los intervalos de bloqueo. Verificar que el escenario de referencia registra 30 minutos de bloqueo, que el descanso no suma minutos de bloqueo y que al agotar la cola se conserva la proyección de ocupación.

## 3. Panel visual

- [x] 3.1 Dibujar la fila de preparación y las filas por canal en un eje común de 00:00 a 24:00. Verificar que una transición a las 10:30 aparece entre las marcas de las 10:00 y las 11:00.
- [x] 3.2 Añadir etiquetas, detalles de los bloques y el resumen de capacidad y bloqueo. Comprobar con teclado que se puede consultar el pedido, la ocupación y el próximo vaciado, y que los estados se entienden sin distinguir los colores.

## 4. Verificación integrada

- [x] 4.1 Ejecutar el escenario ficticio en la compilación de producción servida desde `/tetris/`. Verificar que el gráfico y las cifras coinciden y que un cambio de capacidad actualiza ambos.
