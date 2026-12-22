// Texturas: imágenes que se pegan sobre los modelos.
// No son fotos descargadas: las pinta este código al abrir la página.
import * as THREE from '../../lib/three/three.module.js';
import { crearAzar, ruido, ruidoDetallado, mezclar, escalonSuave } from './azar.js';

// Crea una imagen cuadrada preguntando el color de cada píxel.
// calcularColor(u, v) recibe la posición (de 0 a 1) y devuelve [rojo, verde, azul].
function pintarPixeles(tamano, calcularColor, { esColor = true } = {}) {
  const datos = new Uint8Array(tamano * tamano * 4);
  for (let y = 0; y < tamano; y++) {
    for (let x = 0; x < tamano; x++) {
      const [r, g, b] = calcularColor(x / tamano, y / tamano);
      const i = (y * tamano + x) * 4;
      datos[i] = Math.max(0, Math.min(255, r));
      datos[i + 1] = Math.max(0, Math.min(255, g));
      datos[i + 2] = Math.max(0, Math.min(255, b));
      datos[i + 3] = 255;
    }
  }
  return crearTextura(datos, tamano, esColor);
}

function crearTextura(datos, tamano, esColor) {
  const textura = new THREE.DataTexture(datos, tamano, tamano);
  textura.wrapS = textura.wrapT = THREE.RepeatWrapping; // se puede repetir como un azulejo
  textura.magFilter = THREE.LinearFilter;
  textura.minFilter = THREE.LinearMipmapLinearFilter;   // versiones pequeñas para lo lejano
  textura.generateMipmaps = true;
  textura.anisotropy = 8;                               // nitidez en superficies inclinadas
  if (esColor) textura.colorSpace = THREE.SRGBColorSpace;
  textura.needsUpdate = true;
  return textura;
}

export function texturaCesped() {
  return pintarPixeles(512, (u, v) => {
    const manchas = ruidoDetallado(u * 8, v * 8, 8);
    const fino = ruido(u * 128, v * 128, 128);
    const luz = 0.55 + 0.35 * manchas + 0.35 * fino;
    return [92 * luz, 122 * luz, 48 * luz];
  });
}

export function texturaCorteza() {
  return pintarPixeles(256, (u, v) => {
    // Vetas alargadas: mucho detalle a lo ancho y poco a lo alto
    const vetas = ruidoDetallado(u * 16, v * 4, 16);
    const fino = ruido(u * 64, v * 64, 64);
    const luz = 0.35 + 0.8 * vetas + 0.2 * fino;
    return [118 * luz, 98 * luz, 80 * luz];
  });
}

export function texturaPiedra() {
  return pintarPixeles(256, (u, v) => {
    const manchas = ruidoDetallado(u * 8, v * 8, 8);
    const fino = ruido(u * 100, v * 100, 100);
    const luz = 0.55 + 0.45 * manchas + 0.2 * fino;
    return [168 * luz, 162 * luz, 150 * luz];
  });
}

export function texturaMadera() {
  return pintarPixeles(256, (u, v) => {
    const vetas = ruidoDetallado(u * 2, v * 32, 32);
    const luz = 0.5 + 0.7 * vetas;
    return [156 * luz, 108 * luz, 68 * luz];
  });
}

// Losas irregulares para la terraza. Cada píxel pertenece a la losa cuyo centro
// está más cerca (diagrama de Voronoi). Donde hay dos centros a la misma
// distancia queda la junta.
export function texturasLosas() {
  const LOSAS = 9; // por lado
  const azar = crearAzar(5);
  const centros = Array.from({ length: LOSAS * LOSAS }, () => ({
    x: azar(0.12, 0.88), y: azar(0.12, 0.88), tono: azar(0.82, 1.12), calido: azar(-8, 10),
  }));

  function buscarLosa(u, v) {
    const cx = Math.floor(u * LOSAS);
    const cy = Math.floor(v * LOSAS);
    // Se deforma un poco la posición para que los bordes no sean rectos
    const px = u * LOSAS + 0.18 * (ruido(u * 40, v * 40) - 0.5);
    const py = v * LOSAS + 0.18 * (ruido(u * 40 + 90, v * 40) - 0.5);
    let primera = Infinity;
    let segunda = Infinity;
    let losa = null;
    for (let j = cy - 1; j <= cy + 1; j++) {
      for (let i = cx - 1; i <= cx + 1; i++) {
        const centro = centros[((i + LOSAS) % LOSAS) + ((j + LOSAS) % LOSAS) * LOSAS];
        const distancia = Math.hypot(i + centro.x - px, j + centro.y - py);
        if (distancia < primera) {
          segunda = primera;
          primera = distancia;
          losa = centro;
        } else if (distancia < segunda) {
          segunda = distancia;
        }
      }
    }
    return { losa, piedra: escalonSuave(0.05, 0.14, segunda - primera) };
  }

  const color = pintarPixeles(1024, (u, v) => {
    const { losa, piedra } = buscarLosa(u, v);
    const grano = 0.72 + 0.4 * ruidoDetallado(u * 32, v * 32, 32) + 0.12 * ruido(u * 200, v * 200);
    const luz = losa.tono * grano;
    // Mezcla entre la junta (musgo oscuro) y la losa
    return [
      mezclar(62, (178 + losa.calido) * luz, piedra),
      mezclar(74, 166 * luz, piedra),
      mezclar(40, (146 - losa.calido) * luz, piedra),
    ];
  });

  // Mapa de relieve: blanco = alto, negro = hundido
  const relieve = pintarPixeles(512, (u, v) => {
    const { piedra } = buscarLosa(u, v);
    const alto = 200 * piedra + 55 * ruidoDetallado(u * 32, v * 32, 32);
    return [alto, alto, alto];
  }, { esColor: false });

  return { color, relieve };
}

