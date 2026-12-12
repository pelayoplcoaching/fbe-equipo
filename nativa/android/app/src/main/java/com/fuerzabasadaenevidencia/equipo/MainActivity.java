package com.fuerzabasadaenevidencia.equipo;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // (Android, rama app-android) El plugin propio de Health Connect: apuntar entrenos y atención plena (FbeSaludPlugin.kt)
        registerPlugin(FbeSaludPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
