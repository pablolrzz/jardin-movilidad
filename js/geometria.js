// Ángulos alrededor de la persona, que está sentada en el centro (0, 0).
// En grados: 0 = de frente, positivo = derecha, negativo = izquierda.
//
// En Three.js: x va hacia la derecha, y hacia arriba, y el frente es -z.

// Coloca un objeto a cierto ángulo y distancia (metros). Altura sobre el suelo.
export function colocarEnAngulo(objeto, angulo, distancia, altura = 0) {
  const radianes = angulo * Math.PI / 180;
  objeto.position.x = distancia * Math.sin(radianes);
  objeto.position.y = altura;
  objeto.position.z = -distancia * Math.cos(radianes);
}

// Lo contrario: a partir de una dirección (x, y, z), dice a qué ángulo apunta
export function anguloDe(direccion) {
  return Math.atan2(direccion.x, -direccion.z) * 180 / Math.PI;
}
