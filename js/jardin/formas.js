// Herramientas para fabricar modelos a partir de piezas.
import * as THREE from '../../lib/three/three.module.js';

// Pinta una pieza: un color abajo y, si se quiere, otro arriba, con degradado
export function pintar(geometria, colorAbajo, colorArriba = colorAbajo) {
  const abajo = new THREE.Color(colorAbajo);
  const arriba = new THREE.Color(colorArriba);
  const mezcla = new THREE.Color();

  geometria.computeBoundingBox();
  const { min, max } = geometria.boundingBox;
  const alto = max.y - min.y || 1;

  const posiciones = geometria.attributes.position;
  const colores = new Float32Array(posiciones.count * 3);
  for (let i = 0; i < posiciones.count; i++) {
    mezcla.lerpColors(abajo, arriba, (posiciones.getY(i) - min.y) / alto);
    mezcla.toArray(colores, i * 3);
  }
  geometria.setAttribute('color', new THREE.BufferAttribute(colores, 3));
  return geometria;
}

// Junta muchas piezas en una sola. La tarjeta gráfica dibuja mucho más rápido
// un objeto grande que cien pequeños.
export function unir(piezas) {
  const sueltas = piezas.map((pieza) => (pieza.index ? pieza.toNonIndexed() : pieza));
  const resultado = new THREE.BufferGeometry();

  for (const nombre of ['position', 'normal', 'uv', 'color']) {
    if (sueltas.some((pieza) => !pieza.attributes[nombre])) continue;
    const listas = sueltas.map((pieza) => pieza.attributes[nombre].array);
    const datos = new Float32Array(listas.reduce((suma, lista) => suma + lista.length, 0));
    let posicion = 0;
    for (const lista of listas) {
      datos.set(lista, posicion);
      posicion += lista.length;
    }
    const numerosPorPunto = sueltas[0].attributes[nombre].itemSize;
    resultado.setAttribute(nombre, new THREE.BufferAttribute(datos, numerosPorPunto));
  }
  return resultado;
}

// Dibuja el mismo modelo en muchos lugares de una sola vez ("InstancedMesh").
// Cada lugar: { x, y, z, giro, escala, color }
export function repetir(geometria, material, lugares) {
  const malla = new THREE.InstancedMesh(geometria, material, lugares.length);
  const molde = new THREE.Object3D();
  lugares.forEach((lugar, i) => {
    molde.position.set(lugar.x, lugar.y ?? 0, lugar.z);
    molde.rotation.y = lugar.giro ?? 0;
    molde.scale.setScalar(lugar.escala ?? 1);
    molde.updateMatrix();
    malla.setMatrixAt(i, molde.matrix);
    if (lugar.color) malla.setColorAt(i, lugar.color);
  });
  return malla;
}

// Un tubo que va de un punto a otro y se puede estrechar (ramas, tallos)
export function tubo(desde, hasta, radioInicio, radioFin, lados = 6) {
  const direccion = new THREE.Vector3().subVectors(hasta, desde);
  const largo = direccion.length();
  const geometria = new THREE.CylinderGeometry(radioFin, radioInicio, largo, lados, 1, true);
  const giro = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0), direccion.normalize()
  );
  geometria.applyQuaternion(giro);
  geometria.translate((desde.x + hasta.x) / 2, (desde.y + hasta.y) / 2, (desde.z + hasta.z) / 2);
  return geometria;
}
