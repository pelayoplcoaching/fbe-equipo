package com.fuerzabasadaenevidencia.equipo

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.app.RemoteInput
import androidx.core.content.ContextCompat
import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage

/**
 * (Android, 17/12/2026) Los avisos del servidor con botones, como en el iPhone (nativa/ios/App/App/AvisosRouter.swift):
 *   · «Responder» en los mensajes del chat, escribiendo en el propio aviso;
 *   · «Hecho» en los suplementos y los protocolos de su hora;
 *   · «Me lo he comido» en la comida de su hora;
 *   · «Empezar» en la sesión de hoy.
 * Esos avisos llegan solo con «data» (supabase/functions/enviar-notificaciones/fcm.js, «cat»): Android no les pone botones
 * a los que pinta él, así que los pinta la app. Cada botón abre la app con lo que trae el aviso y el botón tocado
 * («fbe_accion», y lo escrito en «fbe_texto»); el plugin de avisos de Capacitor lo pasa a la web como un toque
 * (pushNotificationActionPerformed) y la web hace lo demás (web/src/datos/avisos-app.js). En el iPhone «Hecho» se apunta
 * sin abrir la app; aquí se abre y lo apunta ella.
 *
 * Sustituye al servicio de avisos del plugin (el manifiesto quita el suyo): lo que no lleva botones, y el token, se le
 * pasan tal cual. Se le llama por su nombre (reflexión) para compilar también sin Firebase, cuando el plugin no entra
 * (.github/workflows/android.yml).
 */
class FbeAvisosService : FirebaseMessagingService() {
    override fun onMessageReceived(message: RemoteMessage) {
        super.onMessageReceived(message)
        if (message.notification == null && !message.data["cat"].isNullOrEmpty()) {
            try {
                AvisosConBotones.mostrar(this, message.messageId ?: System.currentTimeMillis().toString(), message.data)
            } catch (_: Throwable) {
            }
        }
        alPlugin("sendRemoteMessage", RemoteMessage::class.java, message)
    }

    override fun onNewToken(token: String) {
        super.onNewToken(token)
        alPlugin("onNewToken", String::class.java, token)
    }

    private fun alPlugin(metodo: String, tipo: Class<*>, valor: Any) {
        try {
            Class.forName("com.capacitorjs.plugins.pushnotifications.PushNotificationsPlugin").getMethod(metodo, tipo).invoke(null, valor)
        } catch (_: Throwable) {
        }
    }
}

object AvisosConBotones {
    const val ACCION = "fbe_accion"
    const val TEXTO = "fbe_texto"
    private const val ETIQUETA = "fbe_etiqueta"
    private const val NUMERO = "fbe_numero"

    // Los botones de cada «cat» (los mismos nombres que en el iPhone): [botón, texto, con una caja para escribir]
    fun botones(cat: String?): List<Triple<String, String, Boolean>> = when (cat) {
        "fbe-mensaje" -> listOf(Triple("fbe-responder", "Responder", true))
        "fbe-hecho" -> listOf(Triple("fbe-hecho", "Hecho", false))
        "fbe-comida" -> listOf(Triple("fbe-comido", "Me lo he comido", false))
        "fbe-sesion" -> listOf(Triple("fbe-empezar", "Empezar", false))
        else -> emptyList()
    }

    fun mostrar(ctx: Context, idMensaje: String, d: Map<String, String>) {
        val nm = ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        // El canal de su grupo (los crea la web al activar los avisos); si aún no está, el de «Otros»
        var canal = d["canal"]?.takeIf { it.isNotBlank() } ?: "fbe"
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && nm.getNotificationChannel(canal) == null) {
            if (nm.getNotificationChannel("fbe") == null) nm.createNotificationChannel(NotificationChannel("fbe", "Otros", NotificationManager.IMPORTANCE_DEFAULT))
            canal = "fbe"
        }
        val etiqueta = d["etiqueta"]?.takeIf { it.isNotBlank() }
        val numero = (etiqueta ?: idMensaje).hashCode()
        val titulo = d["titulo"] ?: "FBE Equipo"
        val cuerpo = d["cuerpo"] ?: ""
        val b = NotificationCompat.Builder(ctx, canal)
            .setSmallIcon(R.drawable.ic_stat_fbe)
            .setColor(ContextCompat.getColor(ctx, R.color.colorAccent))
            .setContentTitle(titulo)
            .setContentText(cuerpo)
            .setStyle(NotificationCompat.BigTextStyle().bigText(cuerpo))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .setContentIntent(PendingIntent.getActivity(ctx, numero, intento(ctx, idMensaje, d, null, etiqueta, numero),
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
        for ((i, x) in botones(d["cat"]).withIndex()) {
            val (accion, texto, conCaja) = x
            // (la caja para escribir necesita un PendingIntent que Android pueda rellenar: mutable desde Android 12)
            val modo = if (conCaja) (if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) PendingIntent.FLAG_MUTABLE else 0) else PendingIntent.FLAG_IMMUTABLE
            val pi = PendingIntent.getActivity(ctx, numero * 31 + i + 1, intento(ctx, idMensaje, d, accion, etiqueta, numero), PendingIntent.FLAG_UPDATE_CURRENT or modo)
            val a = NotificationCompat.Action.Builder(0, texto, pi)
            if (conCaja) a.addRemoteInput(RemoteInput.Builder(TEXTO).setLabel("Escribe tu respuesta").build()).setAllowGeneratedReplies(false)
            b.addAction(a.build())
        }
        if (NotificationManagerCompat.from(ctx).areNotificationsEnabled()) nm.notify(etiqueta, numero, b.build())
    }

    // Lo que abre la app: lo que trae el aviso (sin lo que solo sirve para pintarlo) y, si es un botón, cuál. Con
    // «google.message_id», el plugin de avisos lo pasa a la web como un toque en el aviso.
    private fun intento(ctx: Context, idMensaje: String, d: Map<String, String>, accion: String?, etiqueta: String?, numero: Int): Intent {
        val i = Intent(ctx, MainActivity::class.java)
        i.action = "fbe.aviso." + (accion ?: "abrir")
        i.flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP
        i.putExtra("google.message_id", idMensaje)
        for ((k, v) in d) if (k !in setOf("cat", "canal", "etiqueta", "cuerpo")) i.putExtra(k, v)
        if (accion != null) i.putExtra(ACCION, accion)
        if (etiqueta != null) i.putExtra(ETIQUETA, etiqueta)
        i.putExtra(NUMERO, numero)
        return i
    }

    // (MainActivity, antes de pasar el intento a Capacitor) lo escrito en «Responder», a «fbe_texto»; y el aviso se quita
    @JvmStatic
    fun prepararIntento(ctx: Context, intent: Intent?) {
        if (intent == null || !intent.hasExtra(NUMERO)) return
        RemoteInput.getResultsFromIntent(intent)?.getCharSequence(TEXTO)?.toString()?.let { intent.putExtra(TEXTO, it) }
        try {
            NotificationManagerCompat.from(ctx).cancel(intent.getStringExtra(ETIQUETA), intent.getIntExtra(NUMERO, 0))
        } catch (_: Throwable) {
        }
    }
}
