// Estanque con agua que refleja el cielo, rocas en la orilla y nenúfares.
import * as THREE from '../../lib/three/three.module.js';
import { crearAzar } from './azar.js';
import { repetir, unir, pintar } from './formas.js';
import { crearFormaRoca } from './suelo.js';
import { texturaOlas } from './texturas.js';

// Distancia del centro a la orilla en cada dirección: un óvalo irregular
export function radioOrilla(angulo) {
  const ovalo = 1 / Math.hypot(Math.cos(angulo) / 2.7, Math.sin(angulo) / 1.9);
  return ovalo * (1 + 0.09 * Math.sin(3 * angulo + 1) + 0.05 * Math.sin(5 * angulo));
}

export function crearEstanque(materialPiedra) {
  const azar = crearAzar(33);
  const estanque = new THREE.Group();

  // Agua
  const contorno = [];
  for (let i = 0; i < 64; i++) {
    const angulo = i / 64 * 2 * Math.PI;
    const radio = radioOrilla(angulo);
    contorno.push(new THREE.Vector2(radio * Math.cos(angulo), radio * Math.sin(angulo)));
  }
  const olas = texturaOlas();
  olas.repeat.set(0.45, 0.45);
  const agua = new THREE.Mesh(
    new THREE.ShapeGeometry(new THREE.Shape(contorno)),
    new THREE.MeshStandardMaterial({
      color: 0x16332e, roughness: 0.06, envMapIntensity: 2.2,
      normalMap: olas, normalScale: new THREE.Vector2(0.12, 0.12),
    })
  );
  agua.rotation.x = -Math.PI / 2;
  agua.position.y = 0.04;
  agua.receiveShadow = true;
  estanque.add(agua);

  // Rocas de la orilla, de tres formas distintas
  for (let forma = 0; forma < 3; forma++) {
    const lugares = [];
    for (let i = forma; i < 42; i += 3) {
      const angulo = (i + azar(-0.3, 0.3)) / 42 * 2 * Math.PI;
      // En Three.js el eje z apunta al revés que el dibujo del contorno
      const radio = radioOrilla(-angulo) + azar(0.02, 0.16);
      lugares.push({
        x: radio * Math.cos(angulo), y: azar(0, 0.05), z: radio * Math.sin(angulo),
        giro: azar(0, 6), escala: azar(0.16, 0.34),
        color: new THREE.Color().setScalar(azar(0.7, 1.05)),
      });
    }
    const rocas = repetir(crearFormaRoca(forma * 7), materialPiedra, lugares);
    rocas.castShadow = rocas.receiveShadow = true;
    estanque.add(rocas);
  }

  // Nenúfares: hojas redondas con un corte
  const hoja = new THREE.CircleGeometry(1, 28, 0.25, 2 * Math.PI - 0.5);
  hoja.rotateX(-Math.PI / 2);
  const lugaresHoja = [];
  for (const [x, z] of [[-1.2, 0.3], [-0.9, 0.62], [-1.5, 0.7], [-0.75, 0.15], [1.1, -0.5], [1.45, -0.2], [0.9, -0.85], [0.2, 0.9]]) {
    lugaresHoja.push({
      x, y: 0.052 + azar(0, 0.006), z, giro: azar(0, 6), escala: azar(0.15, 0.24),
      color: new THREE.Color().setScalar(azar(0.85, 1.15)),
    });
  }
  const hojas = repetir(
    hoja, new THREE.MeshStandardMaterial({ color: 0x4f7d35, roughness: 0.45 }), lugaresHoja
  );
  hojas.receiveShadow = true;
  estanque.add(hojas);

  const nenufares = repetir(
    crearNenufar(),
    new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }),
    [{ x: -1.0, y: 0.06, z: 0.42 }, { x: 1.25, y: 0.06, z: -0.42, giro: 1, escala: 0.85 }]
  );
  estanque.add(nenufares);

  // Mover despacio la textura hace que el agua parezca viva
  function animar(segundos) {
    olas.offset.set(segundos * 0.012, segundos * 0.008);
  }
  return { estanque, animar };
}

function crearNenufar() {
  const petalos = [];
  // Tres coronas de pétalos: la de fuera más abierta y la de dentro más cerrada
  for (const [cantidad, inclinacion, largo] of [[10, 1.15, 0.13], [8, 0.8, 0.12], [6, 0.4, 0.1]]) {
    for (let i = 0; i < cantidad; i++) {
      const petalo = new THREE.SphereGeometry(1, 8, 6);
      petalo.scale(0.026, largo / 2, 0.007);
      petalo.translate(0, largo / 2, 0);
      petalo.rotateX(inclinacion);
      petalo.rotateY(i / cantidad * 2 * Math.PI + inclinacion);
      petalos.push(pintar(petalo, 0xe98fb0, 0xfdeaf0));
    }
  }
  const centro = new THREE.SphereGeometry(0.02, 8, 6);
  centro.translate(0, 0.03, 0);
  petalos.push(pintar(centro, 0xe0a21c, 0xf7cf4a));
  return unir(petalos);
}
