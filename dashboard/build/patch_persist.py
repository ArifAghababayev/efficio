# -*- coding: utf-8 -*-
"""Yüklənmiş fayl brauzerdə yadda qalır: səhifə yenidən açılanda demo yox, son yüklənən fayl hesablanır."""
import sys
path = sys.argv[1]
html = open(path, encoding="utf-8").read()


def rep(old, new, cnt=1):
    global html
    n = html.count(old)
    assert n == cnt, (n, old[:80])
    html = html.replace(old, new)


rep('''function start() {
  $("#app").classList.remove("hide"); $("#fab").classList.remove("hide");
  if (!S.R) loadDemo(); else render();
}''', '''/* Son yüklənən faylın xam vərəqləri brauzerin IndexedDB-sində saxlanılır (yalnız bu brauzerdə, bu istifadəçi üçün).
   Səhifə yenidən yüklənəndə eyni fayl eyni qayda ilə yenidən hesablanır — nəticə dəyişmir. */
const Store = {
  db: null,
  open() { if (this.db) return Promise.resolve(this.db); return new Promise((res, rej) => { try { const r = indexedDB.open("vatora", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => res((this.db = r.result)); r.onerror = () => rej(r.error); } catch (e) { rej(e); } }); },
  async set(k, v) { try { const db = await this.open(); await new Promise((res, rej) => { const tx = db.transaction("kv", "readwrite"); tx.objectStore("kv").put(v, k); tx.oncomplete = res; tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error); }); return true; } catch (e) { return false; } },
  async get(k) { try { const db = await this.open(); return await new Promise((res) => { const q = db.transaction("kv", "readonly").objectStore("kv").get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(undefined); }); } catch (e) { return undefined; } },
  async del(k) { try { const db = await this.open(); await new Promise((res) => { const tx = db.transaction("kv", "readwrite"); tx.objectStore("kv").delete(k); tx.oncomplete = res; tx.onerror = res; }); } catch (e) {} },
};
const saveUpload = () => { if (!S.isDemo && S.sheets) Store.set("upload", { name: S.srcName, sheets: S.sheets, map: S.map, t: Date.now() }); };
async function start() {
  $("#app").classList.remove("hide"); $("#fab").classList.remove("hide");
  if (S.R) { render(); return; }
  const saved = await Store.get("upload");
  if (saved && saved.sheets) { S.isDemo = false; S.srcName = saved.name; if (ingest(saved.sheets, saved.map || undefined)) return; }
  loadDemo();
}''')
rep('''      if (ingest(all)) { S.page = "overview"; S.sub = 0; render(); }''', '''      if (ingest(all)) { saveUpload(); S.page = "overview"; S.sub = 0; render(); }''')
rep('''ingest(S.sheets, m); };''', '''if (ingest(S.sheets, m)) saveUpload(); };''')
rep('''  $("#demo").onclick = () => { loadDemo(); };''', '''  $("#demo").onclick = () => { Store.del("upload"); loadDemo(); };''')
open(path, "w", encoding="utf-8").write(html)
print("ok")
