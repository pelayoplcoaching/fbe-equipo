import Foundation

/// (Widgets) Lo que enseñan los widgets, tal como lo manda la web (ui/widgets-app.js, logica/widgets.js) con
/// FbeWidgets.guardar. Va entero en un JSON pequeño; los widgets solo lo leen. Las fechas, como texto (AAAA-MM-DD, de
/// Madrid), para no depender de cómo escribe la web la hora.
/// Este archivo va en la app y en la extensión de widgets (los dos lo compilan).
struct DatosWidgets: Codable {
    var v: Int = 1
    /// Cuándo lo escribió la web (ISO, solo informativo)
    var t: String?
    /// "atleta" o "coach"
    var rol: String?
    /// El día al que se refiere todo (AAAA-MM-DD, Madrid). Si los widgets lo leen otro día, no enseñan lo de ayer.
    var fecha: String?
    var hoy: Hoy?
    var falta: [Cosa]?
    var semana: Semana?
    var llegas: Llegas?
    var menu: Menu?
    var coach: Coach?
    /// (mejoras nativas, 11/12/2026) Lo de mañana, para pasada la medianoche si la app no se ha abierto (alDia)
    var manana: Manana? = nil
    /// (App Store, 15/12/2026) «Tu travesía»: el juego de los descansos (web: logica/widgets.js, piezaTravesia). No es de un día:
    /// vale aunque los datos sean de ayer
    var travesia: Travesia? = nil
    /// (App Store) Un apunte que toca repasar, para el aviso de «Apuntes por repasar» (FBEAvisos lo pone en el aviso y
    /// FBEAvisosContenido lo enseña): su id, la pregunta, la respuesta y cuántos tocan
    var repaso: Repaso? = nil
    /// (iPhone 1.0.9, 20/12/2026) «Tu equipo hoy» y los ánimos en el reloj (web: logica/widgets.js, piezaEquipo): quién del
    /// equipo ha dicho que entrena hoy y a qué hora, el reto del equipo en marcha y quién te ha animado esta semana. Es de un día
    var equipo: Equipo? = nil
    /// (1.0.10, F28) «Tu coach» (web: logica/widgets.js, piezaChat): cuántos mensajes suyos tienes sin leer, cuándo te escribió
    /// por última vez y su nombre de pila. Nunca el texto. No es de un día
    var chat: Chat? = nil

    struct Chat: Codable {
        /// Sin leer, del coach
        var n: Int?
        /// Cuándo escribió el coach por última vez (ISO)
        var u: String?
        /// Su nombre de pila
        var c: String?
    }

    struct Equipo: Codable {
        /// Hasta cuatro de los que entrenan hoy (sin ti) y cuántos son
        var hoy: [Persona]?
        var nHoy: Int?
        var reto: Reto?
        /// Hasta tres de quienes te han animado esta semana y cuántos son
        var animos: [String]?
        var nAnimos: Int?

        struct Persona: Codable, Hashable {
            /// «Carlos V.»
            var n: String
            /// «19:00» (si la dijo)
            var h: String?
        }
        struct Reto: Codable {
            /// El título del reto
            var t: String
            /// Lo que lleva (el equipo entero si es entre todos; si no, tú) y la meta
            var v: Int
            var m: Int
            /// «sesiones», «min» o «semanas»
            var u: String?
            /// true: un reto entre todos
            var eq: Bool?
        }
    }

    struct Repaso: Codable {
        var id: String
        var q: String
        var r: String
        var n: Int?
    }

    struct Travesia: Codable {
        var km: Double
        var estrellas: Int?
        var semana: Double?
        var ruta: String?
        var desde: String?
        var hacia: String?
        var faltan: Double?
        var tramo: Double?
        var reto: String?
        var retoHecho: Bool?
        var retoValor: Int?
        var retoMeta: Int?
    }

    struct Manana: Codable {
        var fecha: String
        var hoy: Hoy?
        var semana: Semana?
        var falta: [Cosa]?
    }

