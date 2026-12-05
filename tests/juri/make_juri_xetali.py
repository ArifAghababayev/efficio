# -*- coding: utf-8 -*-
"""Təşkilatçıların TEST v4 faylının eyni quruluşunda, qəsdən sayğac xətaları olan sınaq faylı.
Hər xəta növü real sayğaclarda rast gəlinən haldır. Cavab açarı ayrıca faylda (Vatora oxumasın deyə)."""
import sys, json, openpyxl, datetime as dt
SRC, OUT, KEY = sys.argv[1], sys.argv[2], sys.argv[3]
wb = openpyxl.load_workbook(SRC); ws = wb.active
H0 = 11                                    # 2025-01-01 00:00 sətri
row = lambda d, h: H0 + (dt.date.fromisoformat(d) - dt.date(2025, 1, 1)).days * 24 + h
kw = lambda r: ws.cell(r, 3)
key = []
def note(kind, what, where, orig, new):
    key.append(dict(növ=kind, nə=what, harada=where, əvvəl=orig, sonra=new))

# 1. mənfi göstərici
for d, h, v in [("2025-03-04", 10, -35.0), ("2025-08-12", 14, -12.5), ("2025-11-05", 2, -40.0)]:
    r = row(d, h); note("Mənfi göstərici", "enerji", f"{d} {h:02d}:00", kw(r).value, v); kw(r).value = v
# 2. sıfır (rabitə kəsintisi, 6 saat)
for h in range(8, 14):
    r = row("2025-04-09", h); note("Sıfır göstərici", "enerji", f"2025-04-09 {h:02d}:00", kw(r).value, 0); kw(r).value = 0
# 3. donmuş sayğac (12 saat eyni dəyər)
v0 = kw(row("2025-06-11", 6)).value
for h in range(6, 18):
    r = row("2025-06-11", h); note("Donmuş sayğac", "enerji", f"2025-06-11 {h:02d}:00", kw(r).value, v0); kw(r).value = v0
# 4. tək saatlıq sıçrayış (qonşular normal)
for d, h, x in [("2025-02-18", 11, 5), ("2025-05-06", 3, 6), ("2025-09-23", 15, 5), ("2025-12-02", 21, 6)]:
    r = row(d, h); v = round(kw(r).value * x, 2); note("Tək saatlıq sıçrayış", "enerji", f"{d} {h:02d}:00", kw(r).value, v); kw(r).value = v
# 5. vahid qarışması: bir gün Vt·saat ilə yazılıb (×1000)
for h in range(24):
    r = row("2025-01-21", h); v = round(kw(r).value * 1000, 0); note("Vahid sıçrayışı (Vt·saat)", "enerji", f"2025-01-21 {h:02d}:00", kw(r).value, v); kw(r).value = v
# 6. temperatur və adam sayı xətaları (sağdakı blokda / solda)
lab = [ws.cell(r, 11).value for r in range(1, 130)]
t0 = lab.index("Xarici temperatur (°C)") + 1          # blok başlığı sətri
col = lambda d: 12 + (dt.date.fromisoformat(d) - dt.date(2025, 1, 1)).days
for d, h, v in [("2025-07-21", 14, 99.9), ("2025-01-28", 5, -65.0)]:
    c = ws.cell(t0 + 1 + h, col(d)); note("Temperatur xətası", "xarici temperatur", f"{d} {h:02d}:00", c.value, v); c.value = v
r = row("2025-03-19", 10); c = ws.cell(r, 4); note("Adam sayı xətası", "işçi sayı", "2025-03-19 10:00", c.value, 98765); c.value = 98765
# 7. təkrar saatlar (3 sətir iki dəfə) və 8. itmiş gün (24 saat yoxdur) — sətir əməliyyatları sonda, aşağıdan yuxarı
rm = row("2025-10-14", 0)
ws.delete_rows(rm, 24); note("Boş saatlar", "bütöv gün", "2025-10-14 (24 saat)", "var", "yoxdur")
dup = row("2025-07-08", 9)
vals = [[ws.cell(dup + k, c).value for c in range(1, 10)] for k in range(3)]
ws.insert_rows(dup + 3, 3)
for k in range(3):
    for c in range(1, 10):
        ws.cell(dup + 3 + k, c).value = vals[k][c - 1]
note("Təkrar saatlar", "sətir", "2025-07-08 09:00–11:00 (3 saat iki dəfə)", "1 dəfə", "2 dəfə")
wb.save(OUT)
json.dump(key, open(KEY, "w", encoding="utf-8"), ensure_ascii=False, indent=1, default=str)
print(len(key), "dəyişiklik")
