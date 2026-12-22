// Flores con pétalos: margaritas, tulipanes, amapolas y lavanda.
import * as THREE from '../../lib/three/three.module.js';
import { crearAzar } from './azar.js';
import { pintar, unir, tubo } from './formas.js';

const GRADOS = Math.PI / 180;
const VERDE_OSCURO = 0x2f4d1c;
const VERDE = 0x5d8a3a;

export function crearMargarita() {
  const piezas = [tallo(0.34)];
  piezas.push(...corola({
    petalos: 12, largo: 0.075, ancho: 0.03, abreAlInicio: 70, abreAlFinal: 100,
    altura: 0.34, colorBase: 0xe9e6d8, colorPunta: 0xffffff,
  }));
  const boton = new THREE.SphereGeometry(0.022, 10, 6);
  boton.scale(1, 0.6, 1);
  boton.translate(0, 0.348, 0);
  piezas.push(pintar(boton, 0xc98a12, 0xf5c531));
  piezas.push(...hojasDelTallo(3, 0.14, 0.022));
  return unir(piezas);
}

export function crearTulipan(colorBase, colorPunta) {
  const piezas = [tallo(0.4, 0.008)];
  // Pétalos que salen hacia fuera y luego se cierran: forman una copa
  piezas.push(...corola({
    petalos: 6, largo: 0.13, ancho: 0.075, abreAlInicio: 62, abreAlFinal: -28,
    altura: 0.4, colorBase, colorPunta,
  }));
  piezas.push(...hojasDelTallo(3, 0.3, 0.045));
  return unir(piezas);
}

export function crearAmapola() {
  const piezas = [tallo(0.42, 0.004)];
  piezas.push(...corola({
    petalos: 5, largo: 0.095, ancho: 0.1, abreAlInicio: 80, abreAlFinal: -5,
    altura: 0.42, colorBase: 0xb01a0a, colorPunta: 0xff5a36,
  }));
  const boton = new THREE.SphereGeometry(0.014, 8, 6);
  boton.translate(0, 0.432, 0);
  piezas.push(pintar(boton, 0x1c1a14, 0x3a4424));
  piezas.push(...hojasDelTallo(3, 0.16, 0.025));
  return unir(piezas);
}

// Una mata de lavanda: varias espigas llenas de florecitas
export function crearLavanda() {
  const azar = crearAzar(9);
  const piezas = [];
  for (let espiga = 0; espiga < 7; espiga++) {
    const punta = new THREE.Vector3(azar(-0.16, 0.16), azar(0.42, 0.56), azar(-0.16, 0.16));
    const base = new THREE.Vector3(punta.x * 0.25, 0, punta.z * 0.25);
    piezas.push(pintar(tubo(base, punta, 0.004, 0.003, 3), VERDE_OSCURO, 0x8aa06a));
    for (let i = 0; i < 9; i++) {
      const flor = new THREE.OctahedronGeometry(0.016 - i * 0.001);
      const lugar = base.clone().lerp(punta, 0.66 + i * 0.042);
      flor.translate(lugar.x + azar(-0.008, 0.008), lugar.y, lugar.z + azar(-0.008, 0.008));
      piezas.push(pintar(flor, 0x5a3f96, 0x9d83d8));
    }
  }
  return unir(piezas);
}

function tallo(alto, radio = 0.005) {
  const geometria = tubo(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, alto, 0), radio, radio, 5);
  return pintar(geometria, VERDE_OSCURO, VERDE);
}

function hojasDelTallo(cantidad, largo, ancho) {
  const hojas = [];
  for (let i = 0; i < cantidad; i++) {
    const hoja = petalo(largo, ancho, 12, 60);
    hoja.rotateY(i / cantidad * 2 * Math.PI + 0.5);
    hojas.push(pintar(hoja, VERDE_OSCURO, 0x6f9a48));
  }
  return hojas;
}

// Un círculo de pétalos iguales alrededor del tallo
function corola({ petalos, largo, ancho, abreAlInicio, abreAlFinal, altura, colorBase, colorPunta }) {
  const lista = [];
  for (let i = 0; i < petalos; i++) {
    // Uno sí y uno no, un poco más pequeño: así no quedan todos en el mismo plano
    const escala = i % 2 === 0 ? 1 : 0.9;
    const pieza = petalo(largo * escala, ancho, abreAlInicio, abreAlFinal);
    pintarALoLargo(pieza, colorBase, colorPunta);
    pieza.rotateY(i / petalos * 2 * Math.PI);
    pieza.translate(0, altura, 0);
    lista.push(pieza);
  }
  return lista;
}

// Un pétalo es una lámina curvada. Su inclinación cambia poco a poco desde la base
// hasta la punta: 0 grados = vertical, 90 = horizontal hacia fuera, negativo = se cierra.
function petalo(largo, ancho, abreAlInicio, abreAlFinal) {
  const PASOS = 4;
  const geometria = new THREE.PlaneGeometry(1, 1, 2, PASOS);
  const posiciones = geometria.attributes.position;
  let fuera = 0;
  let alto = 0;

  for (let fila = 0; fila <= PASOS; fila++) {
    const t = fila / PASOS; // 0 en la base, 1 en la punta
    const mitad = ancho / 2 * Math.pow(Math.sin(Math.PI * (0.1 + 0.85 * t)), 0.7);
    for (let columna = 0; columna < 3; columna++) {
      const i = (PASOS - fila) * 3 + columna; // PlaneGeometry numera de arriba abajo
      const lado = columna - 1;               // -1, 0, 1
      // Los bordes se curvan hacia dentro, como una cuchara
      posiciones.setXYZ(i, lado * mitad, alto + Math.abs(lado) * mitad * 0.15, fuera - Math.abs(lado) * mitad * 0.2);
    }
    const inclinacion = (abreAlInicio + (abreAlFinal - abreAlInicio) * t) * GRADOS;
    fuera += Math.sin(inclinacion) * largo / PASOS;
    alto += Math.cos(inclinacion) * largo / PASOS;
  }
  geometria.computeVertexNormals();
  return geometria;
}

function pintarALoLargo(pieza, colorBase, colorPunta) {
  const base = new THREE.Color(colorBase);
  const punta = new THREE.Color(colorPunta);
  const uv = pieza.attributes.uv; // la segunda coordenada va de 0 (base) a 1 (punta)
  const colores = [];
  for (let i = 0; i < uv.count; i++) {
    const color = new THREE.Color().lerpColors(base, punta, uv.getY(i));
    colores.push(color.r, color.g, color.b);
  }
  pieza.setAttribute('color', new THREE.Float32BufferAttribute(colores, 3));
}
