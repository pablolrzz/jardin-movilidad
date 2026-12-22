// Banco de madera hecho con listones.
import * as THREE from '../../lib/three/three.module.js';
import { unir } from './formas.js';
import { texturaMadera } from './texturas.js';

export function crearBanco() {
  const maderas = [];
  const hierros = [];

  // Un listón: medidas en metros, posición e inclinación hacia atrás
  function liston(lista, ancho, alto, fondo, x, y, z, inclinacion = 0) {
    const pieza = new THREE.BoxGeometry(ancho, alto, fondo);
    pieza.rotateX(inclinacion);
    pieza.translate(x, y, z);
    lista.push(pieza);
  }

  // Asiento
  for (let i = 0; i < 5; i++) liston(maderas, 1.6, 0.03, 0.085, 0, 0.45, 0.2 - i * 0.1);
  // Respaldo, un poco inclinado hacia atrás
  for (let i = 0; i < 4; i++) {
    liston(maderas, 1.6, 0.085, 0.028, 0, 0.58 + i * 0.11, -0.27 - i * 0.025, -0.22);
  }
  // Patas y reposabrazos a cada lado
  for (const lado of [-0.72, 0.72]) {
    liston(hierros, 0.05, 0.45, 0.05, lado, 0.22, 0.2);
    liston(hierros, 0.05, 1.0, 0.05, lado, 0.48, -0.29, -0.16);
    liston(hierros, 0.05, 0.04, 0.5, lado, 0.42, -0.02);
    liston(hierros, 0.05, 0.22, 0.05, lado, 0.56, 0.2);
    liston(maderas, 0.07, 0.035, 0.54, lado, 0.68, -0.03);
  }

  const banco = new THREE.Group();
  banco.add(
    new THREE.Mesh(unir(maderas), new THREE.MeshStandardMaterial({ map: texturaMadera(), roughness: 0.7 })),
    new THREE.Mesh(unir(hierros), new THREE.MeshStandardMaterial({ color: 0x2b2f2c, roughness: 0.5 }))
  );
  for (const parte of banco.children) parte.castShadow = parte.receiveShadow = true;
  return banco;
}
