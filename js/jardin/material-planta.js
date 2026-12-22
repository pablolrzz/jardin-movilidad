// Material para todo lo vegetal: hojas, hierba y flores. Añade el viento.
//
// Un "shader" es un programa pequeño que ejecuta la tarjeta gráfica para cada
// punto del modelo. Three.js ya trae los suyos; aquí se le añaden unas líneas.
import * as THREE from '../../lib/three/three.module.js';

// Segundos transcurridos. Lo actualiza jardin.js y lo leen todas las plantas.
export const reloj = { value: 0 };

const PUNTO_CON_VIENTO = `
  vec4 mvPosition = vec4( transformed, 1.0 );
  #ifdef USE_INSTANCING
    mvPosition = instanceMatrix * mvPosition; // lugar de esta planta en el jardín
  #endif

  // Dos ondas: una lenta y amplia, y otra rápida y pequeña.
  // Dependen de la posición, así que el viento "recorre" el jardín.
  float onda = sin( tiempo * 1.1 + mvPosition.x * 0.5 + mvPosition.z * 0.3 )
             + 0.35 * sin( tiempo * 2.7 + mvPosition.x * 2.1 - mvPosition.z * 1.7 );
  // position.y es la altura: la base no se mueve y la punta es lo que más
  mvPosition.x += onda * viento * position.y;
  mvPosition.z += onda * viento * position.y * 0.5;

  mvPosition = modelViewMatrix * mvPosition;
  gl_Position = projectionMatrix * mvPosition;
`;

export function materialPlanta({ mapa = null, viento = 0 }) {
  const material = new THREE.MeshLambertMaterial({
    map: mapa,
    vertexColors: true,
    side: THREE.DoubleSide,           // las hojas se ven por las dos caras
    alphaTest: mapa ? 0.4 : 0,        // no dibujar las partes transparentes
    alphaToCoverage: mapa !== null,   // bordes de las hojas suaves
  });

  material.onBeforeCompile = (shader) => {
    shader.uniforms.tiempo = reloj;
    shader.uniforms.viento = { value: viento };
    shader.vertexShader = 'uniform float tiempo;\nuniform float viento;\n'
      + shader.vertexShader.replace('#include <project_vertex>', PUNTO_CON_VIENTO);
    // Iluminar las dos caras igual: por una hoja fina pasa la luz
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal = normalize( vNormal );'
    );
  };
  return material;
}
