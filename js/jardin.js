// Monta el jardín: decide qué hay y dónde. Cada modelo se fabrica en su archivo
// de la carpeta js/jardin/.
import * as THREE from '../lib/three/three.module.js';
import { colocarEnAngulo } from './geometria.js';
import { crearAzar } from './jardin/azar.js';
import { repetir, tubo } from './jardin/formas.js';
import { materialPlanta, reloj } from './jardin/material-planta.js';
import { texturaHojas, texturaFlorCerezo, texturaCorteza, texturaPiedra } from './jardin/texturas.js';
import { ponerCielo } from './jardin/cielo.js';
import { crearTerreno, crearTerraza, crearFormaRoca, alturaSuelo, RADIO_TERRAZA } from './jardin/suelo.js';
import { crearArbol, crearMata } from './jardin/arboles.js';
import { crearCesped } from './jardin/cesped.js';
import { crearMargarita, crearTulipan, crearAmapola, crearLavanda } from './jardin/flores.js';
import { crearEstanque, radioOrilla } from './jardin/estanque.js';
import { crearBanco } from './jardin/banco.js';

// En móviles y gafas se dibuja menos hierba para que vaya fluido
const ES_TACTIL = window.matchMedia('(pointer: coarse)').matches;
const MATAS_DE_HIERBA = ES_TACTIL ? 9000 : 24000;

const DIRECCION_SOL = new THREE.Vector3(-0.62, 0.62, 0.28).normalize();

// Lugares como [ángulo en grados, distancia en metros, tamaño]
const ROBLES = [
  [44, 13, 1.05], [66, 17, 1.2], [92, 12, 1.0], [128, 14, 1.1],
  [172, 13, 1.1], [-142, 15, 1.2], [-104, 12, 1.0], [-58, 14, 1.15],
];
const CEREZOS = [[-25, 10.5, 1], [108, 17, 1.1], [-78, 18, 1.1]];
const ARBUSTOS = [
  [-44, 9, 1], [-49, 9.6, 1.25], [-39, 11, 0.9], [40, 9.8, 0.9], [46, 9, 1.15], [52, 9.6, 0.95],
  [80, 8, 1.1], [86, 8.6, 0.9], [140, 8, 1.2], [148, 8.5, 0.9], [-120, 8, 1.1], [-128, 8.6, 1.3], [-85, 8.4, 1],
];
const ESTANQUE = lugar(21, 8.6);
const BANCO = lugar(-22, 7.6);

export function crearJardin(renderer) {
  const escena = new THREE.Scene();
  // Neblina: lo lejano se funde con el color del horizonte
  escena.fog = new THREE.Fog(0xc3d5e0, 25, 190);
  ponerCielo(escena, renderer, DIRECCION_SOL);
  ponerLuces(escena);

  const materialPiedra = new THREE.MeshStandardMaterial({ map: texturaPiedra(), roughness: 0.95 });
  escena.add(crearTerreno(), crearTerraza());

  const { estanque, animar: animarAgua } = crearEstanque(materialPiedra);
  estanque.position.set(ESTANQUE.x, 0, ESTANQUE.z);
  escena.add(estanque);

  const banco = crearBanco();
  banco.position.set(BANCO.x, 0, BANCO.z);
  banco.rotation.y = 0.55; // mirando hacia el estanque
  escena.add(banco);

  const piedras = ponerCamino(escena, materialPiedra);
  ponerArboles(escena);
  ponerFlores(escena);
  escena.add(crearCesped(MATAS_DE_HIERBA, (x, z) => estaLibre(x, z, piedras)));

  // main.js llama a esta función en cada fotograma
  function animar(segundos) {
    reloj.value = segundos;
    animarAgua(segundos);
  }
  return { escena, animar };
}

