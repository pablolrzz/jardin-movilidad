// Árboles y arbustos.
// La madera "crece" como en un árbol real: cada rama se divide en ramas más finas.
// Las hojas son láminas pequeñas con un ramillete de hojas pintado.
import * as THREE from '../../lib/three/three.module.js';
import { crearAzar } from './azar.js';
import { unir, tubo } from './formas.js';

const ARRIBA = new THREE.Vector3(0, 1, 0);

// Devuelve { madera, hojas }: las dos partes del árbol
export function crearArbol({ semilla, alturaTronco, radioTronco, laminasPorPunto, tamanoLamina }) {
  const azar = crearAzar(semilla);
  const tramos = [];
  const puntosHoja = [];

  // Función recursiva: una rama se llama a sí misma para crear sus ramas hijas.
  // nivel 3 = tronco, 2 y 1 = ramas, 0 = ramitas con hojas
  function crecer(punto, direccion, largo, radio, nivel) {
    const TRAMOS = 4;
    const nudos = [punto];

    for (let i = 0; i < TRAMOS; i++) {
      const radioFin = radio * (nivel === 3 ? 0.86 : 0.78);
      const siguiente = punto.clone().addScaledVector(direccion, largo / TRAMOS);
      tramos.push(tubo(punto, siguiente, radio, radioFin, nivel >= 2 ? 9 : 5));
      punto = siguiente;
      radio = radioFin;
      nudos.push(punto);
      // Se tuerce un poco en cada tramo; el tronco, menos que las ramas
      const curva = nivel === 3 ? 0.05 : 0.16;
      direccion = direccion.clone()
        .add(new THREE.Vector3(azar(-curva, curva), azar(-0.02, 0.12), azar(-curva, curva)))
        .normalize();
      if (nivel === 0) puntosHoja.push(punto);
    }
    if (nivel === 0) return;

    const hijas = nivel === 3 ? 6 : 4;
    const giroInicial = azar(0, 2 * Math.PI);
    for (let i = 0; i < hijas; i++) {
      // Se reparten alrededor de la rama y se abren entre 30 y 60 grados
      const alrededor = giroInicial + (i / hijas) * 2 * Math.PI + azar(-0.4, 0.4);
      const apertura = azar(0.5, 1.05);
      const lado = new THREE.Vector3(Math.cos(alrededor), 0, Math.sin(alrededor));
      const direccionHija = direccion.clone().multiplyScalar(Math.cos(apertura))
        .addScaledVector(lado, Math.sin(apertura))
        .addScaledVector(ARRIBA, 0.12)
        .normalize();
      const nudo = nudos[i % 2 === 0 ? TRAMOS : TRAMOS - 1];
      const largoHija = largo * (nivel === 3 ? 0.72 : 0.66) * azar(0.8, 1.15);
      crecer(nudo, direccionHija, largoHija, radio * 0.72, nivel - 1);
    }
  }

  // Base del tronco más ancha, como si salieran las raíces
  const suelo = new THREE.Vector3(0, -0.1, 0);
  const cuello = new THREE.Vector3(0, 0.35, 0);
  tramos.push(tubo(suelo, cuello, radioTronco * 1.7, radioTronco, 9));
  crecer(cuello, ARRIBA.clone(), alturaTronco, radioTronco, 3);

  return {
    madera: unir(tramos),
    hojas: crearLaminas(puntosHoja, laminasPorPunto, tamanoLamina, azar),
  };
}

// Mata de hojas con forma de huevo: arbustos, setos y árboles lejanos
export function crearMata({ semilla, ancho, alto, base, laminas, tamanoLamina }) {
  const azar = crearAzar(semilla);
  const puntos = [];
  for (let i = 0; i < laminas; i++) {
    const direccion = new THREE.Vector3(azar(-1, 1), azar(-1, 1), azar(-1, 1)).normalize();
    const distancia = azar(0.55, 1); // casi todas cerca de la superficie
    puntos.push(new THREE.Vector3(
      direccion.x * distancia * ancho / 2,
      base + alto / 2 + direccion.y * distancia * alto / 2,
      direccion.z * distancia * ancho / 2
    ));
  }
  return crearLaminas(puntos, 1, tamanoLamina, azar);
}

function crearLaminas(puntos, laminasPorPunto, tamano, azar) {
  const caja = new THREE.Box3().setFromPoints(puntos);
  const centro = caja.getCenter(new THREE.Vector3());
  const medio = caja.getSize(new THREE.Vector3()).multiplyScalar(0.5);
  const laminas = [];

  for (const punto of puntos) {
    for (let i = 0; i < laminasPorPunto; i++) {
      const lado = tamano * azar(0.75, 1.25);
      const lamina = new THREE.PlaneGeometry(lado, lado);
      lamina.rotateX(azar(-1.3, 1.3));
      lamina.rotateY(azar(0, 2 * Math.PI));
      lamina.translate(
        punto.x + azar(-0.25, 0.25) * tamano,
        punto.y + azar(-0.25, 0.25) * tamano,
        punto.z + azar(-0.25, 0.25) * tamano
      );
      iluminarComoCopa(lamina, centro, medio, azar(0.88, 1.12));
      laminas.push(lamina);
    }
  }
  return unir(laminas);
}

// Truco para que muchas láminas planas parezcan una copa con volumen:
// - la luz se calcula como si la copa fuera una bola (las normales apuntan hacia fuera)
// - las hojas de dentro y de abajo se oscurecen, porque les llega menos luz
function iluminarComoCopa(lamina, centro, medio, tono) {
  const posiciones = lamina.attributes.position;
  const normales = lamina.attributes.normal;
  const colores = new Float32Array(posiciones.count * 3);
  const haciaFuera = new THREE.Vector3();

  for (let i = 0; i < posiciones.count; i++) {
    haciaFuera.fromBufferAttribute(posiciones, i).sub(centro).divide(medio);
    const lejania = Math.min(1, haciaFuera.length());
    const altura = Math.max(-1, Math.min(1, haciaFuera.y));
    const luz = (0.35 + 0.65 * lejania * lejania) * (0.85 + 0.15 * altura) * tono;
    colores.fill(luz, i * 3, i * 3 + 3);

    haciaFuera.y += 0.25;
    haciaFuera.normalize();
    normales.setXYZ(i, haciaFuera.x, haciaFuera.y, haciaFuera.z);
  }
  lamina.setAttribute('color', new THREE.BufferAttribute(colores, 3));
}
