// Deja solo números y K, en mayúscula
export function limpiarRut(textoIngresado: string) {
  return textoIngresado.replace(/[^0-9kK]/g, '').toUpperCase();
}

// Va armando 12.345.678-5 a medida que se escribe
export function formatearRut(textoIngresado: string) {
  const textoLimpio = limpiarRut(textoIngresado).slice(0, 9);
  if (textoLimpio.length <= 1) return textoLimpio;

  const cuerpo = textoLimpio.slice(0, -1).replace(/K/g, '');
  const digitoVerificador = textoLimpio.slice(-1);
  const cuerpoConPuntos = cuerpo.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  return cuerpoConPuntos + '-' + digitoVerificador;
}

// Algoritmo módulo 11
function calcularDigitoVerificador(cuerpo: string) {
  let suma = 0;
  let multiplicador = 2;

  for (let posicion = cuerpo.length - 1; posicion >= 0; posicion--) {
    suma += Number(cuerpo[posicion]) * multiplicador;
    multiplicador = multiplicador === 7 ? 2 : multiplicador + 1;
  }

  const resultado = 11 - (suma % 11);
  if (resultado === 11) return '0';
  if (resultado === 10) return 'K';
  return String(resultado);
}

export function validarRut(textoIngresado: string) {
  const textoLimpio = limpiarRut(textoIngresado || '');
  if (textoLimpio.length < 8 || textoLimpio.length > 9) return false;

  const cuerpo = textoLimpio.slice(0, -1);
  const digitoVerificador = textoLimpio.slice(-1);
  if (!/^\d+$/.test(cuerpo)) return false;

  return calcularDigitoVerificador(cuerpo) === digitoVerificador;
}