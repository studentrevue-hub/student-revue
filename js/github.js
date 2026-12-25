// Ukládání do repozitáře přes GitHub API a zašifrovaný přístupový klíč.
const API = 'https://api.github.com';
const enc = new TextEncoder(), dec = new TextDecoder();
const doB64 = b => { const u = new Uint8Array(b); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
const zB64 = s => Uint8Array.from(atob(s), z => z.charCodeAt(0));
const OPAKOVANI = 900000;

async function klic(heslo, sul, iter) {
  const z = await crypto.subtle.importKey('raw', enc.encode(heslo.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: sul, iterations: iter }, z, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export async function zasifruj(token, heslo) {
  const sul = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const d = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await klic(heslo, sul, OPAKOVANI), enc.encode(token));
  return { iter: OPAKOVANI, sul: doB64(sul), iv: doB64(iv), data: doB64(d) };
}
export async function desifruj(z, heslo) {
  try { return dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: zB64(z.iv) }, await klic(heslo, zB64(z.sul), z.iter), zB64(z.data))); }
  catch { return null; }
}

export class Repo {
  constructor(repo, token) { this.repo = repo; this.token = token; this.sha = {}; }
  async volej(cesta, o = {}) {
    let r;
    try { r = await fetch(`${API}/repos/${this.repo}${cesta}`, { ...o, cache: 'no-store', headers: { authorization: `Bearer ${this.token}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28', ...(o.body ? { 'content-type': 'application/json' } : {}) } }); }
    catch { throw new Error('GitHub neodpovídá. Zkontroluj připojení k internetu.'); }
    if (r.ok) return r.status === 204 ? null : r.json();
    const t = await r.json().catch(() => ({}));
    const e = new Error({ 401: 'Klíč ke GitHubu už neplatí. Vytvoř nový a vlož ho v záložce Přístup.', 403: 'Klíč nemá právo zapisovat do repozitáře. Potřebuje oprávnění Contents: Read and write.', 404: `Repozitář ${this.repo} klíč nevidí. Zkontroluj název a oprávnění klíče.` }[r.status] || `GitHub odmítl požadavek (${r.status}): ${t.message || ''}`);
    e.status = r.status; throw e;
  }
  async over() {
    const r = await this.volej(''); this.vetev = r.default_branch;
    if (r.permissions && !r.permissions.push) throw new Error('Klíč do repozitáře nemůže zapisovat. Potřebuje oprávnění Contents: Read and write.');
  }
  async strom() {
    const ref = await this.volej(`/git/ref/heads/${this.vetev}`), c = await this.volej(`/git/commits/${ref.object.sha}`);
    const t = await this.volej(`/git/trees/${c.tree.sha}?recursive=1`);
    return { commit: ref.object.sha, tree: c.tree.sha, soubory: new Map(t.tree.filter(x => x.type === 'blob').map(x => [x.path, x.sha])) };
  }
  async nactiJson(cesty) {
    const s = await this.strom(), out = {};
    for (const c of cesty) { const sha = s.soubory.get(c); this.sha[c] = sha; out[c] = sha ? JSON.parse(dec.decode(zB64((await this.volej(`/git/blobs/${sha}`)).content.replace(/\s/g, '')))) : null; }
    return out;
  }
  // zapisy: { cesta: text | Blob }, uklid: funkce, která z cest vybere soubory ke smazání
  async uloz(zprava, zapisy, { uklid = () => [], postup = () => {} } = {}) {
    const hotove = {}, k = Object.keys(zapisy); let i = 0;
    for (const c of k) {
      postup(`Nahrávám ${++i} z ${k.length}`, i / (k.length + 1));
      const o = zapisy[c], text = typeof o === 'string';
      hotove[c] = (await this.volej('/git/blobs', { method: 'POST', body: JSON.stringify(text ? { content: o, encoding: 'utf-8' } : { content: doB64(await o.arrayBuffer()), encoding: 'base64' }) })).sha;
    }
    postup('Ukládám', .97);
    for (let pokus = 0; ; pokus++) {
      const s = await this.strom();
      for (const c of k) if (c in this.sha && this.sha[c] !== s.soubory.get(c)) { const e = new Error('Obsah mezitím uložil někdo jiný. Obnov stránku, přihlas se znovu a úpravy zopakuj.'); throw e; }
      const smazat = uklid([...s.soubory.keys()]).filter(c => !(c in zapisy));
      const tree = [...k.map(c => ({ path: c, mode: '100644', type: 'blob', sha: hotove[c] })), ...smazat.map(c => ({ path: c, mode: '100644', type: 'blob', sha: null }))];
      const t = await this.volej('/git/trees', { method: 'POST', body: JSON.stringify({ base_tree: s.tree, tree }) });
      const c = await this.volej('/git/commits', { method: 'POST', body: JSON.stringify({ message: zprava, tree: t.sha, parents: [s.commit] }) });
      try { await this.volej(`/git/refs/heads/${this.vetev}`, { method: 'PATCH', body: JSON.stringify({ sha: c.sha }) }); }
      catch (e) { if (pokus < 3 && (e.status === 422 || e.status === 409)) continue; throw e; }
      for (const x of k) if (x in this.sha) this.sha[x] = hotove[x];
      return;
    }
  }
}
