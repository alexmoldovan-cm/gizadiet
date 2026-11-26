// Sesión familiar: una cookie httpOnly firmada con HMAC-SHA256 (Web Crypto),
// válida 90 días. Sin usuarios: quien sabe el PIN, entra.
//
// Formato del valor: "<caducidad en ms>.<firma base64url>"

export const COOKIE_SESION = "familia";
export const DURACION_SESION_S = 90 * 24 * 60 * 60;

const codificador = new TextEncoder();

function secreto(): string {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 16) {
    throw new Error("AUTH_SECRET no está configurado (mínimo 16 caracteres)");
  }
  return s;
}

function base64url(bytes: ArrayBuffer): string {
  let bin = "";
  for (const b of new Uint8Array(bytes)) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function clave(): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    codificador.encode(secreto()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
}

async function firmar(datos: string): Promise<string> {
  return base64url(await crypto.subtle.sign("HMAC", await clave(), codificador.encode(datos)));
}

/** Comparación en tiempo constante. */
function iguales(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function crearValorSesion(ahora = Date.now()): Promise<string> {
  const caduca = String(ahora + DURACION_SESION_S * 1000);
  return `${caduca}.${await firmar(caduca)}`;
}

export async function sesionValida(valor: string | undefined, ahora = Date.now()): Promise<boolean> {
  if (!valor) return false;
  const [caduca, firma] = valor.split(".");
  if (!caduca || !firma || !/^\d+$/.test(caduca)) return false;
  if (Number(caduca) < ahora) return false;
  return iguales(firma, await firmar(caduca));
}

/** Compara el PIN introducido con FAMILIA_PIN sin filtrar información por tiempos. */
export async function pinCorrecto(pin: string): Promise<boolean> {
  const esperado = process.env.FAMILIA_PIN;
  if (!esperado) throw new Error("FAMILIA_PIN no está configurado");
  const [a, b] = await Promise.all([firmar(`pin:${pin.trim()}`), firmar(`pin:${esperado}`)]);
  return iguales(a, b);
}
