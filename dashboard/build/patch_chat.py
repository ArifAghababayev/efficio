# -*- coding: utf-8 -*-
"""Vatora köməkçisi (çat): 1) Azərbaycan hərfləri düzgün tanınır — əvvəl mətn NFD-yə parçalanırdı ("ö" → "o" + ¨),
ona görə "Ən böyük israf hansıdır?" sualı tanınmırdı və salam cavabı qayıdırdı; 2) yeni suallar: qəbz nömrəsi,
səbəb, etibarlılıq, neçə qəbz, CUSUM/σ/k/h, kumbara; 3) başa düşməyəndə nəyi soruşmaq olar siyahısı."""
import sys
OLD_NORM = '''const norm = (x) => x.toLocaleLowerCase("tr").normalize("NFD").replace(/[\\u0307]/g, "");'''
NEW_NORM = '''const norm = (x) => x.toLocaleLowerCase("tr").normalize("NFC").replace(/i\\u0307/g, "i");'''
OLD_TAIL = '''  return t.chat_hello;
}'''
NEW_TAIL = '''  const X = (en, az) => (S.lang === "az" ? az : en), L2 = (p) => (S.lang === "az" ? p[1] : p[0]);
  const idm = s.match(/\\b([wn])\\s*-?\\s*0?(\\d{1,2})\\b/);
  if (idm) {
    const f = F.find((x) => x.id === idm[1].toUpperCase() + "-" + idm[2].padStart(2, "0"));
    if (!f) return X("No receipt with this number.", "Bu nömrədə qəbz yoxdur.") + " " + F.map((x) => x.id).join(", ");
    const sc = typeof dxScore === "function" ? dxScore(dxFeat(f, R)) : null, r = typeof relOf === "function" ? relOf(f) : null;
    return line(f) + (sc ? `<br>${X("Most likely cause", "Ən ehtimallı səbəb")}: <b>${L2(sc.top[0].m.n)}</b> (${Math.round(100 * sc.top[0].p)}%)` : "") + (r ? `<br>${X("Reliability", "Etibarlılıq")}: ${r.score}/${r.max}` : "") + `<br><span class="muted">${X("Day-by-day proof: How the waste was found → Day-by-day proof.", "Gün-gün sübut: İsraf necə tapıldı → Gün-gün sübut.")}</span>`;
  }
  if (/niyə|niye|səbəb|sebeb|why|cause|почему|причин/.test(s)) return F.slice(0, 3).map((f) => { const sc = typeof dxScore === "function" ? dxScore(dxFeat(f, R)) : null; return `<b>${f.id}</b> (${kwh(f.excess)}): ${sc ? L2(sc.top[0].m.n) + " — " + Math.round(100 * sc.top[0].p) + "%" : t.T[f.type].t}`; }).join("<br>") + `<br><span class="muted">${X("Details: Receipts → Work order.", "Ətraflı: İsraf qəbzləri → İş tapşırığı.")}</span>`;
  if (/etibar|reliab|надёж|надеж|güvən|guven/.test(s) && typeof relOf === "function") return F.map((f) => { const r = relOf(f); return `<b>${f.id}</b>: ${X({ high: "high", mid: "medium", low: "low" }[r.level], { high: "yüksək", mid: "orta", low: "aşağı" }[r.level])} (${r.score}/${r.max})`; }).join("<br>");
  if (/neçə|nece|how many|сколько квит|qəbz|qebz|receipt|tapınt|tapint/.test(s)) return `${X("Receipts", "Qəbz")}: <b>${F.length}</b> · ${X("total", "cəmi")} ${kwh(R.waste)} = ${azn(R.waste * S.cfg.tariff)}<br>` + F.map((f) => `${f.id} · ${kwh(f.excess)}`).join("<br>");
  if (/cusum|sigma|σ|siqma|hədd|hedd|threshold|kumbara|qumbara|jar/.test(s)) return X("Every day the mean difference x = actual − norm is added: S = max(0; S₋₁ + x − k). k = ½·8%·norm is forgiven daily, so noise never accumulates. When S exceeds h = 3σ + k (σ = normal daily noise), the period opens; 3 normal days close it. See it day by day: How the waste was found → Day-by-day proof (ⓘ).", "Hər gün orta fərq x = faktiki − norma toplanır: S = max(0; S₋₁ + x − k). k = ½·8%·norma hər gün bağışlanır, ona görə dalğalanma yığılmır. S h = 3σ + k həddini keçəndə (σ — normal gündəlik tərəddüd) dövr açılır, 3 normal gün onu bağlayır. Gün-gün görmək üçün: İsraf necə tapıldı → Gün-gün sübut (ⓘ).");
  if (/^(salam|hello|hi|привет|sağ ol|sag ol|təşəkkür|tesekkur|thanks)/.test(s.trim())) return t.chat_hello;
  return X("I did not understand. You can ask: the biggest waste · how much money was lost · weekends · any month (e.g. “July”) · a receipt number (“W-04”) · why · reliability · how many receipts · what to do · savings · how CUSUM works.",
    "Başa düşmədim. Belə soruşa bilərsiniz: ən böyük israf · neçə manat itirdik · həftəsonu · istənilən ay (məs. “iyul”) · qəbz nömrəsi (“W-04”) · niyə / səbəb · etibarlılıq · neçə qəbz var · nə etməliyik · qənaət · CUSUM necə işləyir.");
}'''
for p in sys.argv[1:]:
    s = open(p, encoding="utf-8").read()
    if "Başa düşmədim." in s: continue
    assert s.count(OLD_NORM) == 1, "norm"; s = s.replace(OLD_NORM, NEW_NORM)
    i = s.index("function answer(q) {"); j = s.index(OLD_TAIL, i)
    s = s[:j] + NEW_TAIL + s[j + len(OLD_TAIL):]
    open(p, "w", encoding="utf-8").write(s)
print("ok")
