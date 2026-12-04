// TAGOS — cofre: cifra os dados com um PIN (PBKDF2 + AES-GCM) e, se a pessoa quiser,
// abre com Face ID / digital (WebAuthn com o autenticador do próprio aparelho).
//
// Como funciona:
// - O PIN gera uma chave AES-256 (PBKDF2-SHA256, 310 mil iterações, sal aleatório).
// - Os dados ficam em localStorage só cifrados (AES-GCM). O PIN nunca é guardado.
// - Com biometria ligada, uma cópia NÃO exportável da chave fica no IndexedDB deste site,
//   e o app só a usa depois que o aparelho confirma Face ID / digital. É uma comodidade:
//   a proteção forte contra quem copia os arquivos do navegador é o PIN.

const CHAVE_COFRE = 'tagos:cofre';
const ITERACOES = 310000;
const IDB = 'tagos-cofre';

const enc = new TextEncoder();
const dec = new TextDecoder();
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const deB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export function suportado() { return !!(window.crypto && crypto.subtle); }
export function existe() { return !!localStorage.getItem(CHAVE_COFRE); }
function lerCofre() { try { return JSON.parse(localStorage.getItem(CHAVE_COFRE)); } catch { return null; } }

async function derivar(pin, sal) {
  const base = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: sal, iterations: ITERACOES, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

async function cifrar(chave, texto) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, chave, enc.encode(texto));
  return { iv: b64(iv), ct: b64(ct) };
}

async function decifrar(chave, cofre) {
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deB64(cofre.iv) }, chave, deB64(cofre.ct));
  return dec.decode(pt);
}

// Chave em uso enquanto o app está aberto (só na memória).
let chaveAtual = null;
export function aberto() { return !!chaveAtual; }
export function fechar() { chaveAtual = null; }

// Cria o cofre com um PIN novo e grava os dados cifrados.
export async function criar(pin, textoDados) {
  const sal = crypto.getRandomValues(new Uint8Array(16));
  chaveAtual = await derivar(pin, sal);
  const c = await cifrar(chaveAtual, textoDados);
  const antigo = lerCofre();
  localStorage.setItem(CHAVE_COFRE, JSON.stringify({ v: 1, sal: b64(sal), iter: ITERACOES, ...c, bio: antigo && antigo.bio ? antigo.bio : null }));
  if (antigo && antigo.bio) await guardarChaveBio(chaveAtual);
}

// Abre com o PIN. Devolve o texto dos dados ou lança erro se o PIN estiver errado.
export async function abrirComPin(pin) {
  const cofre = lerCofre();
  const chave = await derivar(pin, deB64(cofre.sal));
  const texto = await decifrar(chave, cofre); // lança se o PIN estiver errado
  chaveAtual = chave;
  return texto;
}

export async function gravar(textoDados) {
  if (!chaveAtual) throw new Error('Cofre fechado');
  const cofre = lerCofre();
  const c = await cifrar(chaveAtual, textoDados);
  localStorage.setItem(CHAVE_COFRE, JSON.stringify({ ...cofre, ...c }));
}

export async function desligar() {
  localStorage.removeItem(CHAVE_COFRE);
  chaveAtual = null;
  await apagarChaveBio();
}

// ---------- biometria (WebAuthn) ----------
export async function biometriaDisponivel() {
  try {
    return !!(window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable());
  } catch { return false; }
}
export function biometriaLigada() { const c = lerCofre(); return !!(c && c.bio); }

function idb() {
  return new Promise((ok, falha) => {
    const r = indexedDB.open(IDB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('chaves');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => falha(r.error);
  });
}
async function idbOp(modo, fn) {
  const db = await idb();
  return new Promise((ok, falha) => {
    const tx = db.transaction('chaves', modo);
    const req = fn(tx.objectStore('chaves'));
    tx.oncomplete = () => { ok(req && req.result); db.close(); };
    tx.onerror = () => { falha(tx.error); db.close(); };
  });
}
async function guardarChaveBio(chave) { await idbOp('readwrite', (s) => s.put(chave, 'dados')); }
async function lerChaveBio() { return idbOp('readonly', (s) => s.get('dados')); }
async function apagarChaveBio() { try { await idbOp('readwrite', (s) => s.delete('dados')); } catch { /* ignorar */ } }

export async function ligarBiometria() {
  if (!chaveAtual) throw new Error('Abra o app com o PIN primeiro.');
  const cred = await navigator.credentials.create({
    publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      rp: { name: 'TAGOS' },
      user: { id: crypto.getRandomValues(new Uint8Array(16)), name: 'tagos', displayName: 'TAGOS' },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
      timeout: 60000,
      attestation: 'none'
    }
  });
  await guardarChaveBio(chaveAtual);
  const cofre = lerCofre();
  cofre.bio = { id: b64(cred.rawId) };
  localStorage.setItem(CHAVE_COFRE, JSON.stringify(cofre));
}

export async function desligarBiometria() {
  const cofre = lerCofre();
  if (cofre) { cofre.bio = null; localStorage.setItem(CHAVE_COFRE, JSON.stringify(cofre)); }
  await apagarChaveBio();
}

export async function abrirComBiometria() {
  const cofre = lerCofre();
  if (!cofre || !cofre.bio) throw new Error('Biometria não configurada.');
  await navigator.credentials.get({
    publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      allowCredentials: [{ type: 'public-key', id: deB64(cofre.bio.id), transports: ['internal'] }],
      userVerification: 'required',
      timeout: 60000
    }
  });
  const chave = await lerChaveBio();
  if (!chave) throw new Error('Use o PIN desta vez.');
  const texto = await decifrar(chave, cofre);
  chaveAtual = chave;
  return texto;
}
