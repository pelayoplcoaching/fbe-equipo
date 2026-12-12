package com.fuerzabasadaenevidencia.equipo

import android.util.Log
import androidx.activity.result.ActivityResult
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.HealthConnectFeatures
import androidx.health.connect.client.PermissionController
import androidx.health.connect.client.feature.ExperimentalMindfulnessSessionApi
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.ExerciseSessionRecord
import androidx.health.connect.client.records.HeartRateVariabilityRmssdRecord
import androidx.health.connect.client.records.MindfulnessSessionRecord
import androidx.health.connect.client.records.RestingHeartRateRecord
import androidx.health.connect.client.records.SleepSessionRecord
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.records.metadata.Metadata
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin
import java.time.Instant
import java.time.ZoneId
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch

/**
 * (Android, rama app-android) FBE Equipo y Health Connect: lo que no hace el plugin de Salud que usa la app
 * (@capgo/capacitor-health, que lee los datos). Lo mismo que FbeSaludPlugin.swift en el iPhone, con los mismos nombres:
 *   · pedirPermisos({ leer, entrenos }): una sola pantalla de permisos para leer pasos, sueño, pulso en reposo y
 *     variabilidad (y lo de antes de 30 días, si el móvil lo admite) y, con «entrenos», apuntar entrenos.
 *   · estadoEntrenos: "si" o "sin-pedir" (Health Connect no distingue «denegado» de «sin pedir»).
 *   · guardarEntreno({ nombre, tipo, inicio, fin }): la sesión como entreno al terminarla.
 *   · guardarAtencionPlena({ minutos, fin }): los protocolos de respiración y meditación como atención plena (si el móvil
 *     lo admite).
 * La primera vez que hace falta un permiso, se abre la pantalla de Health Connect y después se apunta.
 * Desde la web: Capacitor.Plugins.FbeSalud (ui/salud-nativa.js, ui/app-extra.js). Se registra en MainActivity.java.
 */
@CapacitorPlugin(name = "FbeSalud")
class FbeSaludPlugin : Plugin() {
    private val ambito = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
    private val contrato = PermissionController.createRequestPermissionResultContract()
    private var pendiente: (suspend (Set<String>) -> Unit)? = null

    private val sinPermiso = "Sin permiso para apuntar en Health Connect: dalo en Health Connect → Permisos de las apps → FBE Equipo"
    private val escribirEntrenos = HealthPermission.getWritePermission(ExerciseSessionRecord::class)
    @OptIn(ExperimentalMindfulnessSessionApi::class)
    private val escribirAtencion = HealthPermission.getWritePermission(MindfulnessSessionRecord::class)

    // Los nombres que usa la web (los mismos que @capgo/capacitor-health)
    private fun lectura(nombre: String): String? = when (nombre) {
        "steps" -> HealthPermission.getReadPermission(StepsRecord::class)
        "sleep" -> HealthPermission.getReadPermission(SleepSessionRecord::class)
        "restingHeartRate" -> HealthPermission.getReadPermission(RestingHeartRateRecord::class)
        "heartRateVariability" -> HealthPermission.getReadPermission(HeartRateVariabilityRmssdRecord::class)
        else -> null
    }

    // Los tipos de logica/integraciones.js (tipoSalud)
    private fun tipoEntreno(tipo: String): Int = when (tipo) {
        "flexibilidad" -> ExerciseSessionRecord.EXERCISE_TYPE_STRETCHING
        "carrera" -> ExerciseSessionRecord.EXERCISE_TYPE_RUNNING
        "bici" -> ExerciseSessionRecord.EXERCISE_TYPE_BIKING
        "remo" -> ExerciseSessionRecord.EXERCISE_TYPE_ROWING
        "eliptica" -> ExerciseSessionRecord.EXERCISE_TYPE_ELLIPTICAL
        "caminar" -> ExerciseSessionRecord.EXERCISE_TYPE_WALKING
        // (natación sin saber si es en piscina o en el mar, y el cardio variado: como «otro entreno»)
        "natacion", "cardio" -> ExerciseSessionRecord.EXERCISE_TYPE_OTHER_WORKOUT
        else -> ExerciseSessionRecord.EXERCISE_TYPE_STRENGTH_TRAINING
    }

    private fun cliente(call: PluginCall, silencioso: Boolean = false): HealthConnectClient? {
        if (HealthConnectClient.getSdkStatus(context) != HealthConnectClient.SDK_AVAILABLE) {
            if (silencioso) call.resolve(JSObject().put("ok", false)) else call.reject("Health Connect no está en este móvil: instálala desde Google Play y vuelve")
            return null
        }
        return HealthConnectClient.getOrCreate(context)
    }

    private fun lanzar(call: PluginCall, bloque: suspend () -> Unit) {
        ambito.launch {
            try { bloque() } catch (e: Exception) {
                Log.e("FbeSalud", "Health Connect", e)
                call.reject(e.message ?: "No se ha podido usar Health Connect")
            }
        }
    }

