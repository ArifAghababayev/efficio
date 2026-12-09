import { useEffect, useRef, useState } from "react";
import { Upload, RotateCw, Check, X, FileSpreadsheet, Trash2, Plus } from "lucide-react";
import { useApp } from "../store.jsx";
import { IO } from "../core/vatora/io.js";
import { Detect } from "../core/vatora/detect_robust.js";
import { Button, Panel, go } from "../ui.jsx";

export function QualityGrid() {
  const { t, fmt, R } = useApp();
  const q = R.quality;
  const cells = [[t.q_rows, fmt.nf(q.n)], [t.q_period, `${fmt.dfmt(R.period.from)} – ${fmt.dfmt(R.period.to)}`], [t.q_work, fmt.nf(q.workDays)], [t.q_nonwork, fmt.nf(q.nonWorkDays)],
    [t.q_acc, "±" + fmt.pct(q.mape)], [t.q_bal, R.hasT ? `${R.TH}…${R.TC} °C` : "—"], [t.q_excl, fmt.nf(q.excludedDays)], [t.q_time, fmt.nf(q.ms) + " ms"]];
  return (
    <div className="grid overflow-hidden rounded-lg border border-line bg-surface sm:grid-cols-2 xl:grid-cols-4">
      {cells.map(([a, b], i) => (
        <div key={i} className={`p-5 ${i ? "border-t border-line" : ""} ${i === 1 ? "sm:border-t-0" : ""} ${i % 2 ? "sm:border-l" : ""} ${i < 4 ? "xl:border-t-0" : ""} ${i % 4 ? "xl:border-l" : "xl:border-l-0"}`}>
          <div className="text-[12px] text-muted">{a}</div>
          <div className="num mt-1.5 text-[19px] font-medium leading-snug">{b}</div>
        </div>
      ))}
    </div>
  );
}

