package com.fuerzabasadaenevidencia.equipo;

import android.content.Intent;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // (Android, rama app-android) El plugin propio de Health Connect: apuntar entrenos y atención plena (FbeSaludPlugin.kt)
        registerPlugin(FbeSaludPlugin.class);
        // (18/12/2026) La sesión en la pantalla bloqueada (FbeSesionPlugin.kt y SesionAviso.kt)
        registerPlugin(FbeSesionPlugin.class);
        // (28/12/2026) Los widgets de la pantalla de inicio (FbeWidgets.kt y FbeWidgetsPlugin.kt)
        registerPlugin(FbeWidgetsPlugin.class);
        super.onCreate(savedInstanceState);
    }

    // (Android, 17/12/2026) Un botón de un aviso (FbeAvisosService.kt): lo escrito en «Responder», a «fbe_texto», y el aviso
    // fuera, antes de que Capacitor lo pase a la web. (Capacitor llama aquí también con el intento que abre la app.)
    @Override
    protected void onNewIntent(Intent intent) {
        AvisosConBotones.prepararIntento(this, intent);
        super.onNewIntent(intent);
    }
}
