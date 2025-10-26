"use client"

import { useState, useEffect } from "react"
import { Check, X, BookOpen, Bluetooth, Wifi } from "lucide-react"
import Link from "next/link"

export default function ABCSignLanguageApp() {
  const [alphabet, setAlphabet] = useState<string[]>([])
  const [numbers, setNumbers] = useState<string[]>([])
  const [currentLetter, setCurrentLetter] = useState<string>("")
  const [currentImage, setCurrentImage] = useState<string>("")
  const [learnedItems, setLearnedItems] = useState<Set<string>>(new Set())
  const [isPracticing, setIsPracticing] = useState(false)
  const [showValidation, setShowValidation] = useState(false)
  const [isCorrect, setIsCorrect] = useState(false)
  const [shake, setShake] = useState(false)

  const [connectionType, setConnectionType] = useState<"none" | "bluetooth" | "wifi">("none")
  const [bluetoothDevice, setBluetoothDevice] = useState<any>(null)
  const [bluetoothCharacteristic, setBluetoothCharacteristic] = useState<any>(null)
  const [wifiUrl, setWifiUrl] = useState<string>("http://192.168.4.1") // IP por defecto del ESP32/ESP8266
  const [showConnectionModal, setShowConnectionModal] = useState(false)
  const [isBluetoothSupported, setIsBluetoothSupported] = useState(false)
  const [isConnected, setIsConnected] = useState(false)

  const getImagePath = (item: string): string => {
    const imageMap: { [key: string]: string } = {
      A: "a.png",
      B: "b.png",
      C: "c.png",
      D: "d.png",
      E: "e.png",
      F: "f.png",
      G: "g.png",
      H: "h.png",
      I: "i.png",
      J: "j.png",
      K: "k.png",
      L: "l.png",
      M: "m.png",
      N: "n.png",
      Ñ: "ñ.png",
      O: "o.png",
      P: "p.png",
      Q: "q.png",
      R: "r.png",
      S: "s.png",
      T: "t.png",
      U: "u.png",
      V: "v.png",
      W: "w.png",
      X: "x.png",
      Y: "y.png",
      Z: "z.png",
      "0": "0.png",
      "1": "1.png",
      "2": "2.png",
      "3": "3.png",
      "4": "4.png",
      "5": "5.png",
      "6": "6.png",
      "7": "7.png",
      "8": "8.png",
      "9": "9.png",
    }

    const fileName = imageMap[item.toUpperCase()]
    return fileName ? `/${fileName}` : `/placeholder.svg?height=400&width=400&query=sign+language+${item}`
  }

  useEffect(() => {
    const letters = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ".split("")
    const nums = "0123456789".split("")
    setAlphabet(letters)
    setNumbers(nums)

    const saved = localStorage.getItem("learnedItems")
    if (saved) {
      setLearnedItems(new Set(JSON.parse(saved)))
    }

    if (typeof window !== "undefined" && "bluetooth" in navigator) {
      setIsBluetoothSupported(true)
      console.log("[v0] Web Bluetooth API disponible")
    } else {
      setIsBluetoothSupported(false)
      console.log("[v0] Web Bluetooth API NO disponible")
    }
  }, [])

  useEffect(() => {
    localStorage.setItem("learnedItems", JSON.stringify(Array.from(learnedItems)))
  }, [learnedItems])

  const selectItem = (item: string) => {
    setCurrentLetter(item)
    setCurrentImage(getImagePath(item))
    setIsPracticing(false)
  }

  const toggleLearned = (item: string) => {
    const newLearned = new Set(learnedItems)
    if (newLearned.has(item)) {
      newLearned.delete(item)
    } else {
      newLearned.add(item)
    }
    setLearnedItems(newLearned)
  }

  const connectBluetooth = async () => {
    if (!isBluetoothSupported) {
      alert(
        "⚠️ Web Bluetooth API no disponible\n\n" +
          "La conexión Bluetooth requiere:\n" +
          "1. Un navegador compatible (Chrome, Edge u Opera)\n" +
          "2. Sistema operativo compatible (Windows 10+, macOS, Android, ChromeOS)\n" +
          "3. Conexión HTTPS o localhost\n\n" +
          "Por ahora, puedes usar el modo simulación para probar la app.",
      )
      return
    }

    try {
      console.log("[v0] Solicitando dispositivo Bluetooth...")

      // Solicitar dispositivo Bluetooth con el servicio UUID del Arduino
      const device = await navigator.bluetooth.requestDevice({
        filters: [{ namePrefix: "ABC" }], // Buscar dispositivos que empiecen con "ABC"
        optionalServices: ["6e400001-b5a3-f393-e0a9-e50e24dcca9e"], // UUID del servicio UART Nordic
      })

      console.log("[v0] Dispositivo seleccionado:", device.name)

      const server = await device.gatt?.connect()
      console.log("[v0] Conectado al servidor GATT")

      // Obtener el servicio UART
      const service = await server?.getPrimaryService("6e400001-b5a3-f393-e0a9-e50e24dcca9e")

      // Obtener la característica RX (para recibir datos del Arduino)
      const rxCharacteristic = await service?.getCharacteristic("6e400003-b5a3-f393-e0a9-e50e24dcca9e")

      // Suscribirse a notificaciones
      await rxCharacteristic?.startNotifications()
      rxCharacteristic?.addEventListener("characteristicvaluechanged", handleBluetoothData)

      setBluetoothDevice(device)
      setBluetoothCharacteristic(rxCharacteristic)
      setIsConnected(true)
      setConnectionType("bluetooth")
      setShowConnectionModal(false)

      console.log("[v0] ✅ Arduino conectado vía Bluetooth")
    } catch (error: any) {
      console.log("[v0] Error al conectar vía Bluetooth:", error)
      alert(
        "No se pudo conectar con el Arduino vía Bluetooth.\n\n" +
          "Verifica que:\n" +
          "- El módulo Bluetooth del Arduino esté encendido\n" +
          "- El dispositivo se llame 'ABC Señas' o empiece con 'ABC'\n" +
          "- El Bluetooth esté activado en tu dispositivo\n" +
          "- Estés usando Chrome, Edge u Opera\n\n" +
          "Puedes continuar usando el modo simulación.",
      )
    }
  }

  const handleBluetoothData = (event: any) => {
    const value = event.target.value
    const decoder = new TextDecoder("utf-8")
    const data = decoder.decode(value)

    console.log("[v0] Datos recibidos por Bluetooth:", data)
    processArduinoData(data.trim())
  }

  const connectWiFi = async () => {
    try {
      console.log("[v0] Conectando vía WiFi a:", wifiUrl)

      // Enviar solicitud de prueba al Arduino
      const response = await fetch(`${wifiUrl}/status`, {
        method: "GET",
        mode: "cors",
      })

      if (response.ok) {
        setIsConnected(true)
        setConnectionType("wifi")
        setShowConnectionModal(false)
        console.log("[v0] ✅ Arduino conectado vía WiFi")

        // Iniciar polling para recibir datos
        startWiFiPolling()
      } else {
        throw new Error("No se pudo conectar")
      }
    } catch (error) {
      console.log("[v0] Error al conectar vía WiFi:", error)
      alert(
        "No se pudo conectar con el Arduino vía WiFi.\n\n" +
          "Verifica que:\n" +
          "- El Arduino esté conectado a la red WiFi\n" +
          "- La dirección IP sea correcta (ej: http://192.168.4.1)\n" +
          "- El servidor web esté corriendo en el Arduino\n" +
          "- Ambos dispositivos estén en la misma red\n\n" +
          "Puedes continuar usando el modo simulación.",
      )
    }
  }

  const startWiFiPolling = () => {
    const pollInterval = setInterval(async () => {
      if (connectionType !== "wifi" || !isConnected) {
        clearInterval(pollInterval)
        return
      }

      try {
        const response = await fetch(`${wifiUrl}/data`, {
          method: "GET",
          mode: "cors",
        })

        if (response.ok) {
          const data = await response.text()
          if (data && data.trim()) {
            console.log("[v0] Datos recibidos por WiFi:", data)
            processArduinoData(data.trim())
          }
        }
      } catch (error) {
        console.log("[v0] Error al recibir datos por WiFi:", error)
      }
    }, 500) // Polling cada 500ms
  }

  const disconnect = async () => {
    if (connectionType === "bluetooth" && bluetoothDevice) {
      try {
        if (bluetoothCharacteristic) {
          await bluetoothCharacteristic.stopNotifications()
        }
        if (bluetoothDevice.gatt?.connected) {
          bluetoothDevice.gatt.disconnect()
        }
        console.log("[v0] Arduino desconectado (Bluetooth)")
      } catch (error) {
        console.log("[v0] Error al desconectar Bluetooth:", error)
      }
    }

    setBluetoothDevice(null)
    setBluetoothCharacteristic(null)
    setIsConnected(false)
    setConnectionType("none")
  }

  const startPractice = () => {
    if (!currentLetter) return
    setIsPracticing(true)

    if (isConnected) {
      console.log("[v0] Esperando validación del Arduino para:", currentLetter)
      sendCurrentLetterToArduino(currentLetter)
    } else {
      console.log("[v0] Modo simulación (Arduino no conectado)")
      simulateArduinoValidation()
    }
  }

  const sendCurrentLetterToArduino = async (letter: string) => {
    try {
      if (connectionType === "bluetooth" && bluetoothCharacteristic) {
        // Enviar vía Bluetooth
        const encoder = new TextEncoder()
        const data = encoder.encode(`PRACTICE:${letter}\n`)
        await bluetoothCharacteristic.writeValue(data)
        console.log("[v0] Letra enviada al Arduino (Bluetooth):", letter)
      } else if (connectionType === "wifi") {
        // Enviar vía WiFi
        await fetch(`${wifiUrl}/practice`, {
          method: "POST",
          headers: { "Content-Type": "text/plain" },
          body: letter,
          mode: "cors",
        })
        console.log("[v0] Letra enviada al Arduino (WiFi):", letter)
      }
    } catch (error) {
      console.log("[v0] Error al enviar letra al Arduino:", error)
    }
  }

  const simulateArduinoValidation = () => {
    setTimeout(() => {
      const correct = Math.random() > 0.5
      showValidationFeedback(correct)
    }, 2000)
  }

  const showValidationFeedback = (correct: boolean) => {
    setIsCorrect(correct)
    setShowValidation(true)

    if (!correct) {
      setShake(true)
      setTimeout(() => setShake(false), 500)
    }

    setTimeout(() => {
      setShowValidation(false)
      setIsPracticing(false)
    }, 2000)
  }

  const processArduinoData = (data: string) => {
    if (!isPracticing || !currentLetter) return

    console.log("[v0] Procesando validación del Arduino:", data)

    // El Arduino envía "CORRECT" o "INCORRECT"
    if (data.toUpperCase().includes("CORRECT")) {
      showValidationFeedback(true)
    } else if (data.toUpperCase().includes("INCORRECT")) {
      showValidationFeedback(false)
    }
  }

  const progress = ((learnedItems.size / (alphabet.length + numbers.length)) * 100).toFixed(0)

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <header className="bg-white shadow-md">
        <div className="container mx-auto px-4 py-6">
          <h1 className="text-4xl font-bold text-indigo-600 text-center">ABC Señas</h1>
          <p className="text-center text-gray-600 mt-2">Aprende lengua de señas con tu guante inteligente</p>

          <div className="flex justify-center mt-3">
            <Link
              href="/arduino-guide"
              className="inline-flex items-center gap-2 text-indigo-600 hover:text-indigo-800 font-medium transition-colors"
            >
              <BookOpen className="w-5 h-5" />
              Ver Guía de Conexión Arduino
            </Link>
          </div>

          <div className="flex flex-col items-center mt-4 gap-3">
            {!isConnected ? (
              <div className="flex gap-3">
                <button
                  onClick={() => setShowConnectionModal(true)}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2 px-6 rounded-lg transition-colors flex items-center gap-2"
                >
                  <Bluetooth className="w-5 h-5" />
                  Conectar Arduino
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-2 text-green-600 font-semibold">
                  <span className="w-3 h-3 bg-green-600 rounded-full animate-pulse"></span>
                  Arduino Conectado ({connectionType === "bluetooth" ? "Bluetooth" : "WiFi"})
                </span>
                <button
                  onClick={disconnect}
                  className="bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-6 rounded-lg transition-colors"
                >
                  Desconectar
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {showConnectionModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Conectar Arduino</h2>
            <p className="text-gray-600 mb-6">Elige el método de conexión:</p>

            <div className="space-y-3">
              <button
                onClick={connectBluetooth}
                disabled={!isBluetoothSupported}
                className={`w-full flex items-center gap-3 p-4 rounded-lg border-2 transition-colors ${
                  isBluetoothSupported
                    ? "border-blue-500 hover:bg-blue-50"
                    : "border-gray-300 bg-gray-100 cursor-not-allowed"
                }`}
              >
                <Bluetooth className={`w-8 h-8 ${isBluetoothSupported ? "text-blue-500" : "text-gray-400"}`} />
                <div className="text-left">
                  <div className="font-semibold text-gray-800">Bluetooth</div>
                  <div className="text-sm text-gray-600">
                    {isBluetoothSupported ? "Conexión inalámbrica de corto alcance" : "No disponible en este navegador"}
                  </div>
                </div>
              </button>

              <button
                onClick={() => {
                  const url = prompt("Ingresa la dirección IP del Arduino:", wifiUrl)
                  if (url) {
                    setWifiUrl(url)
                    connectWiFi()
                  }
                }}
                className="w-full flex items-center gap-3 p-4 rounded-lg border-2 border-green-500 hover:bg-green-50 transition-colors"
              >
                <Wifi className="w-8 h-8 text-green-500" />
                <div className="text-left">
                  <div className="font-semibold text-gray-800">WiFi</div>
                  <div className="text-sm text-gray-600">Conexión a través de red local</div>
                </div>
              </button>
            </div>

            <button
              onClick={() => setShowConnectionModal(false)}
              className="w-full mt-4 bg-gray-200 hover:bg-gray-300 text-gray-700 font-semibold py-2 px-4 rounded-lg transition-colors"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      <main className="container mx-auto px-4 py-8">
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <div className="flex justify-between items-center mb-2">
            <span className="text-lg font-semibold text-gray-700">Tu Progreso</span>
            <span className="text-2xl font-bold text-indigo-600">{progress}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-4 overflow-hidden">
            <div
              className="bg-gradient-to-r from-indigo-500 to-purple-600 h-full rounded-full transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-sm text-gray-600 mt-2">
            {learnedItems.size} de {alphabet.length + numbers.length} aprendidos
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">
              {currentLetter ? `Letra/Número: ${currentLetter}` : "Selecciona una letra o número"}
            </h2>

            <div className="relative">
              <div
                className={`bg-gray-100 rounded-lg flex items-center justify-center aspect-square ${shake ? "animate-shake" : ""}`}
              >
                {currentImage ? (
                  <img
                    src={currentImage || "/placeholder.svg"}
                    alt={`Seña para ${currentLetter}`}
                    className="w-full h-full object-contain rounded-lg"
                  />
                ) : (
                  <p className="text-gray-400 text-lg">Imagen de la seña</p>
                )}
              </div>

              {showValidation && (
                <div
                  className={`absolute inset-0 flex items-center justify-center rounded-lg ${
                    isCorrect ? "bg-green-500/90" : "bg-red-500/90"
                  } animate-fade-in`}
                >
                  <div className="text-center text-white">
                    {isCorrect ? (
                      <>
                        <Check className="w-24 h-24 mx-auto mb-4" />
                        <p className="text-3xl font-bold">¡Correcto!</p>
                      </>
                    ) : (
                      <>
                        <X className="w-24 h-24 mx-auto mb-4" />
                        <p className="text-3xl font-bold">Intenta de nuevo</p>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>

            {currentLetter && (
              <div className="mt-6 space-y-3">
                <button
                  onClick={startPractice}
                  disabled={isPracticing}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-400 text-white font-semibold py-3 px-6 rounded-lg transition-colors"
                >
                  {isPracticing ? "Practicando..." : "Practicar Seña"}
                </button>
                <button
                  onClick={() => toggleLearned(currentLetter)}
                  className={`w-full font-semibold py-3 px-6 rounded-lg transition-colors ${
                    learnedItems.has(currentLetter)
                      ? "bg-green-600 hover:bg-green-700 text-white"
                      : "bg-gray-200 hover:bg-gray-300 text-gray-700"
                  }`}
                >
                  {learnedItems.has(currentLetter) ? "✓ Aprendido" : "Marcar como aprendido"}
                </button>
              </div>
            )}
          </div>

          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-xl font-bold text-gray-800 mb-4">Alfabeto</h3>
              <div className="grid grid-cols-7 gap-2">
                {alphabet.map((letter) => (
                  <button
                    key={letter}
                    onClick={() => selectItem(letter)}
                    className={`aspect-square rounded-lg font-bold text-lg transition-all ${
                      currentLetter === letter
                        ? "bg-indigo-600 text-white scale-110"
                        : learnedItems.has(letter)
                          ? "bg-green-100 text-green-700 hover:bg-green-200"
                          : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    {letter}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-xl font-bold text-gray-800 mb-4">Números</h3>
              <div className="grid grid-cols-5 gap-2">
                {numbers.map((number) => (
                  <button
                    key={number}
                    onClick={() => selectItem(number)}
                    className={`aspect-square rounded-lg font-bold text-lg transition-all ${
                      currentLetter === number
                        ? "bg-orange-600 text-white scale-110"
                        : learnedItems.has(number)
                          ? "bg-green-100 text-green-700 hover:bg-green-200"
                          : "bg-orange-100 text-orange-700 hover:bg-orange-200"
                    }`}
                  >
                    {number}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>

      <style jsx>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-10px); }
          75% { transform: translateX(10px); }
        }
        
        @keyframes fade-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        
        .animate-shake {
          animation: shake 0.5s ease-in-out;
        }
        
        .animate-fade-in {
          animation: fade-in 0.3s ease-in-out;
        }
      `}</style>
    </div>
  )
}
