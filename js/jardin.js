// Construye el jardín con formas sencillas: esferas, cilindros y círculos.
import * as THREE from '../lib/three/three.module.js';
import { colocarEnAngulo } from './geometria.js';

const COLOR_CIELO = 0xbfe3f5;

// Cada árbol: [ángulo en grados, distancia en metros, tamaño]
const ARBOLES = [
  [-20, 13, 1.1], [14, 16, 1.3], [38, 11, 1.0], [62, 14, 1.2],
  [88, 10, 0.9], [115, 13, 1.2], [145, 11, 1.0], [178, 14, 1.3],
  [-150, 11, 1.0], [-118, 14, 1.2], [-90, 11, 1.1], [-66, 13, 1.0],
  [-43, 10, 0.9],
];

// Cada colina: [ángulo, distancia, radio]
const COLINAS = [
  [-35, 55, 22], [20, 60, 26], [80, 55, 20], [140, 60, 25],
  [-160, 55, 22], [-95, 60, 26],
];

// Cada nube: [ángulo, distancia, altura]
const NUBES = [
  [-30, 40, 17], [25, 45, 20], [85, 40, 18], [150, 45, 19], [-100, 42, 18],
];

const COLORES_FLORES = [0xe8505b, 0xf9d56e, 0xffffff, 0xb565c9];

export function crearJardin() {
  const escena = new THREE.Scene();
  escena.background = new THREE.Color(COLOR_CIELO);
  // Niebla suave: lo lejano se funde con el cielo entre 25 y 90 metros
  escena.fog = new THREE.Fog(COLOR_CIELO, 25, 90);

  ponerLuces(escena);
  ponerSuelo(escena);

  for (const [angulo, distancia, tamano] of ARBOLES) {
    const arbol = crearArbol();
    arbol.scale.setScalar(tamano);
    colocarEnAngulo(arbol, angulo, distancia);
    escena.add(arbol);
  }

  for (const [angulo, distancia, radio] of COLINAS) {
    const colina = crearEsfera(radio, 0x8fbf7a);
    colina.scale.y = 0.35; // se aplasta para que parezca una colina
    colocarEnAngulo(colina, angulo, distancia);
    escena.add(colina);
  }

  for (const [angulo, distancia, altura] of NUBES) {
    const nube = crearNube();
    colocarEnAngulo(nube, angulo, distancia, altura);
    escena.add(nube);
  }

  // 48 flores repartidas en círculo, a distancias entre 4 y 7 metros
  for (let i = 0; i < 48; i++) {
    const flor = crearFlor(COLORES_FLORES[i % COLORES_FLORES.length]);
    colocarEnAngulo(flor, i * 7.5, 4 + (i * 5 % 7) * 0.5);
    escena.add(flor);
  }

  return escena;
}

function ponerLuces(escena) {
  // Luz general: azulada desde el cielo y verdosa desde el suelo
  escena.add(new THREE.HemisphereLight(0xffffff, 0x88aa77, 2));
  // El sol: una luz que viene de una dirección
  const sol = new THREE.DirectionalLight(0xfff1d0, 2);
  sol.position.set(10, 20, 5);
  escena.add(sol);
}

function ponerSuelo(escena) {
  const cesped = crearCirculo(100, 0x7dbb62);
  escena.add(cesped);

  // Terraza clara bajo la silla, un poco más alta para que no se mezcle con el césped
  const terraza = crearCirculo(2.5, 0xd9c9a8);
  terraza.position.y = 0.02;
  escena.add(terraza);
}

function crearArbol() {
  const arbol = new THREE.Group();

  const tronco = crearCilindro(0.2, 2, 0x7a5636);
  tronco.position.y = 1;

  const copaGrande = crearEsfera(1.4, 0x4f9150);
  copaGrande.position.y = 3;

  const copaPequena = crearEsfera(0.9, 0x62a55d);
  copaPequena.position.set(0.7, 3.8, 0.3);

  const sombra = crearCirculo(1.5, 0x5f9a4b);
  sombra.position.y = 0.01;

  arbol.add(tronco, copaGrande, copaPequena, sombra);
  return arbol;
}

function crearFlor(color) {
  const flor = new THREE.Group();

  const tallo = crearCilindro(0.015, 0.35, 0x3f7d3a);
  tallo.position.y = 0.175;

  const petalos = crearEsfera(0.09, color);
  petalos.position.y = 0.38;

  flor.add(tallo, petalos);
  return flor;
}

function crearNube() {
  const nube = new THREE.Group();
  for (const [x, radio] of [[-2.2, 1.5], [0, 2.2], [2.3, 1.6]]) {
    const bola = crearEsfera(radio, 0xffffff);
    bola.position.x = x;
    bola.material.emissive.set(0x999999); // brilla un poco, para que no se vea verdosa por debajo
    nube.add(bola);
  }
  nube.scale.y = 0.6;
  return nube;
}

// --- Formas básicas. Una "malla" (Mesh) es una forma más el material que la pinta. ---

function crearEsfera(radio, color) {
  return new THREE.Mesh(
    new THREE.SphereGeometry(radio, 16, 12),
    new THREE.MeshLambertMaterial({ color })
  );
}

function crearCilindro(radio, altura, color) {
  return new THREE.Mesh(
    new THREE.CylinderGeometry(radio, radio, altura, 8),
    new THREE.MeshLambertMaterial({ color })
  );
}

function crearCirculo(radio, color) {
  const circulo = new THREE.Mesh(
    new THREE.CircleGeometry(radio, 48),
    new THREE.MeshLambertMaterial({ color })
  );
  circulo.rotation.x = -Math.PI / 2; // nace de pie, lo tumbamos en el suelo
  return circulo;
}
