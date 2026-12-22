// Evita que el móvil apague la pantalla mientras se usa la app.
// Hace falta porque se mira moviendo el móvil, sin tocarlo.
export function mantenerPantallaEncendida() {
  async function pedir() {
    try {
      await navigator.wakeLock.request('screen');
    } catch {
      // Algunos móviles no lo permiten (por ejemplo, con poca batería). No pasa nada.
    }
  }
  pedir();

  // Al cambiar de aplicación se pierde, así que se vuelve a pedir al regresar
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') pedir();
  });
}
