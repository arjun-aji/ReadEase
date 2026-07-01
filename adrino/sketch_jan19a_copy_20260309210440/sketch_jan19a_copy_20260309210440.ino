#include <WiFi.h>
#include <HTTPClient.h>
#include <WiFiClientSecure.h>
#include <ESP32Servo.h>
#include <time.h>

#define TRIG_PIN 5
#define ECHO_PIN 18

// WIFI
const char* ssid     = "project";
const char* password = "project@1";

// SUPABASE
const char* supabaseUrl = "https://fmgxlnruedbjlsqwkvmb.supabase.co/rest/v1/rain_reading";
const char* apiKey      = "sb_publishable_GGzEqceBjEf9GDC3DFaJAA_6fJDYbC3";

// NTP
const char* ntpServer      = "pool.ntp.org";
const long  gmtOffset_sec  = 19800;   // IST = UTC+5:30
const int   daylightOffset_sec = 0;

// SERVO
Servo myservo;
int servoPin = 14;

// TIMER
unsigned long startTime;
int  drop_time = 10;     // drain every 10 seconds
int  send_time = 5;      // send reading at 5 seconds (mid point)
bool dataSent  = false;

// CONTAINER DETAILS
float funnelRadius     = 3.75;    // cm
float containerRadius  = 4.6;    // cm
float containerHeight  = 11.7;  // cm

float funnelArea;
float containerArea;
float conversionFactor;

float distance;
float waterHeight;
float waterVolume;
float rainfall;
long  duration;

void setup() {
  Serial.begin(115200);

  // WIFI CONNECT
  WiFi.begin(ssid, password);
  Serial.print("Connecting WiFi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\nWiFi Connected");

  // NTP TIME SYNC
  configTime(gmtOffset_sec, daylightOffset_sec, ntpServer);
  Serial.print("Syncing time");
  struct tm timeInfo;
  while (!getLocalTime(&timeInfo)) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\nTime Synced");

  // ULTRASONIC PINS
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);

  // CALCULATE AREAS AND CONVERSION FACTOR
  funnelArea       = 3.1416 * funnelRadius    * funnelRadius;     // 38.485 cm²
  containerArea    = 3.1416 * containerRadius * containerRadius;  // 63.617 cm²
  conversionFactor = (containerArea / funnelArea) * 10.0;         // 16.53 mm/cm

  Serial.print("Funnel Area: ");      Serial.print(funnelArea);      Serial.println(" cm²");
  Serial.print("Container Area: ");   Serial.print(containerArea);   Serial.println(" cm²");
  Serial.print("Conversion Factor: "); Serial.print(conversionFactor); Serial.println(" mm/cm");

  // SERVO SETUP
  myservo.attach(servoPin);
  myservo.write(0);

  startTime = millis();
  Serial.println("ReadEase Rain Gauge Started");
}

void loop() {
  unsigned long elapsedTime = millis() - startTime;
  unsigned long elapsedSec  = elapsedTime / 1000;

  Serial.print("Time Elapsed: ");
  Serial.print(elapsedSec);
  Serial.println(" sec");

  // TRIGGER ULTRASONIC SENSOR
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);
  duration = pulseIn(ECHO_PIN, HIGH, 30000);

  // CALCULATE DISTANCE
  distance = duration * 0.034 / 2 ;

  // CALCULATE WATER HEIGHT
  waterHeight = containerHeight - distance;
  if (waterHeight < 0)                waterHeight = 0;
  if (waterHeight > containerHeight)  waterHeight = containerHeight;

  // CALCULATE WATER VOLUME (cm³ = ml)
  waterVolume = containerArea * waterHeight;

  // CALCULATE RAINFALL (mm)
  rainfall = waterHeight * conversionFactor;

  // SERIAL OUTPUT
  Serial.print("Distance: ");      Serial.print(distance);     Serial.print(" cm");
  Serial.print(" | Water Height: "); Serial.print(waterHeight);  Serial.print(" cm");
  Serial.print(" | Water Volume: "); Serial.print(waterVolume);  Serial.print(" ml");
  Serial.print(" | Rainfall: ");   Serial.print(rainfall);     Serial.println(" mm");

  // SEND ONCE AT MID POINT (5 sec)
  if (elapsedSec >= send_time && !dataSent) {
    Serial.println("Mid-cycle: Sending data to Supabase...");
    sendToSupabase(rainfall);
    dataSent = true;
  }

  // DRAIN AT 10 SEC
  if (elapsedSec >= drop_time) {
    Serial.println("Draining water...");
    myservo.write(90);
    delay(2000);
    myservo.write(0);
    delay(2000);

    // RESET FOR NEXT CYCLE
    startTime = millis();
    dataSent  = false;
    Serial.println("Cycle reset.");
  }

  delay(1000);
}

void sendToSupabase(float rainValue) {
  if (WiFi.status() == WL_CONNECTED) {
    struct tm timeInfo;
    char timeStr[30];
    if (getLocalTime(&timeInfo)) {
      strftime(timeStr, sizeof(timeStr), "%Y-%m-%dT%H:%M:%SZ", &timeInfo);
    } else {
      Serial.println("Failed to get time, skipping send.");
      return;
    }

    WiFiClientSecure client;
    client.setInsecure();
    HTTPClient http;

    http.begin(client, supabaseUrl);
    http.addHeader("Content-Type",  "application/json");
    http.addHeader("apikey",        apiKey);
    http.addHeader("Authorization", String("Bearer ") + apiKey);

    String jsonData = "{";
    jsonData += "\"gauge_value\":" + String(rainValue, 2) + ",";
    jsonData += "\"place\":\"rain_gauge_1\",";
    jsonData += "\"recorded_at\":\"" + String(timeStr) + "\"";
    jsonData += "}";

    Serial.println("Sending: " + jsonData);

    int httpResponseCode = http.POST(jsonData);
    Serial.print("HTTP Response code: ");
    Serial.println(httpResponseCode);
    Serial.println(http.getString());

    http.end();
  } else {
    Serial.println("WiFi disconnected, skipping send.");
  }
}