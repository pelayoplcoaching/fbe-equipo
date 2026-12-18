package com.fuerzabasadaenevidencia.equipo

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import org.json.JSONArray
import org.json.JSONObject
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * (Tanda del fin de semana, 18/12/2026) La sesión en la pantalla bloqueada de Android, como la tarjeta en vivo del iPhone
 * (nativa/ios/App/FBEWidgets/DescansoVivo.swift): un aviso fijo y silencioso desde la primera serie hasta terminar.
 *   · Entre descansos: el nombre de la sesión, el reloj de la sesión (cuenta hacia arriba), lo que toca («Ahora: Sentadilla ·
 *     Serie 3 de 4: 80 kg × 6»), «12 de 20 series» con su barra y, si la serie se puede marcar desde aquí, «Hecha» o, si pide
 *     RPE, tres botones con el pautado en medio y medio punto arriba y abajo («RPE 7,5 · RPE 8 · RPE 8,5»).
 *   · En el descanso: la cuenta atrás, lo que viene y «+30 s» y «Saltar».
 * Lo que se toca aquí se hace sin abrir la app (SesionReceptor): «Hecha» se apunta en una cola que la web recoge
 * (seriesHechas, como en el iPhone) y empieza el descanso; «+30 s» y «Saltar» cambian la cuenta atrás. Con la app viva,
 * además, se le avisa (evento «descanso» del plugin FbeSesion), y la web pone el aviso al día con la serie siguiente.
 * Nada de salud ni del peso corporal: lo mismo que la píldora de la sesión.
 */
object SesionAviso {
    const val CANAL = "fbe-sesion"
    private const val ID = 4207
    private const val PREFS = "fbe-sesion"
    private const val K_ESTADO = "estado"
    private const val K_HECHAS = "hechas"

    // ---------------------------------------------------------------- el estado (para pintarlo y para el receptor)
    fun leer(ctx: Context): JSONObject? = try {
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(K_ESTADO, null)?.let { JSONObject(it) }
    } catch (_: Throwable) { null }

    private fun guardar(ctx: Context, e: JSONObject?) {
        val p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
        if (e == null) p.remove(K_ESTADO) else p.putString(K_ESTADO, e.toString())
        p.apply()
    }

    /** Entre descansos (modo «serie») */
    fun ponerSesion(ctx: Context, e: JSONObject) {
        e.put("modo", "serie")
        guardar(ctx, e)
        pintar(ctx, e)
    }

    /** El descanso: fin e inicio en milisegundos; lo de la sesión se guarda de lo que había si no llega */
    fun ponerDescanso(ctx: Context, d: JSONObject) {
        val antes = leer(ctx)
        val e = JSONObject()
        for (k in listOf("sesion", "desde", "hechas", "total")) {
            when {
                d.has(k) -> e.put(k, d.get(k))
                antes?.has(k) == true -> e.put(k, antes.get(k))
            }
        }
        for (k in listOf("fin", "inicio", "serie", "ejercicio", "ahora")) if (d.has(k)) e.put(k, d.get(k))
        e.put("modo", "descanso")
        guardar(ctx, e)
        pintar(ctx, e)
    }

    fun quitar(ctx: Context) {
        guardar(ctx, null)
        try { NotificationManagerCompat.from(ctx).cancel(ID) } catch (_: Throwable) { }
    }

    // ---------------------------------------------------------------- los RPE de los botones
    /** El pautado, de medio en medio, si está entre 6 y 10; si no, null (sin botones de RPE: «Hecha») */
    fun centroRpe(objetivo: Double?): Double? {
        if (objetivo == null || objetivo.isNaN() || objetivo < 6 || objetivo > 10) return null
        return (objetivo * 2).roundToInt() / 2.0
    }
    /** Tres: el pautado en medio y medio punto arriba y abajo, sin salir de 6 a 10 (con 8: 7,5 · 8 · 8,5; con 10: 9 · 9,5 · 10) */
    fun opcionesRpe(objetivo: Double): List<Double> {
        val c = centroRpe(objetivo) ?: return emptyList()
        val ini = min(max(c - 0.5, 6.0), 9.0)
        return listOf(ini, ini + 0.5, ini + 1.0)
    }
    fun textoRpe(v: Double): String = if (v == floor(v)) v.toInt().toString() else "${floor(v).toInt()},5"

