// Hierba: miles de matas pequeñas que se mueven con el viento.
import * as THREE from '../../lib/three/three.module.js';
import { crearAzar, ruidoDetallado } from './azar.js';
import { repetir } from './formas.js';
import { materialPlanta } from './material-planta.js';

const DESDE = 2.4;  // metros
const HASTA = 17;
const SECTORES = 8; // el césped se parte en 8 porciones: solo se dibujan las que se ven

export function crearCesped(cantidad, estaLibre) {
  const azar = crearAzar(21);
  const mata = crearMataHierba(azar);
  const material = materialPlanta({ viento: 0.16 });
  const cesped = new THREE.Group();

  for (let sector = 0; sector < SECTORES; sector++) {
    const lugares = [];
    for (let i = 0; i < cantidad / SECTORES; i++) {
      const angulo = (sector + azar()) / SECTORES * 2 * Math.PI;
      const distancia = DESDE + (HASTA - DESDE) * Math.pow(azar(), 0.8);
      const x = distancia * Math.cos(angulo);
      const z = distancia * Math.sin(angulo);
      if (!estaLibre(x, z)) continue;

      // Zonas más verdes y zonas más secas
      const manchas = ruidoDetallado(x * 0.35 + 50, z * 0.35 + 50);
      lugares.push({
        x, z,
        giro: azar(0, 2 * Math.PI),
        escala: azar(0.7, 1.25) * (0.75 + 0.5 * manchas),
        color: new THREE.Color(0.75 + 0.5 * manchas, azar(0.85, 1.1), 0.8),
      });
    }
    const porcion = repetir(mata, material, lugares);
    porcion.receiveShadow = true;
    cesped.add(porcion);
  }
  return cesped;
}

// Una mata: 7 briznas curvadas. Cada brizna tiene 5 puntos y 3 triángulos.
function crearMataHierba(azar) {
  const puntos = [];
  const colores = [];
  const triangulos = [];
  const abajo = new THREE.Color(0x2c4016);
  const arriba = new THREE.Color(0x8fae4a);

  for (let brizna = 0; brizna < 7; brizna++) {
    const angulo = azar(0, 2 * Math.PI);
    const alto = azar(0.09, 0.2);
    const curva = azar(0.02, 0.09);
    const ancho = azar(0.006, 0.01);
    const baseX = azar(-0.09, 0.09);
    const baseZ = azar(-0.09, 0.09);
    const primero = puntos.length / 3;

    // [altura de 0 a 1, lado]: dos abajo, dos en medio y la punta
    for (const [t, lado] of [[0, -1], [0, 1], [0.55, -0.8], [0.55, 0.8], [1, 0]]) {
      const inclinacion = curva * t * t;
      puntos.push(
        baseX + Math.cos(angulo) * inclinacion - Math.sin(angulo) * ancho * lado,
        alto * t,
        baseZ + Math.sin(angulo) * inclinacion + Math.cos(angulo) * ancho * lado
      );
      const color = new THREE.Color().lerpColors(abajo, arriba, t);
      colores.push(color.r, color.g, color.b);
    }
    triangulos.push(0, 1, 2, 1, 3, 2, 2, 3, 4);
    for (let i = triangulos.length - 9; i < triangulos.length; i++) triangulos[i] += primero;
  }

  const mata = new THREE.BufferGeometry();
  mata.setAttribute('position', new THREE.Float32BufferAttribute(puntos, 3));
  mata.setAttribute('color', new THREE.Float32BufferAttribute(colores, 3));
  // Todas las briznas reciben la luz como el suelo, mirando hacia arriba
  const normales = puntos.map((_, i) => (i % 3 === 1 ? 1 : 0));
  mata.setAttribute('normal', new THREE.Float32BufferAttribute(normales, 3));
  mata.setIndex(triangulos);
  return mata;
}