    /// Lo que vale para el día `hoy`: estos datos si son de hoy; si son de ayer y traen lo de mañana, eso (la sesión que
    /// toca, la semana y lo de hoy sin marcar; sin el menú ni Cómo llegas, que dependen del día); si no, tal cual (y cada
    /// widget dice «abre la app»)
    func alDia(_ hoy: String) -> DatosWidgets {
        guard fecha != hoy, let m = manana, m.fecha == hoy else { return self }
        var d = self
        d.fecha = m.fecha
        d.hoy = m.hoy
        d.semana = m.semana
        d.falta = m.falta
        d.menu = nil
        d.llegas = nil
        d.equipo = nil
        d.manana = nil
        return d
    }

    struct Hoy: Codable {
        /// «jueves 10»
        var dia: String?
        /// "entreno", "hecha", "descanso", "semana" (semana completa) o "sin" (sin programa)
        var estado: String?
        /// «Pierna A»
        var titulo: String?
        /// «55 min · 6 ejercicios»
        var detalle: String?
        /// «semana 3 de Fuerza base»
        var sub: String?
        var ejercicios: [Ejercicio]?
    }
    struct Ejercicio: Codable, Hashable {
        var n: String
        var p: String?
    }
    /// Una casilla de «Lo de hoy» (un protocolo o un suplemento): id con su tipo delante ("p:luz", "s:creatina")
    struct Cosa: Codable, Hashable, Identifiable {
        var id: String
        var txt: String
        var hecho: Bool
        /// (avisos) la hora de su aviso («08:30») y el nombre como lo dice el aviso («Te toca: …»), para «Hecho»
        var h: String? = nil
        var t: String? = nil
    }
    struct Semana: Codable {
        var dias: [Dia]
        var hechas: Int
        var total: Int
        var racha: Int?
    }
    /// e: "hecho", "hoy", "prog" (programado) o "no"
    struct Dia: Codable, Hashable {
        var l: String
        var e: String
    }
    struct Llegas: Codable {
        var sueno: String?
        var frase: String?
        /// "bien", "medio" o "bajo" (el color del punto)
        var nivel: String?
    }
    struct Menu: Codable {
        var id: String?
        /// «Ahora toca · comida» o «Lo siguiente · cena»
        var cab: String?
        var plato: String?
        /// «42 g de proteína» (o nada, si su plan no enseña cifras)
        var cifra: String?
        /// «78 g» y «de 130 g hoy»
        var llevas: String?
        var de: String?
        var comido: Bool?
        /// (avisos) lo que queda por comer hoy, para «Me lo he comido» en el aviso de cada comida
        var pend: [Plato]? = nil
        /// (1.0.7) el nombre de la foto del plato (la de la casa de esa receta o la de su tipo de plato), guardada aparte
        /// (AlmacenWidgets.guardarFotoMenu); el widget la enseña si coincide
        var foto: String? = nil
    }
    struct Plato: Codable, Hashable {
        var id: String
        var toma: String
        var t: String
    }
    struct Coach: Codable {
        var revisar: Revisar?
        var escribir: [Persona]?
    }
    struct Revisar: Codable {
        var total: Int
        var sesiones: Int?
        var checkin: Int?
        var videos: Int?
        var semanalHechas: Int?
        var semanalTotal: Int?
    }
    struct Persona: Codable, Hashable, Identifiable {
        var id: String
        var ini: String
        var nombre: String
        var motivo: String
    }
}

/// Lo que se marca desde un widget sin abrir la app («Lo de hoy» y «Me lo he comido»). La app lo recoge al abrirse
/// (FbeWidgets.recoger) y lo apunta como si se hubiera tocado dentro.
struct MarcaWidget: Codable, Hashable {
    /// "cosa" o "comida"
    var tipo: String
    var id: String
    var hecho: Bool
    /// El día en que se marcó (AAAA-MM-DD, Madrid)
    var fecha: String
    /// Cuándo (ISO)
    var t: String
}

