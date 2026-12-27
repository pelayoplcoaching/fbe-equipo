package com.fuerzabasadaenevidencia.equipo

import android.appwidget.AppWidgetManager
import android.content.ComponentName
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

/**
 * (28/12/2026) Lo que necesita la web para los widgets de Android (FbeWidgets.kt). Con otro nombre que el del iPhone
 * (FbeWidgets), que hace muchas más cosas: así nada de lo que es solo del iPhone se cree que aquí también está.
 *   · guardar({ json }): lo que enseñan (logica/widgets.js, soloAndroid) y que se vuelvan a pintar
 *   · recoger(): { marcas: [{ tipo, id, hecho, fecha, t }] }, lo marcado sin abrir la app (y la cola queda vacía)
 *   · borrar(): al cerrar sesión, que no enseñen nada de nadie
 *   · estado(): { puede, puestos: { hoy, lodehoy, semana } }; puede: si este móvil deja ponerlos desde la app
 *   · poner({ cual }): { ok }; Android pregunta y lo pone en la pantalla de inicio
 * Se registra en MainActivity.java.
 */
@CapacitorPlugin(name = "FbeWidgetsAndroid")
class FbeWidgetsPlugin : Plugin() {
    @PluginMethod
    fun guardar(call: PluginCall) {
        val json = call.getString("json")
        if (json == null || !WidgetsAlmacen.guardar(context, json)) { call.reject("No se han podido guardar los datos de los widgets"); return }
        FbeWidgets.refrescar(context)
        call.resolve(JSObject().put("ok", true))
    }

    @PluginMethod
    fun recoger(call: PluginCall) {
        val marcas = WidgetsAlmacen.recoger(context)
        call.resolve(JSObject().put("marcas", JSArray(marcas.toString())))
    }

    @PluginMethod
    fun borrar(call: PluginCall) {
        WidgetsAlmacen.borrar(context)
        FbeWidgets.refrescar(context)
        call.resolve()
    }

    @PluginMethod
    fun estado(call: PluginCall) {
        val puestos = JSObject()
        for (cual in FbeWidgets.CLASES.keys) puestos.put(cual, FbeWidgets.puestos(context, cual).size)
        val puede = try { AppWidgetManager.getInstance(context).isRequestPinAppWidgetSupported } catch (_: Throwable) { false }
        call.resolve(JSObject().put("puede", puede).put("puestos", puestos))
    }

    @PluginMethod
    fun poner(call: PluginCall) {
        val clase = FbeWidgets.CLASES[call.getString("cual") ?: ""]
        if (clase == null) { call.reject("No hay un widget con ese nombre"); return }
        val m = AppWidgetManager.getInstance(context)
        val ok = try { m.isRequestPinAppWidgetSupported && m.requestPinAppWidget(ComponentName(context, clase), null, null) } catch (_: Throwable) { false }
        call.resolve(JSObject().put("ok", ok))
    }
}