    // ---------------------------------------------------------------- la cola de las series hechas desde aquí
    /** { marca, t, rpe? }; la misma marca, una vez; como mucho 30 y de las últimas 6 horas */
    fun anadirHecha(ctx: Context, marca: String, rpe: Double?): JSONObject {
        val x = JSONObject().put("marca", marca.take(80)).put("t", System.currentTimeMillis().toDouble())
        if (rpe != null && !rpe.isNaN() && rpe >= 6 && rpe <= 10) x.put("rpe", rpe)
        val corte = System.currentTimeMillis() - 6 * 3600 * 1000.0
        val p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val antes = try { JSONArray(p.getString(K_HECHAS, "[]")) } catch (_: Throwable) { JSONArray() }
        val l = JSONArray()
        for (i in 0 until antes.length()) {
            val y = antes.optJSONObject(i) ?: continue
            if (y.optString("marca") != x.optString("marca") && y.optDouble("t", 0.0) > corte) l.put(y)
        }
        l.put(x)
        val recorte = JSONArray()
        for (i in max(0, l.length() - 30) until l.length()) recorte.put(l.get(i))
        p.edit().putString(K_HECHAS, recorte.toString()).apply()
        return x
    }
    /** Lo que hay en la cola, y la deja vacía */
    fun tomarHechas(ctx: Context): JSONArray {
        val p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val l = try { JSONArray(p.getString(K_HECHAS, "[]")) } catch (_: Throwable) { JSONArray() }
        p.edit().remove(K_HECHAS).apply()
        return l
    }

    /** Tras «Hecha»: una serie más y, si la serie traía descanso, empieza; devuelve su fin (ms) o null */
    fun trasHecha(ctx: Context, e: JSONObject): Double? {
        val ahora = System.currentTimeMillis()
        e.remove("marca"); e.remove("reps"); e.remove("rpe")
        e.put("hechas", e.optInt("hechas", 0) + 1)
        val d = e.optInt("descanso", 0)
        e.remove("descanso")
        if (d <= 0) { e.remove("siguiente"); ponerSesion(ctx, e); return null }
        val fin = ahora + d * 1000.0
        val r = JSONObject()
        for (k in listOf("sesion", "desde", "hechas", "total")) if (e.has(k)) r.put(k, e.get(k))
        r.put("fin", fin).put("inicio", ahora.toDouble())
        ponerDescanso(ctx, r)
        return fin
    }

    // ---------------------------------------------------------------- el aviso
    private fun canal(ctx: Context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val nm = ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        if (nm.getNotificationChannel(CANAL) != null) return
        val c = NotificationChannel(CANAL, "Sesión en curso", NotificationManager.IMPORTANCE_LOW)
        c.description = "La sesión y el descanso en la pantalla bloqueada"
        c.setShowBadge(false)
        c.lockscreenVisibility = android.app.Notification.VISIBILITY_PUBLIC
        nm.createNotificationChannel(c)
    }

    private fun texto(e: JSONObject, k: String): String? = e.optString(k, "").trim().takeIf { it.isNotEmpty() && e.has(k) && !e.isNull(k) }