/// Dónde se guardan: en un grupo del llavero que comparten la app y la extensión (keychain-access-groups, con el prefijo
/// del equipo; no necesita ningún identificador nuevo en la cuenta de Apple). Pequeño y legible tras el primer
/// desbloqueo, que es cuando WidgetKit pide los datos.
enum AlmacenWidgets {
    private static let servicio = "com.fuerzabasadaenevidencia.equipo.widgets"
    private static let cuentaDatos = "datos"
    private static let cuentaCola = "cola"

    /// El grupo, del Info.plist de cada objetivo («$(AppIdentifierPrefix)com.fuerzabasadaenevidencia.equipo.compartido»)
    private static var grupo: String? {
        guard let g = Bundle.main.object(forInfoDictionaryKey: "FBEGrupoLlavero") as? String, !g.isEmpty, !g.hasPrefix("$(") else { return nil }
        return g
    }

    private static func consulta(_ cuenta: String) -> [String: Any] {
        var q: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: servicio,
            kSecAttrAccount as String: cuenta,
        ]
        if let g = grupo { q[kSecAttrAccessGroup as String] = g }
        return q
    }

    static func leer(_ cuenta: String) -> Data? {
        var q = consulta(cuenta)
        q[kSecReturnData as String] = true
        q[kSecMatchLimit as String] = kSecMatchLimitOne
        var r: AnyObject?
        guard SecItemCopyMatching(q as CFDictionary, &r) == errSecSuccess else { return nil }
        return r as? Data
    }

    @discardableResult
    static func escribir(_ cuenta: String, _ datos: Data) -> Bool {
        let q = consulta(cuenta)
        let cambios: [String: Any] = [
            kSecValueData as String: datos,
            kSecAttrAccessible as String: kSecAttrAccessibleAfterFirstUnlock,
        ]
        let s = SecItemUpdate(q as CFDictionary, cambios as CFDictionary)
        if s == errSecSuccess { return true }
        if s != errSecItemNotFound { return false }
        var nuevo = q
        for (k, v) in cambios { nuevo[k] = v }
        return SecItemAdd(nuevo as CFDictionary, nil) == errSecSuccess
    }

    static func borrar(_ cuenta: String) {
        SecItemDelete(consulta(cuenta) as CFDictionary)
    }

    // MARK: lo que manda la web

    /// Lo guardado, ya puesto al día (alDia: pasada la medianoche, lo de mañana que dejó la app)
    static func datos(_ hoy: String = FechaMadrid.dia()) -> DatosWidgets? {
        guard let d = leer(cuentaDatos) else { return nil }
        return (try? JSONDecoder().decode(DatosWidgets.self, from: d))?.alDia(hoy)
    }

    @discardableResult
    static func guardarDatos(_ json: Data) -> Bool {
        // (solo si se entiende: un JSON roto no borra lo que había)
        guard (try? JSONDecoder().decode(DatosWidgets.self, from: json)) != nil else { return false }
        return escribir(cuentaDatos, json)
    }

    /// (1.0.10, F28) «Tu coach», al momento (FBEAvisos): llega un mensaje del coach, uno más sin leer y su hora. Solo atleta
    @discardableResult
    static func sumarMensajeCoach(_ ahora: Date = Date()) -> Bool {
        guard let raw = leer(cuentaDatos), var d = try? JSONDecoder().decode(DatosWidgets.self, from: raw), d.rol == "atleta" else { return false }
        var q = d.chat ?? DatosWidgets.Chat()
        q.n = min(99, (q.n ?? 0) + 1)
        q.u = ISO8601DateFormatter().string(from: ahora)
        d.chat = q
        guard let j = try? JSONEncoder().encode(d) else { return false }
        return escribir(cuentaDatos, j)
    }

    /// (nativas 8) Un aviso del servidor cambia el widget del coach al momento (FBEAvisos), sin abrir la app: una sesión,
    /// un check-in o un vídeo más por revisar. true si ha cambiado algo
    @discardableResult
    static func sumarPorRevisar(_ que: String) -> Bool {
        guard let raw = leer(cuentaDatos), var d = try? JSONDecoder().decode(DatosWidgets.self, from: raw),
              d.rol == "coach", var r = d.coach?.revisar else { return false }
        switch que {
        case "sesiones": r.sesiones = (r.sesiones ?? 0) + 1
        case "checkin": r.checkin = (r.checkin ?? 0) + 1
        case "videos": r.videos = (r.videos ?? 0) + 1
        default: return false
        }
        r.total += 1
        d.coach?.revisar = r
        guard let j = try? JSONEncoder().encode(d) else { return false }
        return escribir(cuentaDatos, j)
    }

    /// (Pelayo, 14/12/2026: «según tu criterio») El widget Hoy del atleta, al momento (FBEAvisos): con el aviso de la sesión
    /// de hoy o del plan, el servidor manda las sesiones que le quedan hoy. Solo si lo guardado es de hoy (o lo de mañana que
    /// dejó la app ayer) y dice otra cosa: entonces pone la sesión del servidor, sin el detalle ni los ejercicios de antes
    /// (al abrir la app vuelve a ponerlo todo). Con la sesión ya hecha hoy, no toca nada. true si ha cambiado algo
    @discardableResult
    static func ponerHoyServidor(fecha: String, nombres: [String]) -> Bool {
        let hoy = FechaMadrid.dia()
        let lista = nombres.map { $0.trimmingCharacters(in: .whitespacesAndNewlines) }.filter { !$0.isEmpty }
        guard fecha == hoy, !lista.isEmpty, let raw = leer(cuentaDatos),
              let guardado = try? JSONDecoder().decode(DatosWidgets.self, from: raw), guardado.rol != "coach" else { return false }
        var d = guardado.alDia(hoy)
        guard d.fecha == hoy, d.hoy?.estado != "hecha" else { return false }
        let titulo = lista.count == 1 ? (lista[0].count > 40 ? String(lista[0].prefix(39)) + "…" : lista[0]) : "\(lista.count) sesiones"
        if d.hoy?.estado == "entreno", d.hoy?.titulo == titulo { return false }
        d.hoy = DatosWidgets.Hoy(dia: d.hoy?.dia ?? diaCorto(hoy), estado: "entreno", titulo: titulo, detalle: nil, sub: nil, ejercicios: nil)
        guard let j = try? JSONEncoder().encode(d) else { return false }
        return escribir(cuentaDatos, j)
    }
    /// «jueves 10» (como diaCorto de logica/widgets.js)
    private static func diaCorto(_ iso: String) -> String? {
        let p = iso.split(separator: "-").compactMap { Int($0) }
        guard p.count == 3 else { return nil }
        var c = Calendar(identifier: .gregorian)
        c.timeZone = TimeZone(identifier: "UTC") ?? .current
        guard let f = c.date(from: DateComponents(year: p[0], month: p[1], day: p[2])) else { return nil }
        let dias = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"]
        return "\(dias[(c.component(.weekday, from: f) - 1) % 7]) \(p[2])"
    }

    static func borrarTodo() {
        AlmacenEjercicios.borrar()
        borrar(cuentaDatos)
        borrar(cuentaCola)
        borrar(cuentaRemitente)
        borrar(cuentaFotoMenu)
        // (153) y lo del chat: «Ver el mensaje en el aviso» y la llave del móvil
        borrar(AjustesChat.cuenta)
        // (1.0.10, F4) y las fotos de los atletas del coach
        _ = guardarFotosAtletas([:])
    }

    // MARK: (1.0.10, F4) las fotos de los atletas del coach, para que sus mensajes lleguen con su foto

    private static let cuentaFotosAtletas = "fotos-atletas"
    private static func cuentaFotoAtleta(_ id: String) -> String { "foto-atleta-\(id)" }
    /// La foto pequeña de un atleta (por su id de atleta, el de «#mensajes/…»), si la dejó la app del coach
    static func fotoAtleta(_ id: String) -> Data? {
        guard !id.isEmpty, id.count <= 64 else { return nil }
        return leer(cuentaFotoAtleta(id))
    }
    /// Las de ahora (id → foto): las que ya no están se borran. Cada una, como mucho 40 KB y 200 atletas. Devuelve cuántas guarda
    static func guardarFotosAtletas(_ fotos: [String: Data]) -> Int {
        let antes = leer(cuentaFotosAtletas).flatMap { try? JSONDecoder().decode([String].self, from: $0) } ?? []
        let validas = fotos.filter { !$0.key.isEmpty && $0.key.count <= 64 && !$0.value.isEmpty && $0.value.count <= 40_000 }.prefix(200)
        let ids = Set(validas.map { $0.key })
        for id in antes where !ids.contains(id) { borrar(cuentaFotoAtleta(id)) }
        var n = 0
        for (id, d) in validas {
            if leer(cuentaFotoAtleta(id)) == d || escribir(cuentaFotoAtleta(id), d) { n += 1 }
        }
        if ids.isEmpty { borrar(cuentaFotosAtletas) } else if let d = try? JSONEncoder().encode(Array(ids)) { _ = escribir(cuentaFotosAtletas, d) }
        return n
    }

    // MARK: (1.0.7) la foto del plato de «Menú de hoy»

    private static let cuentaFotoMenu = "foto-menu"
    private struct FotoMenu: Codable {
        let clave: String
        let datos: Data
    }
    /// La foto guardada, solo si es la de ese nombre (si no, nada: el widget sale sin foto)
    static func fotoMenu(_ clave: String?) -> Data? {
        guard let c = clave, !c.isEmpty, let d = leer(cuentaFotoMenu), let f = try? JSONDecoder().decode(FotoMenu.self, from: d), f.clave == c else { return nil }
        return f.datos
    }
    /// La foto del plato que toca (WebP o JPEG pequeños: como mucho 150 KB). Con la misma clave que la guardada, no escribe
    @discardableResult
    static func guardarFotoMenu(clave: String, datos: Data) -> Bool {
        guard !clave.isEmpty, clave.count <= 80, !datos.isEmpty, datos.count <= 150_000 else { return false }
        if fotoMenu(clave) == datos { return true }
        guard let d = try? JSONEncoder().encode(FotoMenu(clave: clave, datos: datos)) else { return false }
        return escribir(cuentaFotoMenu, d)
    }

    // MARK: (mejoras nativas) quién escribe, para los avisos de mensajes (FBEAvisos/NotificationService.swift)

    private static let cuentaRemitente = "remitente"
    struct Remitente: Codable {
        var nombre: String?
        /// La foto, pequeña (JPEG o PNG)
        var foto: Data?
    }
    static func remitente() -> Remitente? {
        guard let d = leer(cuentaRemitente) else { return nil }
        return try? JSONDecoder().decode(Remitente.self, from: d)
    }
    @discardableResult
    static func guardarRemitente(_ r: Remitente) -> Bool {
        guard let d = try? JSONEncoder().encode(r), d.count < 200_000 else { return false }
        return escribir(cuentaRemitente, d)
    }

    // MARK: lo marcado desde los widgets

    static func cola() -> [MarcaWidget] {
        guard let d = leer(cuentaCola) else { return [] }
        return (try? JSONDecoder().decode([MarcaWidget].self, from: d)) ?? []
    }

    /// Lo que hay en la cola, y la deja vacía
    static func recogerCola() -> [MarcaWidget] {
        let c = cola()
        if !c.isEmpty { borrar(cuentaCola) }
        return c
    }

    /// Marca una casilla o una comida: se apunta en la cola (la última marca de cada cosa manda) y se ve al momento en
    /// los datos del widget
    static func marcar(tipo: String, id: String, hecho: Bool) {
        let ahora = Date()
        let m = MarcaWidget(tipo: tipo, id: id, hecho: hecho, fecha: FechaMadrid.dia(ahora), t: ISO8601DateFormatter().string(from: ahora))
        var c = cola().filter { !($0.tipo == tipo && $0.id == id && $0.fecha == m.fecha) }
        c.append(m)
        if let d = try? JSONEncoder().encode(Array(c.suffix(200))) { escribir(cuentaCola, d) }
        guard var d = datos() else { return }
        if tipo == "cosa", var f = d.falta, let i = f.firstIndex(where: { $0.id == id }) {
            f[i].hecho = hecho
            d.falta = f
        } else if tipo == "comida", d.menu?.id == id {
            d.menu?.comido = hecho
        }
        if let j = try? JSONEncoder().encode(d) { escribir(cuentaDatos, j) }
    }
}

