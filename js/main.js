// Punto de entrada: junta el jardín, la cámara y el control, y dibuja sin parar.
import * as THREE from '../lib/three/three.module.js';
import { crearJardin } from './jardin.js';
import { activarControlRaton } from './control-raton.js';
import { hayGiroscopio, activarGiroscopio } from './control-giroscopio.js';
import { mantenerPantallaEncendida } from './pantalla-encendida.js';

const ALTURA_OJOS = 1.2; // metros, persona sentada

const lienzo = document.getElementById('lienzo');

// El "renderer" es quien dibuja la escena en el lienzo
const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // máximo 2, para no forzar el móvil
renderer.toneMapping = THREE.ACESFilmicToneMapping; // ajusta luces y sombras como una cámara de fotos
renderer.toneMappingExposure = 0.9;
renderer.shadowMap.enabled = true;

const { escena, animar } = crearJardin(renderer);

// El sol no se mueve, así que las sombras se calculan una sola vez
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;

// La cámara son los ojos: 60 grados de campo de visión, y ve entre 0,1 y 250 metros
const camara = new THREE.PerspectiveCamera(60, 1, 0.1, 250);
camara.position.y = ALTURA_OJOS;

const controlRaton = activarControlRaton(camara, lienzo);

function ajustarTamano() {
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  camara.aspect = window.innerWidth / window.innerHeight;
  camara.updateProjectionMatrix();
}
window.addEventListener('resize', ajustarTamano);
ajustarTamano();

const instruccion = document.getElementById('instruccion');
const botonMovil = document.getElementById('boton-movil');

if (hayGiroscopio()) {
  instruccion.textContent = 'Sujeta el móvil delante de ti y pulsa el botón';
  botonMovil.hidden = false;
} else {
  instruccion.textContent = 'Arrastra para mirar a los lados';
}

botonMovil.addEventListener('click', async () => {
  botonMovil.hidden = true;
  mantenerPantallaEncendida();
  const funciona = await activarGiroscopio(camara);
  if (funciona) {
    controlRaton.activo = false;
    instruccion.textContent = 'Mueve el móvil para mirar a los lados';
  } else {
    // Sin permiso o sin sensor se puede seguir igual, con el dedo
    instruccion.textContent = 'Arrastra con el dedo para mirar a los lados';
  }
});

// Se repite unas 60 veces por segundo. Recibe el tiempo en milisegundos.
renderer.setAnimationLoop((milisegundos) => {
  animar(milisegundos / 1000);
  renderer.render(escena, camara);
});
