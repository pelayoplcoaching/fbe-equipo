package com.fuerzabasadaenevidencia.equipo

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.util.TypedValue
import android.view.View
import android.widget.RemoteViews
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import kotlin.math.max
import kotlin.math.min

/**
 * (28/12/2026) Los widgets de Android: «Hoy», «Lo de hoy» y «Tu semana», con los mismos datos que los del iPhone
 * (nativa/ios/App/FBEWidgets). La web deja lo que enseñan (ui/widgets-app.js, logica/widgets.js) con el plugin
 * FbeWidgetsAndroid (FbeWidgetsPlugin.kt) y aquí solo se lee y se pinta.
 *   · Los datos se quedan en el móvil, en la carpeta de la app que no entra en las copias de seguridad de Google, y se borran
 *     al cerrar sesión. Aquí no llega el peso corporal ni nada de salud (logica/widgets.js, soloAndroid).
 *   · Son de un día (de Madrid): pasada la medianoche vale lo de mañana que dejó la app; si no lo hay, «Abre la app».
 *   · «Lo de hoy» se marca sin abrir la app: se apunta en una cola, se ve al momento y la app lo guarda al abrirse
 *     (recoger), como si se hubiera tocado dentro.
 */
object WidgetsAlmacen {
    private const val DATOS = "widgets-datos.json"
    private const val COLA = "widgets-cola.json"
    private val MADRID: ZoneId = ZoneId.of("Europe/Madrid")

    fun hoyMadrid(): String = LocalDate.now(MADRID).toString()

    private fun archivo(ctx: Context, nombre: String) = File(ctx.noBackupFilesDir, nombre)
    private fun texto(ctx: Context, nombre: String): String? =
        try { archivo(ctx, nombre).takeIf { it.exists() }?.readText() } catch (_: Throwable) { null }

    private fun escribir(ctx: Context, nombre: String, t: String): Boolean = try {
        // (primero en otro archivo: si el móvil se apaga a medias, lo de antes sigue entero)
        val nuevo = archivo(ctx, "$nombre.nuevo")
        nuevo.writeText(t)
        nuevo.renameTo(archivo(ctx, nombre))
    } catch (_: Throwable) { false }

    private fun crudo(ctx: Context): JSONObject? = try { texto(ctx, DATOS)?.let { JSONObject(it) } } catch (_: Throwable) { null }
    private fun cola(ctx: Context): JSONArray = try { texto(ctx, COLA)?.let { JSONArray(it) } ?: JSONArray() } catch (_: Throwable) { JSONArray() }

    /** Lo de hoy si es de hoy; si es de ayer y trae lo de mañana, eso; si no, tal cual (con su fecha, que ya no vale) */
    private fun alDia(d: JSONObject, hoy: String): JSONObject {
        if (d.optString("fecha") == hoy) return d
        val m = d.optJSONObject("manana") ?: return d
        if (m.optString("fecha") != hoy) return d
        d.put("fecha", hoy)
        for (k in listOf("hoy", "semana", "falta")) if (m.has(k) && !m.isNull(k)) d.put(k, m.get(k)) else d.remove(k)
        d.remove("manana")
        return d
    }

    private fun conMarcas(d: JSONObject, cola: JSONArray): JSONObject {
        val falta = d.optJSONArray("falta") ?: return d
        val fecha = d.optString("fecha")
        for (i in 0 until cola.length()) {
            val m = cola.optJSONObject(i) ?: continue
            if (m.optString("fecha") != fecha) continue
            for (j in 0 until falta.length()) {
                val c = falta.optJSONObject(j) ?: continue
                if (c.optString("id") == m.optString("id")) c.put("hecho", m.optBoolean("hecho"))
            }
        }
        return d
    }

    @Synchronized
    fun guardar(ctx: Context, json: String): Boolean {
        // (solo si se entiende: un texto roto no borra lo que había)
        try { JSONObject(json) } catch (_: Throwable) { return false }
        return escribir(ctx, DATOS, json)
    }

