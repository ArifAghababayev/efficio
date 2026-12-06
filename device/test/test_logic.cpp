// Vatora Düyünü məntiqinin kompüterdə testi: g++ -std=c++17 device/test/test_logic.cpp -o /tmp/t && /tmp/t
#include <cassert>
#include <cstdio>
#include "../vatora_node/node_logic.h"
int main() {
  // 1. RMS: 10 A amplitudlu sinus → 7,07 A
  int16_t s[1000]; const float apc = 0.01f;   // 1 vahid = 0,01 A
  for (int i = 0; i < 1000; i++) s[i] = (int16_t)(2048 + 1000 * sin(2 * M_PI * 50 * i * 0.0002));
  float a = vn::rmsCurrent(s, 1000, 2048, apc);
  assert(fabs(a - 7.071f) < 0.05f);
  assert(fabs(vn::powerKw(a) - 1.4636f) < 0.02f);
  // 2. Histerezis: boş zona 10 dəq — qızdırıcı yanılı; 16 dəq — sönür
  vn::Channel h{vn::HEATER, true, 0.05f, 0, true};
  vn::Inputs in{1000, true, false, 1000};
  assert(vn::decide(h, 2.0f, in));
  in.nowS = 1000 + 10 * 60; in.lastHeartbeatS = in.nowS; assert(vn::decide(h, 2.0f, in));
  in.nowS = 1000 + 16 * 60; in.lastHeartbeatS = in.nowS; assert(!vn::decide(h, 2.0f, in));
  // 3. Adam gələn kimi yenidən yanılı
  in.occupied = true; assert(vn::decide(h, 2.0f, in));
  // 4. Əlaqə itəndə qızdırıcı sönür, server (ağ siyahı) heç vaxt sönmür
  in.lastHeartbeatS = in.nowS - 11 * 60; assert(!vn::decide(h, 2.0f, in));
  vn::Channel sv{vn::SERVER, true, 1.2f, 0, true}; in.occupied = false; in.workHours = false;
  for (int k = 0; k < 5; k++) { in.nowS += 30 * 60; assert(vn::decide(sv, 1.3f, in)); }
  // 5. İsraf bayrağı: iş saatından kənar işıq bazadan çox → israf; baza səviyyəsində → yox
  vn::Channel li{vn::LIGHTS, true, 0.10f, 0, true}; vn::Inputs off{50000, false, false, 50000};
  assert(vn::wasteFlag(li, 1.5f, off)); assert(!vn::wasteFlag(li, 0.11f, off));
  printf("Vatora Düyünü: 9 yoxlama keçdi\n");
  return 0;
}
