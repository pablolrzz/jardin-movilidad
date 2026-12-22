// Punto de entrada: junta el jardín, la cámara y el control, y dibuja sin parar.
import * as THREE from '../lib/three/three.module.js';
import { crearJardin } from './jardin.js';
import { activarControlRaton } from './control-raton.js';

const ALTURA_OJOS = 1.2; // metros, persona sentada

const lienzo = document.getElementById('lienzo');

// El "renderer" es quien dibuja la escena en el lienzo
const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // máximo 2, para no forzar el móvil

const escena = crearJardin();

// La cámara son los ojos: 70 grados de campo de visión, y ve entre 0,1 y 200 metros
const camara = new THREE.PerspectiveCamera(70, 1, 0.1, 200);
camara.position.y = ALTURA_OJOS;

activarControlRaton(camara, lienzo);

function ajustarTamano() {
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  camara.aspect = window.innerWidth / window.innerHeight;
  camara.updateProjectionMatrix();
}
window.addEventListener('resize', ajustarTamano);
ajustarTamano();

// Se repite unas 60 veces por segundo
renderer.setAnimationLoop(() => {
  renderer.render(escena, camara);
});