    /** Lo que vale hoy, con lo marcado desde los widgets; null si no hay nada o es de otro día */
    @Synchronized
    fun deHoy(ctx: Context): JSONObject? {
        val hoy = hoyMadrid()
        val d = alDia(crudo(ctx) ?: return null, hoy)
        return if (d.optString("fecha") == hoy) conMarcas(d, cola(ctx)) else null
    }

    /** ¿Es del coach, sin nada suyo de atleta? (lo suyo está en su modo atleta) */
    @Synchronized
    fun soloCoach(ctx: Context): Boolean = crudo(ctx)?.let { it.optString("rol") == "coach" && it.isNull("hoy") && it.isNull("semana") } ?: false

    /** Marca o desmarca una casilla: a la cola (la última marca de cada cosa manda). false si esa casilla ya no está */
    @Synchronized
    fun marcar(ctx: Context, id: String): Boolean {
        val falta = deHoy(ctx)?.optJSONArray("falta") ?: return false
        val hoy = hoyMadrid()
        val c = (0 until falta.length()).mapNotNull { falta.optJSONObject(it) }.firstOrNull { it.optString("id") == id } ?: return false
        val antes = cola(ctx)
        val nueva = JSONArray()
        for (i in max(0, antes.length() - 60) until antes.length()) {
            val m = antes.optJSONObject(i) ?: continue
            if (!(m.optString("id") == id && m.optString("fecha") == hoy)) nueva.put(m)
        }
        nueva.put(JSONObject().put("tipo", "cosa").put("id", id).put("hecho", !c.optBoolean("hecho")).put("fecha", hoy).put("t", Instant.now().toString()))
        return escribir(ctx, COLA, nueva.toString())
    }

    /** Lo marcado, para que la app lo apunte. La cola queda vacía y lo marcado pasa a los datos (el widget no parpadea) */
    @Synchronized
    fun recoger(ctx: Context): JSONArray {
        val c = cola(ctx)
        if (c.length() == 0) return c
        crudo(ctx)?.let { escribir(ctx, DATOS, conMarcas(alDia(it, hoyMadrid()), c).toString()) }
        archivo(ctx, COLA).delete()
        return c
    }

    @Synchronized
    fun borrar(ctx: Context) {
        for (n in listOf(DATOS, COLA, "$DATOS.nuevo", "$COLA.nuevo")) try { archivo(ctx, n).delete() } catch (_: Throwable) { }
    }
}

object FbeWidgets {
    const val MARCAR = "com.fuerzabasadaenevidencia.equipo.WIDGET_MARCAR"
    const val DIA = "com.fuerzabasadaenevidencia.equipo.WIDGET_DIA"

    /** El nombre de cada uno, como lo pide la web (FbeWidgetsAndroid.poner) */
    val CLASES: Map<String, Class<out AppWidgetProvider>> = linkedMapOf(
        "hoy" to WidgetHoy::class.java,
        "lodehoy" to WidgetLoDeHoy::class.java,
        "semana" to WidgetSemana::class.java,
    )

    fun puestos(ctx: Context, cual: String): IntArray = try {
        AppWidgetManager.getInstance(ctx).getAppWidgetIds(ComponentName(ctx, CLASES.getValue(cual)))
    } catch (_: Throwable) { IntArray(0) }

    fun refrescar(ctx: Context) {
        var hay = false
        val m = AppWidgetManager.getInstance(ctx) ?: return
        for (cual in CLASES.keys) for (id in puestos(ctx, cual)) { hay = true; pintar(ctx, m, id, cual) }
        if (hay) avisarDelDia(ctx)
    }

