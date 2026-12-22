// Cielo con degradado, nubes y sol.
// Se calcula una sola vez y se guarda como una foto de 360 grados, para no gastar batería.
import * as THREE from '../../lib/three/three.module.js';

const VERTICES = `
  varying vec3 direccion;
  void main() {
    direccion = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
  }
`;

const COLORES = `
  uniform vec3 sol;
  varying vec3 direccion;

  float azar( vec2 p ) {
    p = fract( p * vec2( 123.34, 456.21 ) );
    p += dot( p, p + 45.32 );
    return fract( p.x * p.y );
  }
  float ruido( vec2 p ) {
    vec2 i = floor( p );
    vec2 f = fract( p );
    f = f * f * ( 3.0 - 2.0 * f );
    return mix( mix( azar( i ), azar( i + vec2( 1, 0 ) ), f.x ),
                mix( azar( i + vec2( 0, 1 ) ), azar( i + vec2( 1, 1 ) ), f.x ), f.y );
  }
  float ruidoDetallado( vec2 p ) {
    float total = 0.0;
    float fuerza = 0.5;
    for ( int i = 0; i < 6; i ++ ) {
      total += fuerza * ruido( p );
      p = p * 2.03 + 17.0;
      fuerza *= 0.5;
    }
    return total;
  }

  void main() {
    vec3 d = normalize( direccion );
    float altura = max( d.y, 0.0 );

    // Claro en el horizonte y azul arriba
    vec3 color = mix( vec3( 0.72, 0.95, 1.15 ), vec3( 0.07, 0.30, 0.95 ), pow( altura, 0.55 ) );

    // Nubes sobre un techo plano imaginario: cerca del horizonte se juntan
    vec2 techo = d.xz / ( altura + 0.12 );
    float densidad = ruidoDetallado( techo * 1.1 + 3.0 );
    float nube = smoothstep( 0.50, 0.78, densidad ) * smoothstep( 0.02, 0.22, altura );
    float haciaElSol = ruidoDetallado( techo * 1.1 + 3.0 + sol.xz * 0.12 );
    float luz = clamp( 0.85 + ( densidad - haciaElSol ) * 2.5, 0.6, 1.15 );
    color = mix( color, vec3( 1.9, 1.85, 1.8 ) * luz, nube * 0.9 );

    // Sol con resplandor
    float cercaDelSol = max( dot( d, sol ), 0.0 );
    color += vec3( 1.0, 0.85, 0.6 ) * ( 0.25 * pow( cercaDelSol, 24.0 ) + 8.0 * smoothstep( 0.9994, 0.9998, cercaDelSol ) );

    gl_FragColor = vec4( color, 1.0 );
  }
`;

export function ponerCielo(escena, renderer, direccionSol) {
  const esfera = new THREE.Mesh(
    new THREE.SphereGeometry(10, 32, 16),
    new THREE.ShaderMaterial({
      vertexShader: VERTICES,
      fragmentShader: COLORES,
      uniforms: { sol: { value: direccionSol } },
      side: THREE.BackSide, // se mira desde dentro
      toneMapped: false,
    })
  );
  const escenaCielo = new THREE.Scene();
  escenaCielo.add(esfera);

  // Seis fotos (delante, detrás, izquierda, derecha, arriba y abajo) forman el fondo
  const foto = new THREE.WebGLCubeRenderTarget(1024, { type: THREE.HalfFloatType });
  new THREE.CubeCamera(0.1, 20, foto).update(renderer, escenaCielo);
  escena.background = foto.texture;

  // El mismo cielo se usa para los reflejos del agua y la piedra
  const generador = new THREE.PMREMGenerator(renderer);
  escena.environment = generador.fromCubemap(foto.texture).texture;
  escena.environmentIntensity = 0.45;
}