function ponerLuces(escena) {
  // Luz del cielo, azulada, y luz que rebota en el suelo, verdosa
  escena.add(new THREE.HemisphereLight(0xc4dcf5, 0x5f6b3c, 1.5));

  const sol = new THREE.DirectionalLight(0xffe9c4, 3.6);
  sol.position.copy(DIRECCION_SOL).multiplyScalar(50);
  // Zona donde se calculan sombras: un cuadrado de 44 metros de lado
  sol.castShadow = true;
  sol.shadow.camera.left = sol.shadow.camera.bottom = -22;
  sol.shadow.camera.right = sol.shadow.camera.top = 22;
  sol.shadow.camera.far = 100;
  sol.shadow.mapSize.set(2048, 2048);
  sol.shadow.normalBias = 0.04;
  sol.shadow.bias = -0.0005;
  escena.add(sol);
}

// Piedras planas desde la terraza hasta el banco
function ponerCamino(escena, material) {
  const curva = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.1, 0, -2.8), new THREE.Vector3(0.15, 0, -4.3),
    new THREE.Vector3(-0.8, 0, -5.8), new THREE.Vector3(-2.1, 0, -6.5),
  ]);
  const azar = crearAzar(12);
  const piedras = curva.getSpacedPoints(7).map((punto) => ({
    x: punto.x + azar(-0.06, 0.06), y: 0.015, z: punto.z,
    giro: azar(0, 6), escala: azar(0.27, 0.34),
  }));
  const camino = repetir(crearFormaRoca(3, 0.14), material, piedras);
  camino.castShadow = camino.receiveShadow = true;
  escena.add(camino);
  return piedras;
}

function ponerArboles(escena) {
  const azar = crearAzar(8);
  const corteza = new THREE.MeshLambertMaterial({ map: texturaCorteza() });
  const hojasVerdes = materialPlanta({
    mapa: texturaHojas(4, ['#5f8f35', '#4d7c2c', '#76a544', '#3f6b27', '#88b04f']), viento: 0.007,
  });
  const floresCerezo = materialPlanta({ mapa: texturaFlorCerezo(6), viento: 0.007 });

  const roble = crearArbol({
    semilla: 14, alturaTronco: 2.0, radioTronco: 0.24, laminasPorPunto: 2, tamanoLamina: 0.75,
  });
  const cerezo = crearArbol({
    semilla: 29, alturaTronco: 1.5, radioTronco: 0.17, laminasPorPunto: 2, tamanoLamina: 0.62,
  });
  plantar(roble, hojasVerdes, ROBLES);
  plantar(cerezo, floresCerezo, CEREZOS);

  function plantar(arbol, materialHojas, lista) {
    const lugares = lista.map(([angulo, distancia, escala]) => ({
      ...lugar(angulo, distancia), escala, giro: azar(0, 6),
      color: new THREE.Color(azar(0.85, 1.1), azar(0.92, 1.05), azar(0.8, 1)),
    }));
    // La madera no lleva el color al azar de las hojas
    const madera = repetir(arbol.madera, corteza, lugares.map(({ color, ...resto }) => resto));
    const hojas = repetir(arbol.hojas, materialHojas, lugares);
    madera.castShadow = madera.receiveShadow = true;
    hojas.castShadow = hojas.receiveShadow = true;
    escena.add(madera, hojas);
  }

  // Arbustos
  const arbusto = crearMata({ semilla: 3, ancho: 1.5, alto: 1.1, base: -0.1, laminas: 230, tamanoLamina: 0.34 });
  const arbustos = repetir(arbusto, hojasVerdes, ARBUSTOS.map(([angulo, distancia, escala]) => ({
    ...lugar(angulo, distancia), escala, giro: azar(0, 6),
    color: new THREE.Color(azar(0.7, 1), azar(0.85, 1), azar(0.7, 0.9)),
  })));
  arbustos.castShadow = arbustos.receiveShadow = true;
  escena.add(arbustos);

  // Bosque lejano: matas grandes, porque a esa distancia no se ven las ramas
  const lejano = crearMata({ semilla: 5, ancho: 6, alto: 6, base: 1.4, laminas: 220, tamanoLamina: 1.7 });
  const troncoLejano = tubo(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 4, 0), 0.32, 0.2, 6);
  const bosque = [];
  for (let i = 0; i < 170; i++) {
    const punto = lugar(azar(0, 360), 26 + 74 * azar());
    bosque.push({
      ...punto, y: alturaSuelo(punto.x, punto.z) - 0.3, giro: azar(0, 6), escala: azar(0.7, 1.35),
      color: new THREE.Color(azar(0.6, 0.95), azar(0.75, 0.95), azar(0.6, 0.8)),
    });
  }
  escena.add(repetir(lejano, hojasVerdes, bosque));
  escena.add(repetir(troncoLejano, corteza, bosque.map(({ color, ...resto }) => resto)));
}