    fun pintar(ctx: Context, m: AppWidgetManager, id: Int, cual: String, opciones: Bundle? = null) {
        val o = opciones ?: m.getAppWidgetOptions(id)
        val ancho = o?.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0)?.takeIf { it > 0 } ?: if (cual == "hoy") 300 else 150
        val alto = o?.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0)?.takeIf { it > 0 } ?: 150
        try { m.updateAppWidget(id, vista(ctx, cual, ancho, alto)) } catch (_: Throwable) { }
    }

    /** Pasada la medianoche de Madrid (sin despertar al móvil: cuando se encienda), lo de hoy ya es otra cosa */
    fun avisarDelDia(ctx: Context) {
        val zona = ZoneId.of("Europe/Madrid")
        val cuando = LocalDate.now(zona).plusDays(1).atStartOfDay(zona).plusMinutes(1).toInstant().toEpochMilli()
        val p = PendingIntent.getBroadcast(ctx, 1, Intent(ctx, WidgetsReceptor::class.java).setAction(DIA), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        try { (ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager).set(AlarmManager.RTC, cuando, p) } catch (_: Throwable) { }
    }

    // ---------------------------------------------------------------- las pantallas
    private fun txt(o: JSONObject?, k: String): String? = if (o == null || o.isNull(k)) null else o.optString(k).takeIf { it.isNotBlank() }

    private fun abrir(ctx: Context, ruta: String): PendingIntent = PendingIntent.getActivity(
        ctx, 0,
        Intent(Intent.ACTION_VIEW, Uri.parse("fbeequipo://$ruta"), ctx, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )

    private fun marcar(ctx: Context, id: String): PendingIntent = PendingIntent.getBroadcast(
        ctx, 0,
        // (la dirección, distinta en cada casilla: sin ella Android las tomaría por la misma)
        Intent(ctx, WidgetsReceptor::class.java).setAction(MARCAR).setData(Uri.Builder().scheme("fbe-widget").authority("marcar").appendPath(id).build()).putExtra("id", id),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )

    /** ancho y alto, en dp: los que dice el móvil para ese widget */
    fun vista(ctx: Context, cual: String, ancho: Int, alto: Int): RemoteViews {
        val d = WidgetsAlmacen.deHoy(ctx)
        return when (cual) {
            "lodehoy" -> loDeHoy(ctx, d, ancho, alto)
            "semana" -> semana(ctx, d, ancho, alto)
            else -> hoy(ctx, d, ancho, alto)
        }
    }

    private fun aviso(ctx: Context, titulo: Int, texto: String, ruta: String): RemoteViews =
        RemoteViews(ctx.packageName, R.layout.widget_aviso).apply {
            setTextViewText(R.id.w_cab, ctx.getString(titulo))
            setTextViewText(R.id.w_aviso, texto)
            setOnClickPendingIntent(android.R.id.background, abrir(ctx, ruta))
        }

    private fun sinDatos(ctx: Context) = if (WidgetsAlmacen.soloCoach(ctx)) "Entra en tu modo atleta para ver lo tuyo." else ctx.getString(R.string.w_abre)

    private fun hoy(ctx: Context, d: JSONObject?, ancho: Int, alto: Int): RemoteViews {
        if (d == null) return aviso(ctx, R.string.w_hoy_nombre, sinDatos(ctx), "hoy")
        val h = d.optJSONObject("hoy") ?: return aviso(ctx, R.string.w_hoy_nombre, sinDatos(ctx), "hoy")
        val cosas = lista(d)
        val doble = ancho >= 250 && cosas.isNotEmpty()
        val v = RemoteViews(ctx.packageName, if (doble) R.layout.widget_hoy_ancho else R.layout.widget_hoy)
        val estado = txt(h, "estado")
        // «jueves 10» → «jue 10»
        val dia = txt(h, "dia")?.split(" ")?.let { if (it.size >= 2) "${it[0].take(3)} ${it[1]}" else it[0] }
        v.setTextViewText(R.id.w_dia, dia ?: "")
        val titulo = txt(h, "titulo") ?: ""
        v.setTextViewText(R.id.w_titulo, titulo)
        v.setTextViewTextSize(R.id.w_titulo, TypedValue.COMPLEX_UNIT_SP, if (titulo.length <= 13) 22f else if (titulo.length <= 24) 19f else 16f)
        val detalle = txt(h, "detalle") ?: txt(h, "sub")
        v.setTextViewText(R.id.w_detalle, detalle ?: "")
        v.setViewVisibility(R.id.w_detalle, if (detalle == null) View.GONE else View.VISIBLE)
        v.setViewVisibility(R.id.w_luna, if (estado == "descanso" && alto >= 120) View.VISIBLE else View.GONE)
        // (dos botones y no un color puesto aquí: así, al pasar el móvil a oscuro, los colores cambian solos)
        v.setViewVisibility(R.id.w_boton, if (estado == "entreno") View.VISIBLE else View.GONE)
        v.setViewVisibility(R.id.w_boton_hecha, if (estado == "hecha") View.VISIBLE else View.GONE)
        v.setOnClickPendingIntent(android.R.id.background, abrir(ctx, "sesion"))
        if (doble) {
            val hechas = cosas.count { it.optBoolean("hecho") }
            v.setTextViewText(R.id.w_falta_t, if (hechas == cosas.size) "Todo hecho" else "Te falta")
            v.setTextViewText(R.id.w_cuantas, "$hechas de ${cosas.size}")
            v.setProgressBar(R.id.w_barra, cosas.size, hechas, false)
            casillas(ctx, v, R.id.w_lista, cosas, max(1, (alto - 28 - 32) / 36))
        }
        return v
    }

    private fun loDeHoy(ctx: Context, d: JSONObject?, ancho: Int, alto: Int): RemoteViews {
        if (d == null) return aviso(ctx, R.string.w_lodehoy_nombre, sinDatos(ctx), "hoy")
        val cosas = lista(d)
        if (cosas.isEmpty()) return aviso(ctx, R.string.w_lodehoy_nombre, "Hoy no tienes suplementos ni protocolos.", "hoy")
        val v = RemoteViews(ctx.packageName, R.layout.widget_lodehoy)
        val hechas = cosas.count { it.optBoolean("hecho") }
        // (en el más estrecho, «Todo hecho» no cabe al lado del título)
        v.setTextViewText(R.id.w_cuantas, if (hechas == cosas.size && ancho >= 150) "Todo hecho" else "$hechas de ${cosas.size}")
        v.setOnClickPendingIntent(android.R.id.background, abrir(ctx, "hoy"))
        val filas = max(1, (alto - 28 - 22) / 36)
        val dos = ancho >= 250 && cosas.size > filas
        v.setViewVisibility(R.id.w_lista2, if (dos) View.VISIBLE else View.GONE)
        if (!dos) casillas(ctx, v, R.id.w_lista, cosas, filas)
        else {
            val orden = ordenadas(cosas, filas * 2)
            casillas(ctx, v, R.id.w_lista, orden.take(filas), filas)
            casillas(ctx, v, R.id.w_lista2, orden.drop(filas), filas)
        }
        return v
    }

    private fun semana(ctx: Context, d: JSONObject?, ancho: Int, alto: Int): RemoteViews {
        val s = d?.optJSONObject("semana")
        val dias = s?.optJSONArray("dias")
        if (s == null || dias == null) return aviso(ctx, R.string.w_semana_nombre, if (d == null) sinDatos(ctx) else "Aquí verás tus sesiones de la semana cuando tengas un plan en marcha.", "semana")
        val ancha = ancho >= 220
        val v = RemoteViews(ctx.packageName, if (ancha) R.layout.widget_semana_ancho else R.layout.widget_semana)
        val hechas = s.optInt("hechas")
        val total = s.optInt("total")
        val racha = if (s.isNull("racha")) 0 else s.optInt("racha")
        v.setTextViewText(R.id.w_hechas, "$hechas")
        v.setTextViewText(R.id.w_total, "de $total")
        v.setTextViewText(R.id.w_racha, "$racha")
        v.setViewVisibility(R.id.w_racha_caja, if (racha > 0) View.VISIBLE else View.GONE)
        val rachaTexto = if (racha == 1) "semana seguida" else "semanas seguidas"
        if (ancha) {
            v.setTextViewText(R.id.w_hechas_t, if (hechas == 1) "sesión hecha" else "sesiones hechas")
            v.setTextViewText(R.id.w_racha_t, rachaTexto)
        } else v.setProgressBar(R.id.w_anillo, max(1, total), min(hechas, total), false)
        v.setContentDescription(android.R.id.background, "Tu semana: $hechas de $total sesiones hechas" + (if (racha > 0) ", $racha $rachaTexto" else ""))
        v.removeAllViews(R.id.w_dias)
        for (i in 0 until dias.length()) {
            val x = dias.optJSONObject(i) ?: continue
            v.addView(R.id.w_dias, RemoteViews(ctx.packageName, R.layout.widget_dia).apply {
                setTextViewText(R.id.w_dia_l, txt(x, "l") ?: "")
                // (las letras de los días, si hay alto de sobra)
                setViewVisibility(R.id.w_dia_l, if (ancha || alto >= 180) View.VISIBLE else View.GONE)
                setImageViewResource(R.id.w_dia_i, when (txt(x, "e")) {
                    "hecho" -> R.drawable.w_dia_hecho
                    "hoy" -> R.drawable.w_dia_hoy
                    "prog" -> R.drawable.w_dia_prog
                    else -> R.drawable.w_dia_no
                })
            })
        }
        v.setOnClickPendingIntent(android.R.id.background, abrir(ctx, "semana"))
        return v
    }

    // ---------------------------------------------------------------- las casillas
    private fun lista(d: JSONObject): List<JSONObject> {
        val a = d.optJSONArray("falta") ?: return emptyList()
        return (0 until a.length()).mapNotNull { a.optJSONObject(it) }.filter { txt(it, "id") != null && txt(it, "txt") != null }
    }

    /** Si caben todas, en su orden; si no, primero las que faltan */
    private fun ordenadas(l: List<JSONObject>, caben: Int) = if (l.size <= caben) l else l.sortedBy { it.optBoolean("hecho") }

    private fun casillas(ctx: Context, v: RemoteViews, donde: Int, cosas: List<JSONObject>, caben: Int) {
        v.removeAllViews(donde)
        // (con más de las que caben, la última fila dice cuántas quedan fuera)
        val n = if (cosas.size > caben && caben > 1) caben - 1 else caben
        val orden = ordenadas(cosas, caben)
        for (c in orden.take(n)) {
            val hecho = c.optBoolean("hecho")
            val nombre = txt(c, "txt") ?: ""
            v.addView(donde, RemoteViews(ctx.packageName, if (hecho) R.layout.widget_cosa_si else R.layout.widget_cosa).apply {
                setTextViewText(R.id.w_cosa_t, nombre)
                setContentDescription(R.id.w_cosa, if (hecho) "$nombre, hecho. Toca para desmarcarlo" else "$nombre, sin hacer. Toca para marcarlo")
                setOnClickPendingIntent(R.id.w_cosa, marcar(ctx, txt(c, "id") ?: ""))
            })
        }
        val fuera = orden.size - n
        if (fuera > 0 && caben > 1) v.addView(donde, RemoteViews(ctx.packageName, R.layout.widget_mas).apply { setTextViewText(R.id.w_mas, "y $fuera más") })
        // (el alto que dice el móvil no es exacto: las filas se reparten el que hay de verdad, y las que sobran quedan vacías)
        val puestas = min(orden.size, n) + (if (fuera > 0 && caben > 1) 1 else 0)
        repeat(max(0, caben - puestas)) { v.addView(donde, RemoteViews(ctx.packageName, R.layout.widget_hueco)) }
    }
}

abstract class FbeWidget(private val cual: String) : AppWidgetProvider() {
    override fun onUpdate(ctx: Context, m: AppWidgetManager, ids: IntArray) {
        for (id in ids) FbeWidgets.pintar(ctx, m, id, cual)
        FbeWidgets.avisarDelDia(ctx)
    }
    override fun onAppWidgetOptionsChanged(ctx: Context, m: AppWidgetManager, id: Int, opciones: Bundle) = FbeWidgets.pintar(ctx, m, id, cual, opciones)
}
class WidgetHoy : FbeWidget("hoy")
class WidgetLoDeHoy : FbeWidget("lodehoy")
class WidgetSemana : FbeWidget("semana")

/** Una casilla tocada en un widget, o el cambio de día */
class WidgetsReceptor : BroadcastReceiver() {
    override fun onReceive(ctx: Context, i: Intent) {
        if (i.action == FbeWidgets.MARCAR) i.getStringExtra("id")?.let { WidgetsAlmacen.marcar(ctx, it) }
        FbeWidgets.refrescar(ctx)
    }
}
