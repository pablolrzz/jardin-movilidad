// Números al azar "con semilla", como rng(semilla) en MATLAB:
// con la misma semilla salen siempre los mismos números.
// Así el jardín parece natural, pero es idéntico cada vez que se abre.
export function crearAzar(semilla) {
  let numero = semilla;
  return function azar(minimo = 0, maximo = 1) {
    numero = (numero * 16807) % 2147483647;
    return minimo + (maximo - minimo) * (numero / 2147483647);
  };
}

// Tabla de 256 x 256 valores al azar, que usa la función ruido()
const TAMANO_TABLA = 256;
const azarTabla = crearAzar(77);
const tabla = Float32Array.from({ length: TAMANO_TABLA * TAMANO_TABLA }, () => azarTabla());

// Ruido suave entre 0 y 1: puntos cercanos dan valores parecidos.
// Sirve para manchas de césped, vetas, colinas... Se repite cada "periodo" unidades.
export function ruido(x, y, periodo = TAMANO_TABLA) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const u = suavizar(x - x0);
  const v = suavizar(y - y0);
  const valor = (i, j) => tabla[modulo(i, periodo) + modulo(j, periodo) * TAMANO_TABLA];

  const abajo = mezclar(valor(x0, y0), valor(x0 + 1, y0), u);
  const arriba = mezclar(valor(x0, y0 + 1), valor(x0 + 1, y0 + 1), u);
  return mezclar(abajo, arriba, v);
}

// Suma de 4 ruidos, cada uno con el doble de detalle y la mitad de fuerza
export function ruidoDetallado(x, y, periodo = 32) {
  let total = 0;
  let fuerza = 0.5;
  for (let i = 0; i < 4; i++) {
    total += fuerza * ruido(x, y, periodo);
    x *= 2;
    y *= 2;
    periodo *= 2;
    fuerza /= 2;
  }
  return total / 0.9375; // para que el máximo sea 1
}

export function mezclar(a, b, t) {
  return a + (b - a) * t;
}

// 0 por debajo de "inicio", 1 por encima de "fin" y una subida suave en medio
export function escalonSuave(inicio, fin, valor) {
  return suavizar(Math.max(0, Math.min(1, (valor - inicio) / (fin - inicio))));
}

function suavizar(t) {
  return t * t * (3 - 2 * t);
}

function modulo(a, n) {
  return ((a % n) + n) % n;
}