function ponerFlores(escena) {
  const azar = crearAzar(41);
  const material = materialPlanta({ viento: 0.09 });
  const margarita = crearMargarita();
  const tulipanRosa = crearTulipan(0xc23b6b, 0xf59ab8);
  const tulipanAmarillo = crearTulipan(0xd98a10, 0xfbd84b);
  const tulipanRojo = crearTulipan(0x8f1320, 0xd9303a);
  const amapola = crearAmapola();
  const lavanda = crearLavanda();

  // Grupos de flores: [modelo, ángulo, distancia, cuántas, radio del grupo]
  const GRUPOS = [
    [tulipanRosa, -27, 4.0, 26, 0.65], [tulipanAmarillo, -40, 4.3, 24, 0.65], [lavanda, -52, 3.9, 20, 0.7],
    [lavanda, 17, 4.6, 18, 0.65], [tulipanRojo, 31, 4.1, 26, 0.65], [margarita, 45, 4.2, 40, 0.8],
    [margarita, -13, 5.6, 34, 0.8], [amapola, 4, 7.4, 34, 1.0], [margarita, 0, 10.5, 40, 1.4],
    [amapola, 62, 5.5, 40, 1.1], [tulipanRosa, 78, 4.2, 28, 0.7], [lavanda, 95, 4.2, 22, 0.8],
    [margarita, 120, 4.8, 40, 1.0], [tulipanAmarillo, 150, 4.4, 30, 0.8], [amapola, 180, 5.0, 36, 1.0],
    [lavanda, -150, 4.3, 22, 0.8], [tulipanRojo, -125, 4.4, 30, 0.8], [margarita, -100, 4.6, 40, 1.0],
    [amapola, -72, 5.0, 36, 1.0],
  ];

  for (const [modelo, angulo, distancia, cuantas, radio] of GRUPOS) {
    const centro = lugar(angulo, distancia);
    const lugares = [];
    for (let i = 0; i < cuantas; i++) {
      const direccion = azar(0, 2 * Math.PI);
      const separacion = radio * Math.sqrt(azar());
      lugares.push({
        x: centro.x + separacion * Math.cos(direccion),
        z: centro.z + separacion * Math.sin(direccion),
        giro: azar(0, 6), escala: azar(0.8, 1.25),
      });
    }
    const grupo = repetir(modelo, material, lugares);
    grupo.castShadow = grupo.receiveShadow = true;
    escena.add(grupo);
  }
}

// La hierba no puede salir en la terraza, en el agua ni encima de las piedras
function estaLibre(x, z, piedras) {
  if (Math.hypot(x, z) < RADIO_TERRAZA + 0.05) return false;

  const dx = x - ESTANQUE.x;
  const dz = z - ESTANQUE.z;
  if (Math.hypot(dx, dz) < radioOrilla(Math.atan2(-dz, dx)) + 0.1) return false;

  return !piedras.some((piedra) => Math.hypot(x - piedra.x, z - piedra.z) < piedra.escala);
}

// Convierte ángulo y distancia en coordenadas x, z
function lugar(angulo, distancia) {
  const punto = new THREE.Object3D();
  colocarEnAngulo(punto, angulo, distancia);
  return { x: punto.position.x, z: punto.position.z };
}
