package com.fuerzabasadaenevidencia.equipo

import android.app.Activity
import android.graphics.Color
import android.os.Bundle
import android.view.ViewGroup
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView

/**
 * Los tres widgets, en sus tamaños de verdad, pintados como los pinta la pantalla de inicio (el mismo RemoteViews), para verlos
 * en las capturas de GitHub (scripts/android-probar.mjs). Solo va en la compilación de prueba. Enseña lo que haya guardado la
 * app; con «ejemplo» en el intento, lo guarda antes (y no toca nada si no viene).
 */
class PruebaWidgetsActivity : Activity() {
    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        intent.getStringExtra("ejemplo")?.let { WidgetsAlmacen.guardar(this, String(android.util.Base64.decode(it, android.util.Base64.DEFAULT))) }
        val dp = resources.displayMetrics.density
        val pila = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding((12 * dp).toInt(), (44 * dp).toInt(), (12 * dp).toInt(), (24 * dp).toInt()) }
        fun fila(vararg que: Triple<String, Int, Int>) {
            val f = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
            for ((cual, ancho, alto) in que) {
                val caja = FrameLayout(this)
                caja.addView(FbeWidgets.vista(this, cual, ancho, alto).apply(this, caja))
                f.addView(caja, LinearLayout.LayoutParams((ancho * dp).toInt(), (alto * dp).toInt()).apply { marginEnd = (12 * dp).toInt() })
            }
            pila.addView(f, LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { bottomMargin = (12 * dp).toInt() })
        }
        fila(Triple("hoy", 170, 170), Triple("lodehoy", 170, 170))
        fila(Triple("semana", 170, 200), Triple("lodehoy", 130, 120))
        fila(Triple("hoy", 352, 170))
        fila(Triple("lodehoy", 352, 130))
        fila(Triple("semana", 352, 150))
        val s = ScrollView(this).apply { setBackgroundColor(Color.parseColor("#8C93A8")); addView(pila) }
        setContentView(s)
        // (una marca de que ya está pintado, para el recorrido)
        pila.addView(TextView(this).apply { text = "widgets-pintados"; textSize = 8f })
    }
}
