package com.fuerzabasadaenevidencia.equipo

import android.os.Handler
import android.os.Looper
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import org.json.JSONObject

/**
 * (Tanda del fin de semana, 18/12/2026) La sesión en la pantalla bloqueada de Android (SesionAviso.kt). Lo mismo que hace
 * FbeWidgets en el iPhone para la tarjeta en vivo, con los mismos nombres (la web elige uno u otro: ui/widgets-app.js):
 *   · sesionVivo({ sesion, desde, ejercicio, siguiente, hechas, total, marca?, reps?, descanso?, rpe? })
 *   · descansoEmpezar({ fin, inicio, serie, ejercicio, ahora, sesion, hechas, total }) y descansoTerminar()
 *   · seriesHechas(): { lista: [{ marca, t, rpe? }] } (y la cola queda vacía); descansoEstado(): { activo, fin? }
 *   · evento «descanso» ({ accion: "hecha" | "mas30" | "saltar", fin? }) cuando se toca el aviso con la app viva
 * Se registra en MainActivity.java.
 */
@CapacitorPlugin(name = "FbeSesion")
class FbeSesionPlugin : Plugin() {
    override fun load() { actual = this }

    private fun copiar(call: PluginCall, claves: List<String>): JSONObject {
        val d = call.data
        val e = JSONObject()
        for (k in claves) if (d.has(k) && !d.isNull(k)) e.put(k, d.get(k))
        return e
    }

    @PluginMethod
    fun sesionVivo(call: PluginCall) {
        SesionAviso.ponerSesion(context, copiar(call, listOf("sesion", "desde", "ejercicio", "siguiente", "hechas", "total", "marca", "reps", "descanso", "rpe")))
        call.resolve(JSObject().put("ok", true))
    }

    @PluginMethod
    fun descansoEmpezar(call: PluginCall) {
        val fin = call.getDouble("fin") ?: 0.0
        if (fin <= System.currentTimeMillis()) { call.resolve(JSObject().put("ok", false)); return }
        SesionAviso.ponerDescanso(context, copiar(call, listOf("fin", "inicio", "serie", "ejercicio", "ahora", "sesion", "hechas", "total")))
        call.resolve(JSObject().put("ok", true))
    }

    @PluginMethod
    fun descansoTerminar(call: PluginCall) {
        SesionAviso.quitar(context)
        call.resolve()
    }

    @PluginMethod
    fun seriesHechas(call: PluginCall) {
        call.resolve(JSObject().put("lista", JSArray(SesionAviso.tomarHechas(context).toString())))
    }

    @PluginMethod
    fun descansoEstado(call: PluginCall) {
        val e = SesionAviso.leer(context)
        val fin = e?.optDouble("fin", 0.0) ?: 0.0
        if (e?.optString("modo") == "descanso" && fin > System.currentTimeMillis()) call.resolve(JSObject().put("activo", true).put("fin", fin))
        else call.resolve(JSObject().put("activo", false))
    }

    fun emitir(d: JSObject) = notifyListeners("descanso", d, true)

    companion object {
        @Volatile var actual: FbeSesionPlugin? = null
        /** A la web, si la app está viva (si no, lo recoge al volver: seriesHechas) */
        fun avisar(x: JSONObject) {
            val p = actual ?: return
            val d = try { JSObject(x.toString()) } catch (_: Throwable) { return }
            Handler(Looper.getMainLooper()).post { try { p.emitir(d) } catch (_: Throwable) { } }
        }
    }
}
