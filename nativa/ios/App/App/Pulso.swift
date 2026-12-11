import Foundation
import CoreBluetooth

/// (Mejoras nativas, 11/12/2026) El pulso en directo de una banda de pecho (o cualquier pulsómetro Bluetooth que use el
/// servicio estándar de frecuencia cardiaca, 0x180D) durante la sesión. Solo se lee mientras la sesión lo pide y no se
/// guarda en ningún sitio: se enseña en la pantalla de la sesión (ui/atleta/PulsoSesion.jsx). La última banda se recuerda
/// (solo su identificador, en este iPhone) para volver a conectarla sola.
final class PulsoBLE: NSObject, CBCentralManagerDelegate, CBPeripheralDelegate {
    static let shared = PulsoBLE()
    static let servicio = CBUUID(string: "180D")
    static let medida = CBUUID(string: "2A37")
    private static let claveUltima = "fbe-pulso-banda"

    /// Lo que se va sabiendo: (bpm, nombre de la banda) y el estado ("buscando", "conectando", "conectada", "perdida", "apagado", "sin-permiso")
    var alPulso: ((Int, String) -> Void)?
    var alEstado: ((String) -> Void)?

    private var central: CBCentralManager?
    private var encontradas: [UUID: CBPeripheral] = [:]
    private var banda: CBPeripheral?
    private var alEncontrar: (([[String: Any]]) -> Void)?
    private var pendiente: (() -> Void)?

    private func asegurar(_ luego: @escaping () -> Void) {
        if let c = central, c.state == .poweredOn { luego(); return }
        pendiente = luego
        if central == nil { central = CBCentralManager(delegate: self, queue: .main) }
    }

    /// Busca bandas unos segundos y devuelve [{id, nombre}] (la recordada, primero)
    func buscar(segundos: Double = 5, listo: @escaping ([[String: Any]]) -> Void) {
        asegurar { [weak self] in
            guard let self, let c = self.central else { listo([]); return }
            self.encontradas = [:]
            // (las que ya están conectadas al iPhone, por ejemplo con otra app, también valen)
            for p in c.retrieveConnectedPeripherals(withServices: [Self.servicio]) { self.encontradas[p.identifier] = p }
            self.alEstado?("buscando")
            c.scanForPeripherals(withServices: [Self.servicio], options: nil)
            DispatchQueue.main.asyncAfter(deadline: .now() + segundos) {
                c.stopScan()
                let ultima = UserDefaults.standard.string(forKey: Self.claveUltima)
                let lista = self.encontradas.values
                    .map { ["id": $0.identifier.uuidString, "nombre": $0.name ?? "Pulsómetro", "recordada": $0.identifier.uuidString == ultima] as [String: Any] }
                    .sorted { ($0["recordada"] as? Bool ?? false) && !($1["recordada"] as? Bool ?? false) }
                listo(lista)
            }
        }
    }

    func conectar(id: String) {
        asegurar { [weak self] in
            guard let self, let c = self.central, let uuid = UUID(uuidString: id) else { return }
            let p = self.encontradas[uuid] ?? c.retrievePeripherals(withIdentifiers: [uuid]).first
            guard let p else { self.alEstado?("perdida"); return }
            self.soltar(olvidar: false)
            self.banda = p
            p.delegate = self
            self.alEstado?("conectando")
            c.connect(p, options: nil)
            UserDefaults.standard.set(id, forKey: Self.claveUltima)
        }
    }

    /// Vuelve a conectar la última, si la hay (sin buscar)
    func conectarUltima() -> Bool {
        guard let id = UserDefaults.standard.string(forKey: Self.claveUltima) else { return false }
        conectar(id: id)
        return true
    }

    func soltar(olvidar: Bool) {
        if let b = banda { central?.cancelPeripheralConnection(b) }
        banda = nil
        if olvidar { UserDefaults.standard.removeObject(forKey: Self.claveUltima) }
    }

    // MARK: CBCentralManagerDelegate

    func centralManagerDidUpdateState(_ c: CBCentralManager) {
        switch c.state {
        case .poweredOn:
            let p = pendiente
            pendiente = nil
            p?()
        case .unauthorized: alEstado?("sin-permiso")
        case .poweredOff: alEstado?("apagado")
        default: break
        }
    }
    func centralManager(_ c: CBCentralManager, didDiscover p: CBPeripheral, advertisementData: [String: Any], rssi RSSI: NSNumber) {
        encontradas[p.identifier] = p
    }
    func centralManager(_ c: CBCentralManager, didConnect p: CBPeripheral) {
        alEstado?("conectada")
        p.discoverServices([Self.servicio])
    }
    func centralManager(_ c: CBCentralManager, didFailToConnect p: CBPeripheral, error: Error?) {
        alEstado?("perdida")
    }
    func centralManager(_ c: CBCentralManager, didDisconnectPeripheral p: CBPeripheral, error: Error?) {
        guard p.identifier == banda?.identifier else { return }
        alEstado?("perdida")
        // (se ha ido de alcance o se ha quedado sin pila: se reintenta solo cuando vuelva)
        if error != nil { c.connect(p, options: nil) }
    }

    // MARK: CBPeripheralDelegate

    func peripheral(_ p: CBPeripheral, didDiscoverServices error: Error?) {
        for s in p.services ?? [] where s.uuid == Self.servicio { p.discoverCharacteristics([Self.medida], for: s) }
    }
    func peripheral(_ p: CBPeripheral, didDiscoverCharacteristicsFor s: CBService, error: Error?) {
        for ch in s.characteristics ?? [] where ch.uuid == Self.medida { p.setNotifyValue(true, for: ch) }
    }
    func peripheral(_ p: CBPeripheral, didUpdateValueFor ch: CBCharacteristic, error: Error?) {
        guard ch.uuid == Self.medida, let d = ch.value, let bpm = Self.leer(d) else { return }
        alPulso?(bpm, p.name ?? "Pulsómetro")
    }

    /// La medida estándar (Heart Rate Measurement): el primer bit dice si va en 8 o en 16 bits
    static func leer(_ d: Data) -> Int? {
        let b = [UInt8](d)
        guard b.count >= 2 else { return nil }
        let v = (b[0] & 0x01) == 0 ? Int(b[1]) : (b.count >= 3 ? Int(b[1]) | (Int(b[2]) << 8) : 0)
        return (25...250).contains(v) ? v : nil
    }
}
