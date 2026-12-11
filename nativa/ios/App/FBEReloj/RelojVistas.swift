import SwiftUI

/// (Apple Watch) Las pantallas del reloj. Colores de la marca (los de los widgets): noche, morado, lila y oro.
enum ColorReloj {
    static let morado = Color(red: 0.42, green: 0.27, blue: 0.85)
    static let lila = Color(red: 0.72, green: 0.62, blue: 1.0)
    static let oro = Color(red: 0.95, green: 0.76, blue: 0.33)
}

struct InicioReloj: View {
    @EnvironmentObject var conexion: ConexionReloj
    @EnvironmentObject var entreno: EntrenoReloj

    var body: some View {
        NavigationStack {
            if let v = conexion.vivo {
                SesionReloj(vivo: v)
            } else {
                HoyReloj()
            }
        }
    }
}

/// Lo de hoy: la sesión con sus ejercicios y la semana (lo mismo que los widgets)
struct HoyReloj: View {
    @EnvironmentObject var conexion: ConexionReloj
    @EnvironmentObject var entreno: EntrenoReloj

    var body: some View {
        let d = conexion.datos
        List {
            if let h = d?.hoy, d?.fecha == FechaMadrid.dia(), let titulo = h.titulo {
                Section {
                    VStack(alignment: .leading, spacing: 2) {
                        if let dia = h.dia { Text(dia.uppercased()).font(.caption2).foregroundStyle(ColorReloj.lila) }
                        Text(titulo).font(.headline)
                        if let detalle = h.detalle, !detalle.isEmpty { Text(detalle).font(.caption).foregroundStyle(.secondary) }
                        if h.estado == "hecha" { Label("Hecha", systemImage: "checkmark.circle.fill").font(.caption).foregroundStyle(ColorReloj.oro) }
                    }
                }
                if let ejercicios = h.ejercicios, !ejercicios.isEmpty {
                    Section("Ejercicios") {
                        ForEach(Array(ejercicios.enumerated()), id: \.offset) { _, e in
                            VStack(alignment: .leading, spacing: 1) {
                                Text(e.n).font(.footnote)
                                if let p = e.p, !p.isEmpty { Text(p).font(.caption2).foregroundStyle(.secondary) }
                            }
                        }
                    }
                }
                if let s = d?.semana, s.total > 0 {
                    Section("Tu semana") {
                        Text("\(s.hechas) de \(s.total) sesiones").font(.footnote)
                    }
                }
            } else {
                Text("Abre FBE Equipo en el iPhone para ver aquí tu sesión de hoy.")
                    .font(.footnote).foregroundStyle(.secondary)
            }
            Section {
                BotonEntreno()
            } footer: {
                Text("Al empezar la sesión en el iPhone, el reloj se abre solo y mide tu pulso.")
            }
        }
        .navigationTitle("FBE Equipo")
    }
}

/// La sesión en vivo: el ejercicio, la serie que toca, el descanso y el pulso
struct SesionReloj: View {
    let vivo: SesionVivaReloj
    @EnvironmentObject var entreno: EntrenoReloj
    @EnvironmentObject var conexion: ConexionReloj

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 6) {
                if let s = vivo.sesion { Text(s.uppercased()).font(.caption2).foregroundStyle(ColorReloj.lila).lineLimit(1) }
                if let e = vivo.ejercicio ?? vivo.ahora { Text(e).font(.headline).lineLimit(2) }
                if vivo.modo == "descanso", let fin = vivo.fin, fin > Date() {
                    // La cuenta atrás y los botones, a la vista sin bajar; lo de luego, debajo y más pequeño
                    VStack(alignment: .leading, spacing: 0) {
                        Text("Descanso").font(.caption2).foregroundStyle(.secondary)
                        Text(timerInterval: Date()...fin, countsDown: true)
                            .font(.system(size: 40, weight: .semibold, design: .rounded))
                            .monospacedDigit()
                            .foregroundStyle(ColorReloj.oro)
                    }
                    BotonesDescanso()
                    if let siguiente = vivo.serie { Text("Luego: \(siguiente)").font(.caption2).foregroundStyle(.secondary).lineLimit(2) }
                } else if let serie = vivo.serie {
                    Text(serie).font(.title3).foregroundStyle(ColorReloj.oro).lineLimit(2)
                }
                if let h = vivo.hechas, let t = vivo.total, t > 0 {
                    ProgressView(value: Double(min(h, t)), total: Double(t)) {
                        Text("\(h) de \(t) series").font(.caption2)
                    }
                    .tint(ColorReloj.morado)
                }
                PulsoReloj()
                BotonEntreno()
            }
            .padding(.horizontal, 4)
        }
        .navigationTitle("Sesión")
        .navigationBarTitleDisplayMode(.inline)
    }
}

/// «+30 s» y «Saltar», como en la pantalla bloqueada (los hace el iPhone)
struct BotonesDescanso: View {
    @EnvironmentObject var conexion: ConexionReloj

    var body: some View {
        if conexion.alcanzable {
            HStack(spacing: 6) {
                Button { conexion.mandarAccion("mas30") } label: { Text("+30 s").frame(maxWidth: .infinity) }
                Button { conexion.mandarAccion("saltar") } label: { Text("Saltar").frame(maxWidth: .infinity) }
            }
            .buttonStyle(.bordered)
        }
    }
}

struct PulsoReloj: View {
    @EnvironmentObject var entreno: EntrenoReloj

    var body: some View {
        if let bpm = entreno.bpm {
            HStack(alignment: .firstTextBaseline, spacing: 4) {
                Image(systemName: "heart.fill").foregroundStyle(.red)
                Text("\(bpm)").font(.system(size: 28, weight: .semibold, design: .rounded)).monospacedDigit()
                Text("ppm").font(.caption2).foregroundStyle(.secondary)
            }
        } else if entreno.activo {
            Label("Midiendo el pulso…", systemImage: "heart").font(.caption).foregroundStyle(.secondary)
        }
    }
}

struct BotonEntreno: View {
    @EnvironmentObject var entreno: EntrenoReloj

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            if entreno.activo {
                Button(role: .destructive) { entreno.terminar() } label: { Label("Dejar de medir", systemImage: "stop.fill") }
            } else {
                Button { entreno.empezar() } label: { Label("Medir el pulso", systemImage: "heart.fill") }
                    .tint(ColorReloj.morado)
            }
            if entreno.sinPermiso {
                Text("Para medir el pulso, permite a FBE Equipo usar Salud en los ajustes del reloj.").font(.caption2).foregroundStyle(.secondary)
            }
        }
    }
}
