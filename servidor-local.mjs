// Servidor mínimo para probar la app en este ordenador.
// Hace falta porque el navegador no carga los módulos de JavaScript
// si la página se abre con doble clic.
//
// Se arranca con:  node servidor-local.mjs
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const PUERTO = 8080;
const CARPETA = import.meta.dirname; // la carpeta donde está este archivo

const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
};

const servidor = createServer(async (peticion, respuesta) => {
  try {
    let ruta = decodeURIComponent(peticion.url.split('?')[0]);
    if (ruta === '/') ruta = '/index.html';

    const archivo = path.join(CARPETA, ruta);
    // Por seguridad, solo se sirven archivos de dentro de esta carpeta
    if (!archivo.startsWith(CARPETA + path.sep)) throw new Error('Ruta no permitida');

    const contenido = await readFile(archivo);
    respuesta.writeHead(200, {
      'Content-Type': TIPOS[path.extname(archivo)] ?? 'application/octet-stream',
      'Cache-Control': 'no-store', // al recargar, ver siempre la última versión
    });
    respuesta.end(contenido);
  } catch {
    respuesta.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    respuesta.end('No encontrado');
  }
});

// 127.0.0.1 = solo se puede abrir desde este mismo ordenador
servidor.listen(PUERTO, '127.0.0.1', () => {
  console.log(`Abre http://localhost:${PUERTO} en el navegador`);
});
