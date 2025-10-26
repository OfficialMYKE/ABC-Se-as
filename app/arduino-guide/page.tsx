import Link from "next/link"

export default function ArduinoGuide() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="bg-white rounded-lg shadow-lg p-8">
          <h1 className="text-4xl font-bold text-indigo-600 mb-6">Guía de Conexión - ABC Señas</h1>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">1. Requisitos de Hardware</h2>
            <h3 className="text-xl font-semibold text-gray-700 mb-3">Opción A: Conexión Bluetooth</h3>
            <ul className="list-disc list-inside space-y-2 text-gray-700 mb-4">
              <li>Arduino Uno/Nano + Módulo Bluetooth HC-05 o HC-06</li>
              <li>O Arduino Nano 33 BLE (con Bluetooth integrado)</li>
              <li>5 sensores flex (uno por cada dedo del guante)</li>
              <li>5 resistencias de 10kΩ</li>
              <li>Guante de tela</li>
              <li>Batería de 9V o power bank para alimentación portátil</li>
              <li>Cables y protoboard</li>
            </ul>

            <h3 className="text-xl font-semibold text-gray-700 mb-3">Opción B: Conexión WiFi</h3>
            <ul className="list-disc list-inside space-y-2 text-gray-700">
              <li>ESP32 o ESP8266 (con WiFi integrado)</li>
              <li>5 sensores flex (uno por cada dedo del guante)</li>
              <li>5 resistencias de 10kΩ</li>
              <li>Guante de tela</li>
              <li>Batería de 9V o power bank para alimentación portátil</li>
              <li>Cables y protoboard</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">2. Conexión de Sensores</h2>
            <div className="bg-gray-100 p-4 rounded-lg">
              <p className="text-gray-700 mb-2">Conecta cada sensor flex de la siguiente manera:</p>
              <ul className="list-disc list-inside space-y-1 text-gray-700 ml-4">
                <li>Sensor del pulgar → Pin A0 (o GPIO 34 en ESP32)</li>
                <li>Sensor del índice → Pin A1 (o GPIO 35 en ESP32)</li>
                <li>Sensor del medio → Pin A2 (o GPIO 32 en ESP32)</li>
                <li>Sensor del anular → Pin A3 (o GPIO 33 en ESP32)</li>
                <li>Sensor del meñique → Pin A4 (o GPIO 25 en ESP32)</li>
              </ul>
              <p className="text-gray-700 mt-4">
                Cada sensor debe formar un divisor de voltaje con una resistencia de 10kΩ a tierra.
              </p>
            </div>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">3. Código Arduino (Bluetooth)</h2>
            <div className="bg-gray-900 text-green-400 p-6 rounded-lg overflow-x-auto">
              <pre className="text-sm">{`// ABC Señas - Arduino con Bluetooth
// Para Arduino Nano 33 BLE o Arduino + HC-05/HC-06

#include <ArduinoBLE.h> // Solo para Nano 33 BLE

// Pines de los sensores flex
const int THUMB = A0;
const int INDEX = A1;
const int MIDDLE = A2;
const int RING = A3;
const int PINKY = A4;

// Variables para calibración
int thumbMin = 200, thumbMax = 800;
int indexMin = 200, indexMax = 800;
int middleMin = 200, middleMax = 800;
int ringMin = 200, ringMax = 800;
int pinkyMin = 200, pinkyMax = 800;

// Variable para almacenar la letra a practicar
String targetLetter = "";

// Servicio BLE UART
BLEService uartService("6e400001-b5a3-f393-e0a9-e50e24dcca9e");
BLECharacteristic rxChar("6e400003-b5a3-f393-e0a9-e50e24dcca9e", BLENotify, 20);
BLECharacteristic txChar("6e400002-b5a3-f393-e0a9-e50e24dcca9e", BLEWrite, 20);

void setup() {
  Serial.begin(9600);
  
  // Inicializar BLE
  if (!BLE.begin()) {
    Serial.println("Error al iniciar BLE");
    while (1);
  }
  
  BLE.setLocalName("ABC Señas");
  BLE.setAdvertisedService(uartService);
  uartService.addCharacteristic(rxChar);
  uartService.addCharacteristic(txChar);
  BLE.addService(uartService);
  
  BLE.advertise();
  Serial.println("Esperando conexión Bluetooth...");
}

void loop() {
  BLEDevice central = BLE.central();
  
  if (central) {
    Serial.println("Conectado!");
    
    while (central.connected()) {
      // Verificar si hay datos recibidos
      if (txChar.written()) {
        String received = "";
        int len = txChar.valueLength();
        const uint8_t* data = txChar.value();
        
        for (int i = 0; i < len; i++) {
          received += (char)data[i];
        }
        
        // Procesar comando PRACTICE:X
        if (received.startsWith("PRACTICE:")) {
          targetLetter = received.substring(9);
          targetLetter.trim();
          Serial.println("Practicando: " + targetLetter);
          
          // Validar la seña
          delay(1000); // Dar tiempo al usuario
          bool isCorrect = validateSign(targetLetter);
          
          // Enviar resultado
          String result = isCorrect ? "CORRECT" : "INCORRECT";
          rxChar.writeValue(result.c_str());
          Serial.println("Resultado: " + result);
        }
      }
      
      delay(100);
    }
    
    Serial.println("Desconectado");
  }
}

bool validateSign(String letter) {
  // Leer valores de los sensores
  int thumb = analogRead(THUMB);
  int index = analogRead(INDEX);
  int middle = analogRead(MIDDLE);
  int ring = analogRead(RING);
  int pinky = analogRead(PINKY);
  
  // Normalizar valores (0-100)
  int t = map(thumb, thumbMin, thumbMax, 0, 100);
  int i = map(index, indexMin, indexMax, 0, 100);
  int m = map(middle, middleMin, middleMax, 0, 100);
  int r = map(ring, ringMin, ringMax, 0, 100);
  int p = map(pinky, pinkyMin, pinkyMax, 0, 100);
  
  // Detectar la seña actual
  String detected = detectSign(t, i, m, r, p);
  
  // Comparar con la letra objetivo
  return detected.equalsIgnoreCase(letter);
}

String detectSign(int t, int i, int m, int r, int p) {
  // Umbrales: >70 = dedo doblado, <30 = dedo extendido
  
  // Letra A: puño cerrado con pulgar al lado
  if (t < 30 && i > 70 && m > 70 && r > 70 && p > 70) return "A";
  
  // Letra B: dedos extendidos, pulgar doblado
  if (t > 70 && i < 30 && m < 30 && r < 30 && p < 30) return "B";
  
  // Letra C: forma de C con la mano
  if (t < 50 && i < 50 && m < 50 && r < 50 && p < 50) return "C";
  
  // Número 1: solo índice extendido
  if (t > 70 && i < 30 && m > 70 && r > 70 && p > 70) return "1";
  
  // Número 5: todos los dedos extendidos
  if (t < 30 && i < 30 && m < 30 && r < 30 && p < 30) return "5";
  
  // Agregar más patrones según tu alfabeto de señas
  
  return "";
}

// NOTA: Para HC-05/HC-06 (sin BLE), usa Serial en lugar de BLE
// y elimina las líneas relacionadas con BLE
`}</pre>
            </div>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">4. Código Arduino (WiFi - ESP32)</h2>
            <div className="bg-gray-900 text-green-400 p-6 rounded-lg overflow-x-auto">
              <pre className="text-sm">{`// ABC Señas - ESP32 con WiFi
#include <WiFi.h>
#include <WebServer.h>

// Configuración WiFi
const char* ssid = "TU_RED_WIFI";
const char* password = "TU_CONTRASEÑA";

// Servidor web en puerto 80
WebServer server(80);

// Pines de los sensores (GPIO en ESP32)
const int THUMB = 34;
const int INDEX = 35;
const int MIDDLE = 32;
const int RING = 33;
const int PINKY = 25;

// Variable para almacenar la letra a practicar
String targetLetter = "";
String lastResult = "";

void setup() {
  Serial.begin(115200);
  
  // Conectar a WiFi
  WiFi.begin(ssid, password);
  Serial.print("Conectando a WiFi");
  
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  
  Serial.println("");
  Serial.println("WiFi conectado!");
  Serial.print("Dirección IP: ");
  Serial.println(WiFi.localIP());
  
  // Configurar rutas del servidor
  server.on("/status", HTTP_GET, handleStatus);
  server.on("/practice", HTTP_POST, handlePractice);
  server.on("/data", HTTP_GET, handleData);
  
  // Habilitar CORS
  server.enableCORS(true);
  
  server.begin();
  Serial.println("Servidor HTTP iniciado");
}

void loop() {
  server.handleClient();
}

void handleStatus() {
  server.send(200, "text/plain", "OK");
}

void handlePractice() {
  if (server.hasArg("plain")) {
    targetLetter = server.arg("plain");
    targetLetter.trim();
    
    Serial.println("Practicando: " + targetLetter);
    
    // Validar la seña
    delay(1000);
    bool isCorrect = validateSign(targetLetter);
    
    lastResult = isCorrect ? "CORRECT" : "INCORRECT";
    Serial.println("Resultado: " + lastResult);
    
    server.send(200, "text/plain", lastResult);
  } else {
    server.send(400, "text/plain", "Bad Request");
  }
}

void handleData() {
  server.send(200, "text/plain", lastResult);
  lastResult = ""; // Limpiar después de enviar
}

bool validateSign(String letter) {
  // Leer valores de los sensores
  int thumb = analogRead(THUMB);
  int index = analogRead(INDEX);
  int middle = analogRead(MIDDLE);
  int ring = analogRead(RING);
  int pinky = analogRead(PINKY);
  
  // Normalizar valores (ESP32 usa 0-4095)
  int t = map(thumb, 0, 4095, 0, 100);
  int i = map(index, 0, 4095, 0, 100);
  int m = map(middle, 0, 4095, 0, 100);
  int r = map(ring, 0, 4095, 0, 100);
  int p = map(pinky, 0, 4095, 0, 100);
  
  // Detectar la seña actual
  String detected = detectSign(t, i, m, r, p);
  
  return detected.equalsIgnoreCase(letter);
}

String detectSign(int t, int i, int m, int r, int p) {
  // Umbrales: >70 = dedo doblado, <30 = dedo extendido
  
  if (t < 30 && i > 70 && m > 70 && r > 70 && p > 70) return "A";
  if (t > 70 && i < 30 && m < 30 && r < 30 && p < 30) return "B";
  if (t < 50 && i < 50 && m < 50 && r < 50 && p < 50) return "C";
  if (t > 70 && i < 30 && m > 70 && r > 70 && p > 70) return "1";
  if (t < 30 && i < 30 && m < 30 && r < 30 && p < 30) return "5";
  
  // Agregar más patrones
  
  return "";
}
`}</pre>
            </div>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">5. Calibración</h2>
            <ol className="list-decimal list-inside space-y-3 text-gray-700">
              <li>
                <strong>Subir código de prueba:</strong> Primero sube un código simple que imprima los valores de todos
                los sensores por Serial Monitor.
              </li>
              <li>
                <strong>Observar valores:</strong> Abre el Monitor Serial y observa los valores cuando doblas y
                extiendes cada dedo.
              </li>
              <li>
                <strong>Determinar umbrales:</strong> Anota el valor mínimo (dedo extendido) y máximo (dedo doblado) de
                cada sensor.
              </li>
              <li>
                <strong>Ajustar código:</strong> Modifica las variables de calibración (thumbMin, thumbMax, etc.) según
                tus observaciones.
              </li>
              <li>
                <strong>Entrenar patrones:</strong> Para cada letra/número, haz la seña y anota qué dedos están doblados
                o extendidos. Agrega estos patrones a la función detectSign().
              </li>
            </ol>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">6. Uso de la Aplicación Web</h2>

            <h3 className="text-xl font-semibold text-gray-700 mb-3">Conexión Bluetooth:</h3>
            <ol className="list-decimal list-inside space-y-2 text-gray-700 mb-4">
              <li>Sube el código Bluetooth al Arduino</li>
              <li>Alimenta el Arduino con batería (para uso portátil)</li>
              <li>Abre la aplicación web en Chrome, Edge u Opera</li>
              <li>Haz clic en "Conectar Arduino" y selecciona "Bluetooth"</li>
              <li>Selecciona el dispositivo "ABC Señas" en el diálogo</li>
              <li>Una vez conectado, selecciona una letra o número para practicar</li>
              <li>Haz la seña con el guante y el Arduino validará si es correcta</li>
            </ol>

            <h3 className="text-xl font-semibold text-gray-700 mb-3">Conexión WiFi:</h3>
            <ol className="list-decimal list-inside space-y-2 text-gray-700">
              <li>Configura tu red WiFi en el código (ssid y password)</li>
              <li>Sube el código WiFi al ESP32</li>
              <li>Abre el Monitor Serial y anota la dirección IP asignada</li>
              <li>Abre la aplicación web en cualquier navegador</li>
              <li>Haz clic en "Conectar Arduino" y selecciona "WiFi"</li>
              <li>Ingresa la dirección IP del ESP32 (ej: http://192.168.1.100)</li>
              <li>Una vez conectado, practica las señas normalmente</li>
            </ol>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">7. Solución de Problemas</h2>
            <div className="space-y-4">
              <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4">
                <p className="font-bold text-yellow-800">No aparece el dispositivo Bluetooth</p>
                <p className="text-yellow-700">
                  Verifica que el nombre del dispositivo en el código sea "ABC Señas" o empiece con "ABC". Asegúrate de
                  que el Bluetooth esté activado en tu dispositivo.
                </p>
              </div>

              <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4">
                <p className="font-bold text-yellow-800">No se puede conectar por WiFi</p>
                <p className="text-yellow-700">
                  Verifica que ambos dispositivos estén en la misma red WiFi. Comprueba la dirección IP en el Monitor
                  Serial del ESP32.
                </p>
              </div>

              <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4">
                <p className="font-bold text-yellow-800">Las señas no se detectan correctamente</p>
                <p className="text-yellow-700">
                  Necesitas calibrar los sensores y entrenar los patrones de cada letra/número en la función
                  detectSign().
                </p>
              </div>

              <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4">
                <p className="font-bold text-yellow-800">La validación siempre dice "Incorrecto"</p>
                <p className="text-yellow-700">
                  Verifica que los patrones en detectSign() coincidan con las señas que estás haciendo. Usa el Monitor
                  Serial para ver los valores de los sensores en tiempo real.
                </p>
              </div>
            </div>
          </section>

          <div className="bg-indigo-50 border-l-4 border-indigo-600 p-6 mt-8">
            <h3 className="font-bold text-indigo-900 text-lg mb-2">Arquitectura de Validación</h3>
            <p className="text-indigo-800 mb-2">
              <strong>Importante:</strong> El Arduino es quien valida si la seña es correcta o incorrecta.
            </p>
            <ul className="list-disc list-inside text-indigo-800 space-y-2 ml-4">
              <li>La aplicación web envía la letra/número a practicar al Arduino</li>
              <li>El Arduino lee los sensores y detecta qué seña está haciendo el usuario</li>
              <li>El Arduino compara la seña detectada con la letra objetivo</li>
              <li>El Arduino envía "CORRECT" o "INCORRECT" de vuelta a la aplicación</li>
              <li>La aplicación muestra el feedback visual al usuario</li>
            </ul>
          </div>

          <div className="mt-8 text-center">
            <Link
              href="/"
              className="inline-block bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 px-8 rounded-lg transition-colors"
            >
              Volver a ABC Señas
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