export default function Data({ sub }) {
  const { t, fmt, data, ingest, loadFiles, clearFiles, lang } = useApp();
  const okRef = useRef(null);
  const [pending, setPending] = useState([]);   // [{ file, kind: 'hourly'|'equipment'|'unknown', rows }]
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [over, setOver] = useState(false);
  const [map, setMap] = useState(() => ({ ...(data?.map || {}) }));
  const input = useRef(null);

  if (sub !== 0 && !data) return <NoFileHint />;
  if (sub === 2) return <QualityGrid />;

  if (sub === 1) {
    const ts = data.det.ts, keys = ["time", "hour", "kwh", "temp", "occ", "day"];
    return (
      <Panel title={t.col_title} sub={`${t.col_sub} · ${ts.name} · ${fmt.nf(ts.body.length)} ${t.q_rows.toLowerCase()}`} right={<Button onClick={() => { const e = ingest(data.sheets, map, data.srcName); if (e) setMsg(e); }}><RotateCw size={14} />{t.col_recalc}</Button>}>
        <div className="overflow-x-auto thin-scroll">
          <table className="tbl min-w-[620px] text-[13.5px]">
            <tbody>{keys.map((k) => (
              <tr key={k}>
                <td className="w-[220px] font-medium">{t["c_" + k]}</td>
                <td className="w-[260px]"><select className="field !py-2" value={map[k] ?? -1} onChange={(e) => setMap((m) => ({ ...m, [k]: +e.target.value }))} aria-label={t["c_" + k]}>
                  <option value={-1}>{t.col_none}</option>{ts.stats.map((s) => <option key={s.c} value={s.c}>{s.name}</option>)}</select></td>
                <td className="font-mono text-[12px] text-muted">{map[k] >= 0 ? ts.body.slice(0, 3).map((r) => { const v = r[map[k]]; return v instanceof Date ? v.toISOString().slice(0, 16).replace("T", " ") : String(v); }).join(" · ") : ""}</td>
              </tr>))}</tbody>
          </table>
        </div>
        {msg && <p className="mt-3 text-[13px] text-waste" role="alert">{msg}</p>}
      </Panel>
    );
  }

  const U = UP[lang] || UP.az;
  /* 1) pick: read each file only to tell what it is — nothing is analysed yet */
  const handle = async (files) => {
    if (!files?.length) return;
    setMsg(t.up_reading);
    const add = [];
    for (const f of files) {
      let kind = "unknown", rows = 0;
      try {
        const det = Detect.fromSheets(await IO.readFile(f));
        if (det.ts) { kind = "hourly"; rows = det.ts.body.length; } else if (det.eq) { kind = "equipment"; rows = det.eq.body ? det.eq.body.length : 0; }
      } catch { /* unreadable: stays unknown */ }
      add.push({ file: f, kind, rows });
    }
    setPending((p) => [...p.filter((x) => !add.some((y) => y.file.name === x.file.name)), ...add]);
    setMsg("");
    if (input.current) input.current.value = "";
  };
  /* 2) confirm: analyse in the browser, then send to the AI engine */
  const confirm = async () => {
    const files = pending.filter((p) => p.kind !== "unknown").map((p) => p.file);
    if (!files.length) return setMsg(U.none);
    setBusy(true); setMsg(t.up_reading);
    try {
      const err = await loadFiles(files);
      if (err) { setMsg(err); setBusy(false); return; }
      setPending([]); setMsg(""); setBusy(false); go("/app/overview/0");
    } catch (e) { setMsg(`${t.up_err} (${e.message})`); setBusy(false); }
  };
  const hasHourly = pending.some((p) => p.kind === "hourly");
  /* once files are chosen the confirmation is the only thing on the page, at the top, with focus */
  const nPending = pending.length;
  useEffect(() => { if (nPending) { scrollTo({ top: 0, behavior: "smooth" }); setTimeout(() => okRef.current?.focus(), 250); } }, [nPending]);

  return (
    <div className="space-y-5">
      <input ref={input} type="file" multiple accept=".xlsx,.csv,.txt" hidden onChange={(e) => handle(e.target.files)} />
      {!pending.length && <div onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); handle(e.dataTransfer.files); }}
        className={`graph-paper relative rounded-lg border-2 border-dashed px-6 py-14 text-center transition-colors duration-500 ${over ? "border-petrol bg-petrol/5" : "border-line bg-surface"}`}>
        <span className={`mx-auto grid h-14 w-14 place-items-center rounded-full border transition-all duration-500 ease-out-expo ${over ? "scale-110 border-petrol bg-petrol text-white" : "border-line bg-raised text-muted"}`}><Upload size={22} strokeWidth={1.5} /></span>
        <h3 className="display mt-5 text-[26px]">{t.up_title}</h3>
        <p className="mx-auto mt-2 max-w-lg text-[14px] text-muted">{t.up_sub}</p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Button onClick={() => input.current?.click()}><Upload size={15} />{t.up_pick}</Button>
        </div>
        <p className="mt-4 min-h-5 text-[13px] text-muted" role="status">{msg}</p>
      </div>}

      {pending.length > 0 && (
        <Panel title={U.title} sub={U.sub} className="fadein border-2 border-petrol/40 shadow-[0_20px_50px_-28px_rgba(11,59,79,.55)]">
          <ul className="divide-y divide-line rounded-md border border-line">
            {pending.map((p) => (
              <li key={p.file.name} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <FileSpreadsheet size={18} className="text-muted" />
                <div className="min-w-0 flex-1"><div className="truncate text-[14px] font-medium">{p.file.name}</div><div className="font-mono text-[11.5px] text-muted">{fmt.nf(p.file.size / 1024)} KB{p.rows ? ` · ${fmt.nf(p.rows)} ${U.rows}` : ""}</div></div>
                <span className={`rounded-full px-2.5 py-0.5 text-[12px] font-medium ${p.kind === "hourly" ? "bg-ok/12 text-ok" : p.kind === "equipment" ? "bg-petrol/10 text-petrol" : "bg-waste-tint text-waste"}`}>{U.kind[p.kind]}</span>
                <button onClick={() => setPending((x) => x.filter((y) => y !== p))} className="grid h-8 w-8 place-items-center rounded-md text-muted hover:bg-ink/5 hover:text-ink" aria-label={U.remove}><X size={15} /></button>
              </li>
            ))}
          </ul>
          {!hasHourly && <p className="mt-3 text-[13px] text-waste">{U.needHourly}</p>}
          {msg && <p className="mt-3 text-[13px] text-muted" role="status">{msg}</p>}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button ref={okRef} size="lg" onClick={confirm} disabled={!hasHourly || busy}><Check size={16} />{busy ? t.up_reading : U.ok}</Button>
            <Button variant="ghost" onClick={() => input.current?.click()}><Plus size={15} />{U.more}</Button>
            <Button variant="ghost" onClick={() => setPending([])}>{U.cancel}</Button>
          </div>
        </Panel>
      )}

      {data && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-line bg-surface px-4 py-3 text-[13.5px]">
          <span className="h-2 w-2 rounded-full bg-ok" /><span className="min-w-0 flex-1 truncate">{U.loaded}: <b>{data.srcName}</b></span>
          <span className="text-[12px] text-muted">{U.keep}</span>
          <Button size="sm" variant="ghost" onClick={clearFiles}><Trash2 size={14} />{U.clear}</Button>
        </div>
      )}
      {data && <QualityGrid />}
    </div>
  );
}