/// El día de Madrid (AAAA-MM-DD), que es el de la app
enum FechaMadrid {
    static let zona = TimeZone(identifier: "Europe/Madrid") ?? .current
    static func dia(_ d: Date = Date()) -> String {
        var c = Calendar(identifier: .gregorian)
        c.timeZone = zona
        let x = c.dateComponents([.year, .month, .day], from: d)
        return String(format: "%04d-%02d-%02d", x.year ?? 0, x.month ?? 0, x.day ?? 0)
    }
    /// La próxima medianoche de Madrid
    static func proximaMedianoche(_ d: Date = Date()) -> Date {
        var c = Calendar(identifier: .gregorian)
        c.timeZone = zona
        let hoy = c.startOfDay(for: d)
        return c.date(byAdding: .day, value: 1, to: hoy) ?? d.addingTimeInterval(86400)
    }
}

// MARK: (mensajes con la app oficial, migración 153) el chat desde el aviso del iPhone

/// Lo del chat que comparten la app y la extensión de los avisos (FBEAvisos), en el mismo llavero que los widgets:
///   · «Ver el mensaje en el aviso» (apagado de serie; cada uno lo enciende en Avisos → Mensajes): la extensión descarga lo
///     que dice el mensaje de la función «animar-aviso» al llegar el aviso. No pasa por Apple.
///   · la llave del móvil (30 días, solo para el chat), para escribir a tu coach sin abrir la app. La pide la web con su sesión
///     (ui/app-extra.js, renovarLlave) y se borra al cerrar sesión (FbeApp.quitarLlave y AlmacenWidgets.borrarTodo).
struct AjustesChat: Codable {
    var contenido: Bool?
    var llave: String?
    var url: String?
    /// Hasta cuándo vale la llave (segundos desde 1970)
    var hasta: Double?