    private fun boton(ctx: Context, que: String, codigo: Int, rpe: Double? = null): PendingIntent {
        val i = Intent(ctx, SesionReceptor::class.java)
        i.action = "fbe.sesion.$que"
        i.putExtra("que", que)
        if (rpe != null) i.putExtra("rpe", rpe)
        return PendingIntent.getBroadcast(ctx, codigo, i, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    }

    fun pintar(ctx: Context, e: JSONObject) {
        if (!NotificationManagerCompat.from(ctx).areNotificationsEnabled()) return
        canal(ctx)
        val descanso = e.optString("modo") == "descanso"
        val hechas = e.optInt("hechas", -1)
        val total = e.optInt("total", 0)
        val series = if (total > 0 && hechas >= 0) "$hechas de $total series" else null
        // (al tocarlo, la sesión: fbeequipo://sesion, como el widget del iPhone)
        val abrir = Intent(ctx, MainActivity::class.java)
        abrir.action = Intent.ACTION_VIEW
        abrir.data = Uri.parse("fbeequipo://sesion")
        abrir.flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP
        val b = NotificationCompat.Builder(ctx, CANAL)
            .setSmallIcon(R.drawable.ic_stat_fbe)
            .setColor(ContextCompat.getColor(ctx, R.color.colorAccent))
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setSilent(true)
            .setShowWhen(true)
            .setUsesChronometer(true)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setCategory(NotificationCompat.CATEGORY_PROGRESS)
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .setContentIntent(PendingIntent.getActivity(ctx, ID, abrir, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
        if (descanso) {
            val fin = e.optDouble("fin", 0.0).toLong()
            val viene = listOfNotNull(texto(e, "serie"), listOfNotNull(texto(e, "ejercicio"), texto(e, "ahora")).joinToString(": ").takeIf { it.isNotEmpty() })
            b.setContentTitle("Descanso")
                .setContentText(viene.joinToString(" · ").ifEmpty { texto(e, "sesion") ?: "" })
                .setWhen(fin)
                .setChronometerCountDown(true)
            if (series != null) b.setSubText(series)
            b.addAction(0, "+30 s", boton(ctx, "mas30", 20))
            b.addAction(0, "Saltar", boton(ctx, "saltar", 21))
        } else {
            val desde = e.optDouble("desde", 0.0).toLong().takeIf { it > 0 } ?: System.currentTimeMillis()
            val linea = listOfNotNull(texto(e, "ejercicio")?.let { "Ahora: $it" }, texto(e, "siguiente")).joinToString(" · ")
            b.setContentTitle(texto(e, "sesion") ?: "Sesión")
                .setContentText(linea)
                .setStyle(NotificationCompat.BigTextStyle().bigText(linea))
                .setWhen(desde)
                .setChronometerCountDown(false)
            if (series != null) b.setSubText(series)
            if (total > 0 && hechas >= 0) b.setProgress(total, min(hechas, total), false)
            // «Hecha» (o el RPE) solo con la serie y sus repeticiones sabidas, como en el iPhone
            if (texto(e, "marca") != null && e.has("reps")) {
                val ops = if (e.has("rpe")) opcionesRpe(e.optDouble("rpe", Double.NaN)) else emptyList()
                if (ops.isEmpty()) b.addAction(0, "Hecha", boton(ctx, "hecha", 1))
                else ops.forEachIndexed { i, v -> b.addAction(0, "RPE ${textoRpe(v)}", boton(ctx, "hecha", 10 + i, v)) }
            }
        }
        try { NotificationManagerCompat.from(ctx).notify(ID, b.build()) } catch (_: SecurityException) { }
    }
}

/** Lo que se toca en el aviso de la sesión, sin abrir la app */
class SesionReceptor : BroadcastReceiver() {
    override fun onReceive(ctx: Context, intent: Intent) {
        val e = SesionAviso.leer(ctx) ?: return
        when (intent.getStringExtra("que")) {
            "hecha" -> {
                val marca = e.optString("marca", "")
                if (marca.isEmpty() || e.optString("modo") == "descanso") return
                val rpe = if (intent.hasExtra("rpe")) intent.getDoubleExtra("rpe", Double.NaN) else null
                val x = SesionAviso.anadirHecha(ctx, marca, rpe)
                val fin = SesionAviso.trasHecha(ctx, e)
                x.put("accion", "hecha")
                if (fin != null) x.put("fin", fin)
                FbeSesionPlugin.avisar(x)
            }
            "mas30" -> {
                if (e.optString("modo") != "descanso") return
                val fin = e.optDouble("fin", 0.0)
                val nuevo = max(fin, System.currentTimeMillis().toDouble()) + 30000.0
                e.put("fin", nuevo)
                SesionAviso.ponerDescanso(ctx, e)
                FbeSesionPlugin.avisar(JSONObject().put("accion", "mas30").put("fin", nuevo))
            }
            "saltar" -> {
                if (e.optString("modo") != "descanso") return
                val s = JSONObject()
                for (k in listOf("sesion", "desde", "hechas", "total")) if (e.has(k)) s.put(k, e.get(k))
                SesionAviso.ponerSesion(ctx, s)
                FbeSesionPlugin.avisar(JSONObject().put("accion", "saltar"))
            }
        }
    }
}
