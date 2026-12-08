# Team feedback for the AI

Put the files downloaded from **İsraf necə tapıldı → Süni intellekt → Komanda rəyi → Rəyləri yüklə (JSON)** here.

On GitHub: open this folder → **Add file → Upload files** → drop the `labels_*.json` file → **Commit changes**.
The "Tune AI" action then re-tunes the detection settings and commits `ml/tuned.json` if the AI gets more precise.
Vercel redeploys automatically, so the website uses the new settings a minute later.

The tuner also needs the hourly file the labels were made on, in `ml/train_data/` with the **same file name**.
Only put real data there if the repository is **private**, or the organisers allow sharing it.
