// Vatora Düyünü — cihazın məntiqi (aparatdan asılı deyil: həm ESP32-də, həm kompüterdə test olunur).
// Ölçmə: cərəyan sıxacının nümunələrindən RMS cərəyan və güc. Qərar: Zonalar → Qaydalar səhifəsindəki
// qaydalar (15 dəqiqəlik histerezis, ağ siyahı, əlaqə itəndə təhlükəsiz vəziyyət) cihazın özündə işləyir —
// şəbəkə kəsilsə də.
#pragma once
#include <math.h>
#include <stdint.h>

namespace vn {

// ---------- ölçmə ----------
// ADC nümunələrindən RMS cərəyan (A). offset — ADC-nin orta nöqtəsi, ampsPerCount — kalibrləmə əmsalı
// (məs. SCT-013-030: 30 A / 1 V; 12 bit ADC, 3,3 V → 3.3/4095*30).
inline float rmsCurrent(const int16_t* s, int n, float offset, float ampsPerCount) {
  if (n <= 0) return 0;
  double acc = 0;
  for (int i = 0; i < n; i++) { double x = (s[i] - offset) * ampsPerCount; acc += x * x; }
  return (float)sqrt(acc / n);
}
// Aktiv güc (kVt): faza gərginliyi, güc əmsalı (cos φ) və faza sayı ilə.
inline float powerKw(float amps, float volts = 230.0f, float pf = 0.9f, int phases = 1) {
  return amps * volts * pf * phases / 1000.0f;
}

// ---------- qaydalar ----------
enum Role : uint8_t { HEATER = 0, LIGHTS = 1, PLUGS = 2, FRIDGE = 3, SERVER = 4, SECURITY = 5 };
// ağ siyahı: bu xətlər heç vaxt söndürülmür
inline bool whitelisted(Role r) { return r == FRIDGE || r == SERVER || r == SECURITY; }

struct Channel { Role role; bool relay; float baseKw; uint32_t emptySinceS; bool on; };

struct Inputs {
  uint32_t nowS;          // saniyə (cihazın saatı)
  bool workHours;         // iş qrafikinə görə indi iş saatıdır (Vatora-dan və ya cihazın cədvəlindən)
  bool occupied;          // PIR / adam sayğacı
  uint32_t lastHeartbeatS;// Vatora serverindən son cavab
};

const uint32_t HYST_S = 15 * 60;        // histerezis: 15 dəqiqə ardıcıl boş
const uint32_t LINK_LOST_S = 10 * 60;   // əlaqə 10 dəqiqə yoxdursa — təhlükəsiz vəziyyət

// İsraf bayrağı: iş saatından kənar və ya ≥15 dəq boş zonada xətt öz baza gücündən ≥30% və ≥0,2 kVt yuxarıdır.
inline bool wasteFlag(const Channel& c, float kw, const Inputs& in) {
  bool empty = !in.occupied && c.emptySinceS != 0 && in.nowS - c.emptySinceS >= HYST_S;
  bool idleTime = !in.workHours || empty;
  return idleTime && kw > c.baseKw * 1.3f && kw - c.baseKw > 0.2f;
}

// Rele qərarı (true = yanılı saxla). Hər dövrdə çağırılır, kanalın vəziyyətini yeniləyir.
inline bool decide(Channel& c, float kw, const Inputs& in) {
  if (in.occupied) c.emptySinceS = 0; else if (c.emptySinceS == 0) c.emptySinceS = in.nowS;
  if (!c.relay || whitelisted(c.role)) { c.on = true; return true; }
  bool linkLost = in.nowS - in.lastHeartbeatS > LINK_LOST_S;
  if (linkLost && c.role == HEATER) { c.on = false; return false; }          // əlaqə itəndə qızdırıcı sönür
  bool empty = !in.occupied && c.emptySinceS != 0 && in.nowS - c.emptySinceS >= HYST_S;
  if (in.occupied) { c.on = true; return true; }
  if (empty && (!in.workHours || c.role == HEATER || c.role == LIGHTS)) { c.on = false; return false; }
  (void)kw;
  return c.on;
}

}  // namespace vn
