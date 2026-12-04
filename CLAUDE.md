# MediTrack-Mobile

App móvil (Expo + React Native, JavaScript, expo-router) de MediTrack, **solo para el rol Paciente**.
Proyectos hermanos en `../`: `Proyecto-Pediatria-ver1` (web React) y `MediTrackAPI` (back .NET).
**No modificar la web ni el back**; la web se usa solo como referencia.

Ver también `AGENTS.md` (reglas de Expo: SDK 58, usar `npx expo install`, docs versionadas).

## Estado actual: Etapa 2 (login, registro, sesión y back real)

- Login, registro (solo pacientes) y cerrar sesión. Token JWT en `expo-secure-store`.
- Todas las pantallas leen y escriben contra el back .NET (`/api/auth/*` y `/api/me/*`) a través de `src/services/`.
- Los mocks se eliminaron (`src/mocks/` y `daysFromToday`): todo viene del back real.
- Fuera de alcance: percentiles y "¿Has olvidado la clave?" (no existe en el back; el link está deshabilitado).

## Config

- `.env` (no se versiona; ver `.env.example`): `EXPO_PUBLIC_API_URL=http://<IP de la PC>:5072`. Sin la variable, todo pedido falla con "No se pudo conectar con el servidor".
- El back escucha solo en `localhost` por `launchSettings.json`. Para que llegue el celular, sin tocar el back: `dotnet run --urls http://0.0.0.0:5072` (desde `MediTrackAPI/WebApi`) y permitir el puerto 5072 en el firewall de Windows.
- Después de cambiar `.env` hay que reiniciar `npx expo start` (las `EXPO_PUBLIC_*` se inyectan al compilar).

## Estructura

```
src/app/                      rutas (expo-router)
  _layout.js                  SafeAreaProvider + ToastProvider + AuthProvider; LoadingScreen mientras cargan
                              fuentes o sesión; Stack con Stack.Protected: (auth) sin sesión, (tabs) con sesión
  index.js                    "/": Redirect a /turnos o /login según la sesión
  (auth)/_layout.js           Stack de Login y Registro (inicial: login)
  (auth)/login.js             Ingresar
  (auth)/register.js          Registrarse
  (tabs)/_layout.js           Tabs (expo-router/js-tabs): historial, turnos, perfil; inicial: turnos
  (tabs)/historial/index.js   lista de consultas
  (tabs)/historial/[id].js    ConsultaDetalle (solo lectura; busca en getMyConsultations)
  (tabs)/turnos/index.js      lista de turnos + "Reservar Turno"
  (tabs)/turnos/detalle.js    TurnoDetalle, parámetro modo = "crear" | "ver" (+ id)
  (tabs)/perfil.js            datos personales + "Cerrar sesión"
src/components/<Nombre>/<Nombre>.js   un componente por carpeta, sin fetch
src/context/AuthContext.js    status ('loading' | 'authenticated' | 'unauthenticated'), user, signIn, signOut
src/services/                 apiClient, authService, patientPortalService, tokenStorage (SecureStore + exp del JWT)
src/hooks/                    useApiData (carga/errores/reload), useRefreshOnFocus, useListEntrance, useModalTransition
src/utils/                    dates, measurement, appointments, validation
src/theme/                    colors, fonts
assets/spinner/spinner.json   Spinner Lottie (aro rojo, 320x320)
```

El alias `@/` apunta a `src/` (`jsconfig.json`).

## Sesión y services

- `apiClient.apiFetch(path, { method, body, auth })`: base `EXPO_PUBLIC_API_URL`, `Authorization: Bearer <token>` (token en memoria con `setAuthToken`). Errores como `{ status, message }` (usa el `message` del back). Error de red: status 0, "No se pudo conectar con el servidor".
- Un 401 en una ruta autenticada llama al handler que registra el AuthContext (`setUnauthorizedHandler`) y cierra la sesión.
- Al abrir la app: se lee token + user de SecureStore; sin token, vencido (`exp` del JWT, decodificado a mano) o sin rol → se borra y va al Login. Si es válido, se hace `setAuthToken` **antes** de pasar a 'authenticated'.
- Se guarda también el `user` (`{ email, fullName, roles }`) porque en el JWT los roles van bajo el claim largo de .NET.
- Solo entra quien tenga el rol `"Patient"` en `roles`; si no: "Esta app es solo para pacientes".
- Login: `POST /api/auth/login` (la web usa otra ruta; vale la del back). 401 → "Correo o clave incorrectos".
- Registro: `POST /api/auth/patient/register`; devuelve lo mismo que el login y queda logueado. 409 → `message` del back.
- Después de ingresar o registrarse se cae en Turnos (`redirectTo` de `Stack.Protected`); al cerrar sesión, en el Login.

## Carga de datos

