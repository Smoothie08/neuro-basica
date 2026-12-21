# Neuro básica

Curso de neurociencias básicas: trece lecturas, clases animadas y un examen de las lecciones 1 a 3. Es un sitio estático: no hay que compilar nada, basta con publicar la carpeta completa.

## Acompañar en vivo

El tutor abre `vivo.html` y manda el enlace que aparece ahí. La residente lo abre una vez y, desde entonces, su pantalla se ve en la del tutor cada vez que entra desde ese dispositivo. El tutor puede señalar, avanzar o llevarla a otra lectura, pero no responder por ella.

Las salas usan el mismo proyecto de Firebase que SINAPCHIS y SIN FILTRO (Realtime Database con autenticación anónima). Los mensajes viajan cifrados con una clave que sale del enlace. Sin conexión, el curso y el examen funcionan igual.

- `sala.js`: conexión por Firebase y herramientas para guiar.
- `vivo.js`: publica lo que ve la residente y lo copia en el espejo del tutor.
- `vivo.html`: vista del tutor para las lecturas; la del examen está en `examen.html#tutor`.