    // Pide los permisos que falten (si faltan) y sigue con «despues» con los que haya al volver
    private suspend fun conPermisos(call: PluginCall, cliente: HealthConnectClient, permisos: Set<String>, despues: suspend (Set<String>) -> Unit) {
        val dados = cliente.permissionController.getGrantedPermissions()
        if (dados.containsAll(permisos)) { despues(dados); return }
        pendiente = despues
        startActivityForResult(call, contrato.createIntent(context, permisos), "alVolverDePermisos")
    }

    @ActivityCallback
    private fun alVolverDePermisos(call: PluginCall?, resultado: ActivityResult) {
        if (call == null) return
        val seguir = pendiente ?: return
        pendiente = null
        val c = cliente(call) ?: return
        lanzar(call) { seguir(c.permissionController.getGrantedPermissions()) }
    }

    @PluginMethod
    fun pedirPermisos(call: PluginCall) {
        val c = cliente(call) ?: return
        val leer = (call.getArray("leer")?.toList<String>() ?: emptyList()).mapNotNull { lectura(it) }.toMutableSet()
        lanzar(call) {
            if (c.features.getFeatureStatus(HealthConnectFeatures.FEATURE_READ_HEALTH_DATA_HISTORY) == HealthConnectFeatures.FEATURE_STATUS_AVAILABLE) {
                leer.add(HealthPermission.PERMISSION_READ_HEALTH_DATA_HISTORY)
            }
            if (call.getBoolean("entrenos", false) == true) leer.add(escribirEntrenos)
            conPermisos(call, c, leer) { dados -> call.resolve(JSObject().put("ok", dados.isNotEmpty())) }
        }
    }

    @PluginMethod
    fun estadoEntrenos(call: PluginCall) {
        if (HealthConnectClient.getSdkStatus(context) != HealthConnectClient.SDK_AVAILABLE) { call.resolve(JSObject().put("estado", "no")); return }
        val c = HealthConnectClient.getOrCreate(context)
        lanzar(call) {
            val si = c.permissionController.getGrantedPermissions().contains(escribirEntrenos)
            call.resolve(JSObject().put("estado", if (si) "si" else "sin-pedir"))
        }
    }

    private fun instante(texto: String?): Instant? = try { texto?.let { Instant.parse(it) } } catch (e: Exception) { null }

    @PluginMethod
    fun guardarEntreno(call: PluginCall) {
        val c = cliente(call) ?: return
        val inicio = instante(call.getString("inicio"))
        val fin = instante(call.getString("fin"))
        if (inicio == null || fin == null || !fin.isAfter(inicio)) { call.reject("Faltan el inicio y el final del entreno"); return }
        val tipo = tipoEntreno(call.getString("tipo") ?: "fuerza")
        val nombre = (call.getString("nombre") ?: "").take(80)
        val zona = ZoneId.systemDefault().rules
        lanzar(call) {
            conPermisos(call, c, setOf(escribirEntrenos)) { dados ->
                if (!dados.contains(escribirEntrenos)) { call.reject(sinPermiso); return@conPermisos }
                c.insertRecords(listOf(ExerciseSessionRecord(
                    startTime = inicio, startZoneOffset = zona.getOffset(inicio),
                    endTime = fin, endZoneOffset = zona.getOffset(fin),
                    exerciseType = tipo, title = nombre.ifBlank { null },
                    metadata = Metadata.manualEntry(),
                )))
                call.resolve(JSObject().put("ok", true))
            }
        }
    }

    @OptIn(ExperimentalMindfulnessSessionApi::class)
    @PluginMethod
    fun guardarAtencionPlena(call: PluginCall) {
        val c = cliente(call, silencioso = true) ?: return
        val minutos = (call.getDouble("minutos") ?: 0.0).coerceIn(1.0, 120.0)
        val fin = call.getDouble("fin")?.let { Instant.ofEpochMilli(it.toLong()) } ?: Instant.now()
        val inicio = fin.minusSeconds((minutos * 60).toLong())
        val zona = ZoneId.systemDefault().rules
        lanzar(call) {
            if (c.features.getFeatureStatus(HealthConnectFeatures.FEATURE_MINDFULNESS_SESSION) != HealthConnectFeatures.FEATURE_STATUS_AVAILABLE) {
                call.resolve(JSObject().put("ok", false)); return@lanzar
            }
            conPermisos(call, c, setOf(escribirAtencion)) { dados ->
                if (!dados.contains(escribirAtencion)) { call.resolve(JSObject().put("ok", false)); return@conPermisos }
                c.insertRecords(listOf(MindfulnessSessionRecord(
                    startTime = inicio, startZoneOffset = zona.getOffset(inicio),
                    endTime = fin, endZoneOffset = zona.getOffset(fin),
                    metadata = Metadata.manualEntry(),
                    mindfulnessSessionType = MindfulnessSessionRecord.MINDFULNESS_SESSION_TYPE_MEDITATION,
                )))
                call.resolve(JSObject().put("ok", true))
            }
        }
    }
}