- `useApiData(fetcher, deps)`: `initialLoading` (Spinner a pantalla completa solo la primera vez), `error` (ErrorState con "Reintentar"), `reload()` (refresco silencioso, conserva los datos si falla), `retry()`.
- Las pestañas quedan montadas: `useRefreshOnFocus(reload)` refresca al volver a la pantalla, **después** de la transición de pestaña (`TAB_SLIDE.duration` + margen + `requestIdleCallback`), así no traba el deslizamiento.
- `useListEntrance(ready)`: la entrada escalonada espera a que haya datos.
- Reservar: 409 → toast de error "Ese horario ya no está disponible" y se recargan los horarios. Horarios: de mañana a +30 días (máx. 31 del back).
- El back no tiene GET por id para el paciente: los detalles buscan en la lista.
- Toast con variante de error: `showToast(texto, { type: 'error' })`.

## Navegación

- Historial y Turnos son Stacks dentro de las pestañas: el menú inferior sigue visible en los detalles, con la pestaña de origen marcada.
- `popToTopOnBlur: true` en Historial y Turnos: al volver a la pestaña se ve la lista.
- Perfil vuelve a Turnos con `router.navigate('/turnos')` para que quede marcada esa pestaña.
- Volver desde un detalle: `router.back()`, con fallback a `router.replace(...)` si no hay historial.

## Decisiones tomadas (no cambiar sin consultar)

- **Mediciones**: los mismos nombres que la web (`HistoryList` + `utils/measurement.js`):
  `weight` → Peso (kg), `height` → **Talla** (cm; el back la guarda en **metros**), `size` → **P. cefálico** (cm), `imc` → IMC (2 decimales).
  Un 0 o null significa que no se midió y se muestra "—". Si no hay ninguna medición, se oculta el bloque.
- **Estados de turno**: el enum del back es `Disponible | Reservado | Cancelado`. "Confirmado" no existe.
  Solo de UI: `Finalizado` (reservado con horario pasado) y `Por confirmar` (modo crear).
- **Orden de turnos**: primero los próximos (no cancelados, futuros; el más cercano primero) y después los pasados o cancelados (el más reciente primero).
- **Perfil**: nombre, apellido, fecha de nacimiento (dd/mm/aaaa, con máscara), teléfono, obra social y número de afiliado son editables. **DNI y correo son de solo lectura** porque el back no los edita (`UpdateMyProfileDto`).
  Guardar se deshabilita sin cambios o con datos inválidos. Al final, "Cerrar sesión" (relleno rojo, ícono blanco) con confirmación.
- **Doctor**: el back no manda especialidad; el Dropdown muestra solo el nombre.
- **Dropdown** = versión móvil de `DoctorSelect` de la web: placeholder sin selección, caja estática con ≤1 opción (`staticIfSingle`) y la opción elegida resaltada.
  Fecha se habilita al elegir doctor y Hora al elegir fecha; cambiar el doctor resetea fecha y hora.
- **Toast** global (`ToastProvider` en la raíz), para que siga visible al cambiar de pestaña.
- Fechas parseadas en hora **local**, nunca con `toISOString()` (en Argentina corre el día).

## Estilo

- Paleta de la web en `src/theme/colors.js`: fondo `#FBF7F2`, texto `#2B2320`, secundario `#5C544C`, bordes `#EFE7DC`, acento `#C0392B`, cabecera `#F5DFDA`.
- Menú inferior propio (`components/TabBar`): la pestaña activa es una píldora roja (acento `#C0392B`) con ícono y etiqueta en blanco, que se desliza entre pestañas; las inactivas van en gris (`#8A8078`). Sin ripple: al tocar solo hay una escala leve (`PressableScale`).
- Pantallas de acceso (Carga, Login, Registro): sin `AppHeader` (`<Screen header={false}>`), con `components/Logo` ("MediTrack" en Fraunces, acento) arriba y sin tarjetas; en Registro los grupos llevan solo un subtítulo chico.
- Fraunces para los títulos e Inter para el resto. Se importa cada peso por separado (`@expo-google-fonts/inter/400Regular`) para no inflar el bundle.
- Sin librerías de UI ni de íconos: los íconos son SVG propios (`react-native-svg`).
- Botones: `primary` (relleno acento), `secondary` (borde neutro), `destructive` (borde y texto acento). Prop opcional `icon` (`color => elemento`).
- Spinner Lottie (`components/Spinner`, `size` default 96) en todas las cargas y envíos; mientras se envía, campos y botones bloqueados.

## Convenciones

- Componentes chicos, props hacia abajo y callbacks hacia arriba. Ningún componente hace fetch.
- Textos de UI en español rioplatense.
- **Commits sin líneas de atribución a Claude.**
- Antes de aplicar cambios grandes, mostrar el plan.
- Dependencias con `npx expo install <paquete> -- --force` (nunca `--legacy-peer-deps`).
- No tocar la lógica de transiciones de pestañas (TabBar, TabScene, `(tabs)/_layout.js`).

## Pendiente

- "¿Has olvidado la clave?" (falta en el back) y logo real (hoy texto "MediTrack").
- Percentiles.

## Verificación

- Back: `dotnet run --urls http://0.0.0.0:5072`. App: `.env` con la IP de la PC, `npx expo start` y abrir en Expo Go (SDK 58).
- Sin dispositivo: `npx expo export --platform android` (compila el bundle) y `npx expo-doctor`.
