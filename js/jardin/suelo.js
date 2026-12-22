// Terreno, terraza de losas, piedras del camino y rocas.
import * as THREE from '../../lib/three/three.module.js';
import { ruido, ruidoDetallado, escalonSuave } from './azar.js';
import { texturaCesped, texturasLosas } from './texturas.js';

export const RADIO_TERRAZA = 2.4; // metros

// Altura del terreno: llano cerca de la persona y con colinas a lo lejos
export function alturaSuelo(x, z) {
  const distancia = Math.hypot(x, z);
  const colinas = escalonSuave(16, 90, distancia);
  return colinas * 16 * ruidoDetallado(x * 0.025 + 40, z * 0.025 + 40);
}

export function crearTerreno() {
  // Anillos alrededor de la persona, muy juntos cerca y más separados lejos
  const geometria = new THREE.RingGeometry(0.001, 1, 96, 60);
  geometria.rotateX(-Math.PI / 2);
  const posiciones = geometria.attributes.position;
  const uv = geometria.attributes.uv;
  const colores = [];

  for (let i = 0; i < posiciones.count; i++) {
    const cerca = Math.hypot(posiciones.getX(i), posiciones.getZ(i)); // de 0 a 1
    const x = posiciones.getX(i) * 170 * cerca;
    const z = posiciones.getZ(i) * 170 * cerca;
    posiciones.setXYZ(i, x, alturaSuelo(x, z), z);
    uv.setXY(i, x / 2.5, z / 2.5); // la textura se repite cada 2,5 metros
    const tono = 0.8 + 0.4 * ruidoDetallado(x * 0.12 + 50, z * 0.12 + 50);
    colores.push(tono, tono, tono * 0.9);
  }
  geometria.setAttribute('color', new THREE.Float32BufferAttribute(colores, 3));
  geometria.computeVertexNormals();

  const terreno = new THREE.Mesh(
    geometria,
    new THREE.MeshLambertMaterial({ map: texturaCesped(), vertexColors: true })
  );
  terreno.receiveShadow = true;
  return terreno;
}

export function crearTerraza() {
  const { color, relieve } = texturasLosas();
  const terraza = new THREE.Mesh(
    new THREE.CylinderGeometry(RADIO_TERRAZA, RADIO_TERRAZA + 0.03, 0.06, 72),
    new THREE.MeshStandardMaterial({ map: color, bumpMap: relieve, bumpScale: 3, roughness: 0.9 })
  );
  terraza.position.y = 0.03;
  terraza.receiveShadow = true;
  return terraza;
}

// Una roca: una esfera deformada con ruido
export function crearFormaRoca(semilla, aplastada = 0.65) {
  const geometria = new THREE.SphereGeometry(1, 28, 18);
  const posiciones = geometria.attributes.position;
  const punto = new THREE.Vector3();
  for (let i = 0; i < posiciones.count; i++) {
    punto.fromBufferAttribute(posiciones, i);
    const bultos = ruido(punto.x * 1.6 + punto.y + semilla + 20, punto.z * 1.6 - punto.y + 20)
      + 0.35 * ruido(punto.x * 5 + punto.y * 3 + semilla + 40, punto.z * 5 + 40);
    punto.multiplyScalar(0.65 + 0.5 * bultos);
    posiciones.setXYZ(i, punto.x, punto.y * aplastada, punto.z);
  }
  geometria.computeVertexNormals();
  return geometria;
}