    static let cuenta = "chat"

    static func actual() -> AjustesChat {
        guard let d = AlmacenWidgets.leer(cuenta), let a = try? JSONDecoder().decode(AjustesChat.self, from: d) else { return AjustesChat() }
        return a
    }

    @discardableResult
    func guardar() -> Bool {
        guard let d = try? JSONEncoder().encode(self) else { return false }
        return AlmacenWidgets.escribir(Self.cuenta, d)
    }

    var verContenido: Bool { contenido == true }

    /// La llave y su función, si aún vale
    var llaveViva: ValeChat? {
        guard let l = llave, l.hasPrefix("m."), let u = ChatAviso.funcion(url), (hasta ?? 0) > Date().timeIntervalSince1970 else { return nil }
        return ValeChat(url: u, vale: l)
    }
}

/// Un vale del chat (el del aviso, 7 días, o la llave del móvil, 30) y la función a la que se manda
struct ValeChat {
    let url: URL
    let vale: String
}

/// La función «animar-aviso» del proyecto: el aviso trae su dirección y su vale («mensaje»: { u, v }; supabase/functions/
/// enviar-notificaciones/apns.js). Solo se manda a esa función de Supabase.
enum ChatAviso {
    static func funcion(_ u: String?) -> URL? {
        guard let u = u, let url = URL(string: u), url.scheme == "https", let host = url.host, host.hasSuffix(".supabase.co"),
              url.path == "/functions/v1/animar-aviso" else { return nil }
        return url
    }

