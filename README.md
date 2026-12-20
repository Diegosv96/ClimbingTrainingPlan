# Grade

Web interactiva con un plan semanal de entrenamiento de escalada, en bloques de 8 semanas.

- Barra de navegación para cambiar de día
- Semanas de domingo a sábado, con botones para ver las anteriores y las siguientes
- Ejercicios con casilla y botón para guardar el día y evitar cambios sin querer
- Semanas estimadas hasta el objetivo según el grado, en bloques de 8, con avisos de qué grado tocaría encadenar
- Ventana Proyecto con dos apartados: Plan (proyecto, objetivo e inicio) y Mis datos (peso y lastres)
- Opción de continuar sin plan, sin límite de semanas ni objetivo
- Contador de kg en hangs, dominadas, fondos y face pulls, y cálculo de la carga de los suaves
- Si escalas fuerte el domingo, esa misma semana se adapta sola
- Cronómetro de descanso y guías de calentamiento, flexibilidad, técnica y cabeza

Sin dependencias ni compilación: abre `index.html` en el navegador.

- `index.html`: contenido
- `styles.css`: diseño
- `app.js`: interacción

Los datos que introduces se guardan solo en tu navegador.

## Publicarla con GitHub Pages

En el repo: Settings → Pages → Deploy from a branch → `main`, carpeta `/ (root)`.

Al cambiar `styles.css` o `app.js`, sube el número de `?v=` en `index.html` para que los navegadores no usen la copia antigua.