function NoFileHint() {
  const { lang } = useApp();
  const x = { az: "N/A — əvvəlcə «Yüklə» tabında fayl seçin.", en: "N/A — first pick a file on the Upload tab.", ru: "N/A — сначала выберите файл на вкладке «Загрузка»." };
  return <div className="rounded-lg border border-line bg-surface p-6 text-[14px] text-muted"><span className="display mr-3 text-[22px] text-ink">N/A</span>{(x[lang] || x.az).replace(/^N\/A — /, "")}</div>;
}

const UP = {
  az: { title: "Seçilmiş fayllar — təsdiqləyin", sub: "Fayllar hələ analiz olunmayıb. Növünü yoxlayın, lazımsızı çıxarın, sonra «Təsdiqlə və analiz et» düyməsinə basın.", rows: "sətir",
    kind: { hourly: "Saatlıq istehlak", equipment: "Avadanlıq cədvəli", unknown: "Tanınmadı — istifadə olunmayacaq" }, remove: "Çıxar",
    needHourly: "Saatlıq istehlak faylı lazımdır — onsuz analiz mümkün deyil.", ok: "Təsdiqlə və analiz et", more: "Fayl əlavə et", cancel: "Ləğv et",
    ai: "Təsdiqdən sonra sayt hesablayır, AI (XGBoost) serveri qoşuludursa ona da göndərilir.", none: "Tanınan fayl yoxdur.",
    loaded: "Yüklənmiş", keep: "Səhifə yenilənəndə qalır; tab və ya brauzer bağlananda silinir.", clear: "Faylı sil" },
  en: { title: "Selected files — please confirm", sub: "The files are not analysed yet. Check their type, remove what you do not need, then confirm.", rows: "rows",
    kind: { hourly: "Hourly consumption", equipment: "Equipment table", unknown: "Not recognised — will not be used" }, remove: "Remove",
    needHourly: "An hourly consumption file is needed — analysis is not possible without it.", ok: "Confirm and analyse", more: "Add a file", cancel: "Cancel",
    ai: "After you confirm, the site computes and, if the AI (XGBoost) server is connected, the files go to it too.", none: "No recognised file.",
    loaded: "Loaded", keep: "Kept on reload; removed when the tab or browser is closed.", clear: "Remove file" },
  ru: { title: "Выбранные файлы — подтвердите", sub: "Файлы ещё не анализировались. Проверьте тип, уберите лишнее и подтвердите.", rows: "строк",
    kind: { hourly: "Почасовое потребление", equipment: "Таблица оборудования", unknown: "Не распознан — не будет использован" }, remove: "Убрать",
    needHourly: "Нужен почасовой файл потребления — без него анализ невозможен.", ok: "Подтвердить и анализировать", more: "Добавить файл", cancel: "Отмена",
    ai: "После подтверждения сайт считает, а если сервер ИИ (XGBoost) подключён — файлы уходят и туда.", none: "Нет распознанных файлов.",
    loaded: "Загружено", keep: "Сохраняется при обновлении; удаляется при закрытии вкладки или браузера.", clear: "Удалить файл" },
};
