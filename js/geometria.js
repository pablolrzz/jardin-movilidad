// Coloca un objeto alrededor de la persona, que está sentada en el centro (0, 0).
//   angulo:    en grados. 0 = de frente, positivo = derecha, negativo = izquierda.
//   distancia: en metros.
//   altura:    en metros sobre el suelo.
//
// En Three.js: x va hacia la derecha, y hacia arriba, y el frente es -z.
export function colocarEnAngulo(objeto, angulo, distancia, altura = 0) {
  const radianes = angulo * Math.PI / 180;
  objeto.position.x = distancia * Math.sin(radianes);
  objeto.position.y = altura;
  objeto.position.z = -distancia * Math.cos(radianes);
}