    /// El vale que trae el aviso de un mensaje
    static func vale(_ info: [AnyHashable: Any]) -> ValeChat? {
        guard let m = info["mensaje"] as? [String: Any], let url = funcion(m["u"] as? String),
              let v = m["v"] as? String, v.hasPrefix("m."), v.count < 400 else { return nil }
        return ValeChat(url: url, vale: v)
    }

    /// Lo manda a la función con el vale ({ vale_m, accion, … }). `listo` recibe su «resultado» (o nil si falla)
    static func pedir(_ v: ValeChat, _ cuerpo: [String: Any], espera: TimeInterval = 20, listo: @escaping ([String: Any]?) -> Void) {
        var datos = cuerpo
        datos["vale_m"] = v.vale
        var r = URLRequest(url: v.url, timeoutInterval: espera)
        r.httpMethod = "POST"
        r.setValue("application/json", forHTTPHeaderField: "Content-Type")
        r.httpBody = try? JSONSerialization.data(withJSONObject: datos)
        URLSession.shared.dataTask(with: r) { d, respuesta, error in
            guard error == nil, (respuesta as? HTTPURLResponse)?.statusCode == 200, let d = d,
                  let j = try? JSONSerialization.jsonObject(with: d) as? [String: Any] else { listo(nil); return }
            listo((j["resultado"] as? [String: Any]) ?? [:])
        }.resume()
    }
}

