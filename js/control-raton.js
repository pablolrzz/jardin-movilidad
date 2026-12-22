// Permite mirar alrededor arrastrando con el ratón (o con el dedo).
// La cámara solo gira cuando la persona arrastra: nunca se mueve sola.

const GRADOS_POR_PIXEL = 0.15;
const LIMITE_ARRIBA_ABAJO = 60; // grados

export function activarControlRaton(camara, lienzo) {
  let puntero = null;     // qué ratón o dedo está arrastrando (null = ninguno)
  let xAnterior = 0;      // píxeles
  let yAnterior = 0;      // píxeles
  let giroHorizontal = 0; // grados
  let giroVertical = 0;   // grados
  const control = { activo: true }; // el giroscopio lo pone en false para tomar el mando

  // Primero se gira a los lados (Y) y luego arriba o abajo (X).
  // Con otro orden, el horizonte se torcería.
  camara.rotation.order = 'YXZ';

  lienzo.addEventListener('pointerdown', (evento) => {
    if (puntero !== null) return; // ya hay un dedo arrastrando: se ignora el segundo
    puntero = evento.pointerId;
    xAnterior = evento.clientX;
    yAnterior = evento.clientY;
    lienzo.setPointerCapture(puntero); // seguir aunque el ratón salga de la ventana
  });

  lienzo.addEventListener('pointermove', (evento) => {
    if (!control.activo || evento.pointerId !== puntero) return;

    giroHorizontal += (evento.clientX - xAnterior) * GRADOS_POR_PIXEL;
    giroVertical += (evento.clientY - yAnterior) * GRADOS_POR_PIXEL;
    giroVertical = Math.max(-LIMITE_ARRIBA_ABAJO, Math.min(LIMITE_ARRIBA_ABAJO, giroVertical));
    xAnterior = evento.clientX;
    yAnterior = evento.clientY;

    // Three.js trabaja en radianes
    camara.rotation.y = giroHorizontal * Math.PI / 180;
    camara.rotation.x = giroVertical * Math.PI / 180;
  });

  function soltar(evento) {
    if (evento.pointerId === puntero) puntero = null;
  }
  lienzo.addEventListener('pointerup', soltar);
  lienzo.addEventListener('pointercancel', soltar);

  return control;
}
