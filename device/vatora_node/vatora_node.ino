// Vatora Düyünü — ESP32 proşivkası (Arduino). Aparat: ESP32 DevKit, 3 × SCT-013-030 cərəyan sıxacı (burden + 1,65 V
// ofset), DS18B20 temperatur, HC-SR501 hərəkət (PIR), 2 kanallı rele modulu (qızdırıcı, işıq), istəyə görə SDP810
// (filtr ΔP, I²C) və ADXL345 (vibrasiya, I²C). Hər 60 s ölçür, qaydaları yerində tətbiq edir, Vatora-ya JSON göndərir.
// Qeyd: bu fayl kompüterdə yığılıb yoxlanmayıb (aparat yoxdur); məntiq node_logic.h-dadır və test olunub.
#include <WiFi.h>
#include <HTTPClient.h>
#include <OneWire.h>
#include <DallasTemperature.h>
#include "node_logic.h"

const char* WIFI_SSID = "VATORA";            // dəyişin
const char* WIFI_PASS = "********";           // dəyişin
const char* SERVER    = "http://192.168.1.10:8080/node";   // Vatora qəbul nöqtəsi
const char* NODE_ID   = "VD-01";

const int CT_PIN[3]   = {34, 35, 32};         // ADC1
const float AMPS_PER_COUNT = 3.3f / 4095.0f * 30.0f;
const int PIR_PIN = 27, ONEWIRE_PIN = 4, RELAY_PIN[2] = {25, 26};
vn::Channel ch[3] = {{vn::HEATER, true, 0.05f, 0, true}, {vn::LIGHTS, true, 0.10f, 0, true}, {vn::SERVER, false, 1.2f, 0, true}};

OneWire ow(ONEWIRE_PIN); DallasTemperature temp(&ow);
uint32_t lastBeat = 0;
bool workHours() { /* NTP saatı ilə: B.e.–Cümə 08:00–18:00; bayram cədvəli Vatora-dan gəlir */ time_t t = time(nullptr); struct tm* m = localtime(&t); return m->tm_wday >= 1 && m->tm_wday <= 5 && m->tm_hour >= 8 && m->tm_hour < 18; }

float readKw(int pin) {
  static int16_t s[1000];
  long sum = 0; for (int i = 0; i < 1000; i++) { s[i] = analogRead(pin); sum += s[i]; delayMicroseconds(200); }   // 200 ms ≈ 10 dövr (50 Hz)
  return vn::powerKw(vn::rmsCurrent(s, 1000, (float)sum / 1000, AMPS_PER_COUNT));
}

void setup() {
  Serial.begin(115200);
  pinMode(PIR_PIN, INPUT); for (int r : RELAY_PIN) { pinMode(r, OUTPUT); digitalWrite(r, HIGH); }
  temp.begin(); WiFi.begin(WIFI_SSID, WIFI_PASS);
  configTime(4 * 3600, 0, "pool.ntp.org");   // Bakı, UTC+4
}

void loop() {
  uint32_t now = millis() / 1000;
  vn::Inputs in{now, workHours(), digitalRead(PIR_PIN) == HIGH, lastBeat};
  temp.requestTemperatures(); float tc = temp.getTempCByIndex(0);
  String js = String("{\"node\":\"") + NODE_ID + "\",\"t\":" + String(tc, 1) + ",\"pir\":" + (in.occupied ? 1 : 0) + ",\"ch\":[";
  for (int k = 0; k < 3; k++) {
    float kw = readKw(CT_PIN[k]);
    bool on = vn::decide(ch[k], kw, in), waste = vn::wasteFlag(ch[k], kw, in);
    if (k < 2) digitalWrite(RELAY_PIN[k], on ? HIGH : LOW);
    js += String(k ? "," : "") + "{\"role\":" + ch[k].role + ",\"kw\":" + String(kw, 3) + ",\"on\":" + (on ? 1 : 0) + ",\"waste\":" + (waste ? 1 : 0) + "}";
  }
  js += "]}";
  if (WiFi.status() == WL_CONNECTED) { HTTPClient h; h.begin(SERVER); h.addHeader("Content-Type", "application/json"); if (h.POST(js) == 200) lastBeat = now; h.end(); }
  Serial.println(js);
  delay(60000 - 600);
}
