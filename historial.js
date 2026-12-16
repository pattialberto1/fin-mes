// Copias locales separadas del espacio limitado de localStorage.
window.Historial = (() => {
  let conexion;
  function abrir() {
    if (!conexion) conexion = new Promise((resolve, reject) => {
      const req = indexedDB.open('finmes-historial', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('copias', { autoIncrement: true });
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return conexion;
  }
  async function operar(accion) {
    const db = await abrir();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('copias', 'readwrite');
      const req = accion(tx.objectStore('copias'));
      tx.oncomplete = () => resolve(req.result);
      tx.onabort = () => reject(tx.error);
    });
  }
  function guardar(datos, motivo) {
    return operar(s => {
      const alta = s.add({ datos, motivo, fecha: Date.now() });
      const claves = s.getAllKeys();
      claves.onsuccess = () => claves.result.slice(0, -12).forEach(k => s.delete(k));
      return alta;
    });
  }
  return { guardar, listar: () => operar(s => s.getAll()) };
})();