// Olas pequeñas para el agua. Cada píxel guarda hacia dónde se inclina la
// superficie ("mapa de normales"), y con eso la luz se refleja como en agua real.
export function texturaOlas() {
  const altura = (u, v) => ruidoDetallado(u * 8, v * 8, 8);
  const paso = 1 / 256;
  return pintarPixeles(256, (u, v) => {
    const pendienteX = (altura(u + paso, v) - altura(u - paso, v)) * 12;
    const pendienteY = (altura(u, v + paso) - altura(u, v - paso)) * 12;
    return [128 - 127 * pendienteX, 128 - 127 * pendienteY, 255];
  }, { esColor: false });
}

// Ramillete de hojas con fondo transparente
export function texturaHojas(semilla, colores) {
  return pintarRamillete(semilla, 95, (lapiz, azar) => {
    const largo = azar(48, 80);
    const ancho = largo * 0.27;
    lapiz.fillStyle = colores[Math.floor(azar(0, colores.length))];
    lapiz.beginPath();
    lapiz.moveTo(0, 0);
    lapiz.quadraticCurveTo(ancho, largo * 0.45, 0, largo);
    lapiz.quadraticCurveTo(-ancho, largo * 0.45, 0, 0);
    lapiz.fill();
    // Nervio central
    lapiz.strokeStyle = 'rgba(235, 245, 190, 0.35)';
    lapiz.lineWidth = 2;
    lapiz.beginPath();
    lapiz.moveTo(0, 0);
    lapiz.lineTo(0, largo * 0.9);
    lapiz.stroke();
  });
}

// Ramillete de flores de cerezo con fondo transparente
export function texturaFlorCerezo(semilla) {
  const rosas = ['#f7cfdc', '#f3b9cc', '#fbe3ea', '#eda5bd'];
  return pintarRamillete(semilla, 105, (lapiz, azar) => {
    const radio = azar(14, 22);
    lapiz.fillStyle = rosas[Math.floor(azar(0, rosas.length))];
    for (let petalo = 0; petalo < 5; petalo++) {
      lapiz.rotate(2 * Math.PI / 5);
      lapiz.beginPath();
      lapiz.ellipse(0, radio * 0.75, radio * 0.5, radio * 0.7, 0, 0, 2 * Math.PI);
      lapiz.fill();
    }
    lapiz.fillStyle = '#c4547a';
    lapiz.beginPath();
    lapiz.arc(0, 0, radio * 0.24, 0, 2 * Math.PI);
    lapiz.fill();
  });
}

function pintarRamillete(semilla, cantidad, dibujarUna) {
  const TAMANO = 512;
  const azar = crearAzar(semilla);
  const lienzo = document.createElement('canvas');
  lienzo.width = lienzo.height = TAMANO;
  const lapiz = lienzo.getContext('2d', { willReadFrequently: true });

  for (let i = 0; i < cantidad; i++) {
    const angulo = azar(0, 2 * Math.PI);
    const distancia = 170 * Math.sqrt(azar());
    lapiz.save();
    lapiz.translate(256 + distancia * Math.cos(angulo), 256 + distancia * Math.sin(angulo));
    lapiz.rotate(azar(0, 2 * Math.PI));
    dibujarUna(lapiz, azar);
    lapiz.restore();
  }

  // Lo transparente se rellena con el color medio: si quedara negro,
  // las hojas tendrían un borde oscuro.
  const datos = lapiz.getImageData(0, 0, TAMANO, TAMANO).data;
  const suma = [0, 0, 0];
  let opacos = 0;
  for (let i = 0; i < datos.length; i += 4) {
    if (datos[i + 3] < 250) continue;
    for (let c = 0; c < 3; c++) suma[c] += datos[i + c];
    opacos++;
  }
  for (let i = 0; i < datos.length; i += 4) {
    if (datos[i + 3] >= 250) continue;
    for (let c = 0; c < 3; c++) datos[i + c] = suma[c] / opacos;
  }
  return crearTextura(new Uint8Array(datos), TAMANO, true);
}
