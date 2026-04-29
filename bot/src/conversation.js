const TTL_MS = 30 * 60 * 1000;
const MAX_MSGS = 20;

const store = new Map();
const locks = new Map();

function gc() {
  const agora = Date.now();
  for (const [k, v] of store.entries()) {
    if (agora - v.atualizadoEm > TTL_MS) {
      store.delete(k);
      locks.delete(k);
    }
  }
}

export function get(numero) {
  gc();
  return store.get(numero) || { mensagens: [], pausado: false, atualizadoEm: Date.now(), ultimaMsgCliente: null, avisoEnviado: false, aguardandoAtendente: false, contadorAvisoEspera: 0 };
}

export function entries() {
  return store.entries();
}

export function set(numero, estado) {
  estado.atualizadoEm = Date.now();
  if (estado.mensagens.length > MAX_MSGS) {
    let corte = estado.mensagens.length - MAX_MSGS;
    while (corte < estado.mensagens.length && estado.mensagens[corte]?.role === 'tool') {
      corte++;
    }
    estado.mensagens = estado.mensagens.slice(corte);
  }
  store.set(numero, estado);
}

export function pausar(numero) {
  const estado = get(numero);
  estado.pausado = true;
  set(numero, estado);
}

export function reset(numero) {
  store.delete(numero);
  locks.delete(numero);
}

export async function withLock(key, fn) {
  const current = locks.get(key) || Promise.resolve();
  const next = current.then(() => fn()).catch(() => fn());
  locks.set(key, next.catch(() => {}));
  return next;
}