// MARK: (1.0.12, 21/12/2026) Tus ejercicios: para el widget «Tu ejercicio» (se elige cuál), Siri y Atajos

/// Lo que se guarda de cada ejercicio que ha hecho (lo manda la web: ui/app-extra.js, indexarEjercicios). Las cifras, ya
/// escritas en su unidad (kg o lb); los puntos, para la línea del widget
struct EjercicioGuardado: Codable, Hashable {
    /// Su dirección («press-banca») y su nombre
    var s: String
    var n: String
    /// Su mejor serie («82,5 kg × 5») y cuándo («5 nov»)
    var m: String?
    var f: String?
    /// Su 1RM estimado de ahora («96,3 kg») y lo que ha cambiado en las últimas semanas («+4,2 kg»)
    var e: String?
    var c: String?
    /// La última vez que lo hizo (AAAA-MM-DD) y su serie más pesada de ese día
    var u: String?
    var us: String?
    /// El 1RM estimado de cada semana, de la más vieja a la última
    var p: [Double]?
}

enum AlmacenEjercicios {
    private static let cuenta = "ejercicios"
    static func todos() -> [EjercicioGuardado] {
        guard let d = AlmacenWidgets.leer(cuenta) else { return [] }
        return (try? JSONDecoder().decode([EjercicioGuardado].self, from: d)) ?? []
    }
    @discardableResult
    static func guardar(_ json: Data) -> Bool {
        guard let l = try? JSONDecoder().decode([EjercicioGuardado].self, from: json) else { return false }
        if l.isEmpty { AlmacenWidgets.borrar(cuenta); return true }
        guard let j = try? JSONEncoder().encode(Array(l.prefix(60))) else { return false }
        return AlmacenWidgets.escribir(cuenta, j)
    }
    static func borrar() { AlmacenWidgets.borrar(cuenta) }
    static func llano(_ t: String) -> String {
        t.folding(options: [.diacriticInsensitive, .caseInsensitive], locale: Locale(identifier: "es_ES")).lowercased()
    }
}
