# Müstəqil sınaq: fiziki modelə əsaslanan süni binalar yaradılır (heç bir detektordan asılı deyil),
# onlara təsadüfi israf gizlədilir və iki detektorun nəticəsi həqiqətlə müqayisə olunur.
import sys, time, json
import numpy as np, pandas as pd
sys.path.insert(0, '/home/claude/vatora')
import vatora_detect as V
import core_rule as C

base, _ = V.load_dataset('/home/claude/vatora/data/dataset_2025.xlsx')
CAL = base[['date', 'h', 'ts', 'work', 'temp', 'occ', 'dkey', 'part']].copy()


def make_building(rng, n_events):
    df = CAL.copy()
    df['temp'] = df['temp'] + rng.uniform(-2, 2)
    df['occ'] = df['occ'] * rng.uniform(0.6, 1.4)
    df['tday'] = df.groupby('dkey')['temp'].transform('mean')
    peak = np.percentile(df['occ'], 95)
    occfrac = (df['occ'] / peak).clip(0, 1.2).values
    base_kw = rng.uniform(20, 80)
    a = rng.uniform(0.12, 0.35)
    th, tc = rng.uniform(11, 16), rng.uniform(18, 22)
    hk, ck = rng.uniform(3, 12), rng.uniform(8, 30)
    te = 0.5 * df['temp'].values + 0.5 * df['tday'].values
    act = np.clip(occfrac * 1.5, 0.25, 1.0)                 # boş binada isitmə/soyutma 25% (gecə rejimi)
    heat = hk * np.maximum(0, th - te) * act
    cool = ck * np.maximum(0, te - tc) * act
    load = base_kw + a * df['occ'].values + heat + cool
    days = df['dkey'].unique()
    f = np.zeros(len(days));
    for i in range(1, len(days)):
        f[i] = 0.6 * f[i - 1] + rng.normal(0, 0.025)
    load = load * (1 + pd.Series(f, index=days).reindex(df['dkey']).values)
    load = load + rng.normal(0, 0.02 * load + 0.8)
    df['kwh'] = load
    df['_cool'] = cool
    truth = []
    used = {}
    types = ['flat', 'cool', 'evening', 'early', 'night', 'spike', 'weekend']
    for _ in range(n_events):
        t = rng.choice(types, p=[.22, .14, .13, .13, .13, .13, .12])
        if t == 'weekend' and 'weekend' in used:
            continue
        work_days = df.loc[df['work'], 'dkey'].unique()
        if t == 'weekend':
            sel = ~df['work']; mag = rng.uniform(0.08, 0.25) * base_kw
            add = np.full(sel.sum(), mag); part = 'qeyri-iş günü'; a_, b_ = days[0], days[-1]
        else:
            L = {'flat': rng.integers(5, 40), 'cool': rng.integers(8, 30), 'evening': rng.integers(10, 60),
                 'early': rng.integers(10, 60), 'night': rng.integers(8, 40), 'spike': rng.integers(2, 5)}[t]
            if t == 'cool':
                cand = [d for d in work_days if df.loc[df['dkey'] == d, '_cool'].mean() > 0]
                if len(cand) < L + 2:
                    continue
                i0 = rng.integers(0, len(cand) - L); span = cand[i0:i0 + L]
            else:
                i0 = rng.integers(0, len(work_days) - L); span = work_days[i0:i0 + L]
            part = {'flat': 'iş saatları', 'cool': 'iş saatları', 'spike': 'iş saatları', 'evening': 'axşam',
                    'early': 'səhər tezdən', 'night': 'gecə'}[t]
            hours = {'iş saatları': range(9, 18), 'axşam': range(20, 23), 'səhər tezdən': range(5, 8),
                     'gecə': [23, 0, 1, 2, 3, 4]}[part]
            # eyni hissədə üst-üstə düşməsin
            if any(not (span[-1] < s0 or span[0] > s1) for (s0, s1) in used.get(part, [])):
                continue
            used.setdefault(part, []).append((span[0], span[-1]))
            sel = df['dkey'].isin(span) & df['work'] & df['h'].isin(list(hours))
            wl = df.loc[df['part'] == 'iş saatları', 'kwh'].mean()
            if t == 'flat':
                add = np.full(sel.sum(), rng.uniform(0.08, 0.30) * wl)
            elif t == 'spike':
                add = np.full(sel.sum(), rng.uniform(0.30, 0.60) * wl)
            elif t == 'cool':
                add = rng.uniform(0.25, 0.6) * df.loc[sel, '_cool'].values + 0.02 * wl
            else:
                add = np.full(sel.sum(), rng.uniform(0.15, 0.45) * base_kw)
            a_, b_ = span[0], span[-1]
        used.setdefault('weekend', []) if t == 'weekend' else None
        df.loc[sel, 'kwh'] += add
        truth.append(dict(type=t, part=part, start=a_, end=b_, kwh=float(add.sum())))
    return df.drop(columns=['_cool']), truth


def score(found, truth):
    res = []
    for t in truth:
        m = [f for f in found if f['part'] == t['part'] and f['start'] <= t['end'] and f['end'] >= t['start']]
        k = sum(f['kwh'] for f in m)
        res.append(dict(t, found=k, ok=bool(m) and abs(k / t['kwh'] - 1) <= 0.3, hit=bool(m)))
    fp = sum(f['kwh'] for f in found if not any(
        f['part'] == t['part'] and f['start'] <= t['end'] and f['end'] >= t['start'] for t in truth))
    return res, fp


if __name__ == '__main__':
    n_b = int(sys.argv[1]) if len(sys.argv) > 1 else 30
    rng = np.random.default_rng(2026)
    rows, summ = [], []
    t0 = time.time()
    for b in range(n_b):
        n_ev = 0 if b < max(3, n_b // 6) else int(rng.integers(3, 7))
        df, truth = make_building(rng, n_ev)
        tot_true = sum(t['kwh'] for t in truth)
        for name, fn in [('Vatora-reqressiya', lambda d: V.analyze(d)[1]), ('Əsas qayda', lambda d: C.detect(d)[1])]:
            found = [dict(part=f['part'], start=f['start'], end=f['end'], kwh=f['kwh']) for f in fn(df)]
            res, fp = score(found, truth)
            for r in res:
                rows.append(dict(bina=b, detektor=name, **r))
            summ.append(dict(bina=b, detektor=name, heqiqi=tot_true, tapilan=sum(f['kwh'] for f in found),
                             yalanci=fp, illik=float(df['kwh'].sum())))
        print(b, round(time.time() - t0), flush=True)
    pd.DataFrame(rows).to_csv('/home/claude/vatora/mc_events.csv', index=False)
    pd.DataFrame(summ).to_csv('/home/claude/vatora/mc_buildings.csv', index=False)
