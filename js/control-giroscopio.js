// Permite mirar alrededor moviendo el móvil, como si fuera una ventana.
import * as THREE from '../lib/three/three.module.js';
import { anguloDe } from './geometria.js';

const RADIANES = Math.PI / 180;
const EJE_X = new THREE.Vector3(1, 0, 0);
const EJE_Y = new THREE.Vector3(0, 1, 0);
const EJE_Z = new THREE.Vector3(0, 0, 1);

export function hayGiroscopio() {
  const esTactil = window.matchMedia('(pointer: coarse)').matches;
  return esTactil && 'DeviceOrientationEvent' in window;
}

// Hay que llamarla al pulsar un botón: el iPhone solo pide permiso así.
// Devuelve true si el móvil manda datos, y false si no hay permiso o sensor.
export async function activarGiroscopio(camara) {
  // Lo tienen el iPhone y los Chrome recientes. Los navegadores sin
  // requestPermission no necesitan permiso y pasan de largo.
  if (typeof DeviceOrientationEvent.requestPermission === 'function') {
    try {
      const respuesta = await DeviceOrientationEvent.requestPermission();
      if (respuesta !== 'granted') return false;
    } catch {
      return false;
    }
  }

  return new Promise((terminar) => {
    let correccion = null; // giro que pone el "frente" donde mira la persona al empezar

    function alMoverse(evento) {
      if (evento.alpha === null) return; // el aparato no tiene sensor

      const giro = giroDelMovil(evento.alpha, evento.beta, evento.gamma, anguloPantalla());
      if (correccion === null) {
        const mirada = new THREE.Vector3(0, 0, -1).applyQuaternion(giro);
        correccion = new THREE.Quaternion().setFromAxisAngle(EJE_Y, anguloDe(mirada) * RADIANES);
        terminar(true);
      }
      camara.quaternion.multiplyQuaternions(correccion, giro);
    }
    window.addEventListener('deviceorientation', alMoverse);

    // Si en 2 segundos no ha llegado ningún dato, se deja de escuchar y se sigue con el dedo
    setTimeout(() => {
      if (correccion !== null) return;
      window.removeEventListener('deviceorientation', alMoverse);
      terminar(false);
    }, 2000);
  });
}

// Convierte los tres ángulos del móvil en la orientación de la cámara.
//   alfa:  giro sobre el eje vertical
//   beta:  inclinación adelante y atrás
//   gamma: inclinación a los lados
// Un "cuaternión" guarda un giro en 3D con 4 números. Se usa en vez de tres
// ángulos porque así no hay posturas en las que el cálculo se bloquee.
export function giroDelMovil(alfa, beta, gamma, pantalla) {
  // 1. Orientación del móvil en el espacio
  const angulos = new THREE.Euler(beta * RADIANES, alfa * RADIANES, -gamma * RADIANES, 'YXZ');
  const giro = new THREE.Quaternion().setFromEuler(angulos);
  // 2. Con el móvil tumbado en la mesa, su parte de atrás mira al suelo.
  //    La cámara tiene que mirar hacia donde apunta esa parte de atrás.
  giro.multiply(new THREE.Quaternion().setFromAxisAngle(EJE_X, -90 * RADIANES));
  // 3. Si el móvil está en horizontal, se compensa el giro de la pantalla
  giro.multiply(new THREE.Quaternion().setFromAxisAngle(EJE_Z, -pantalla * RADIANES));
  return giro;
}

// 0 = móvil en vertical; 90 o 270 = en horizontal
function anguloPantalla() {
  return screen.orientation?.angle ?? window.orientation ?? 0;
}
