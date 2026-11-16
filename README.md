<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/brand/useteam-pocket-color-oscuro-sin-fondo.svg">
  <img alt="useTeam Pocket" src="assets/brand/useteam-pocket-color-claro-sin-fondo.svg" width="360">
</picture>

### Tu asistente de notas de voz con IA

Graba tus reuniones, llamadas o ideas y obtén al instante la **transcripción con quién habla**,
un **resumen**, las **tareas**, un **mapa mental** y respuestas a **cualquier pregunta** sobre lo que se dijo.

![Expo SDK 58](https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo&logoColor=white)
![React Native 0.88](https://img.shields.io/badge/React%20Native-0.88-61DAFB?logo=react&logoColor=black)
![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Redux Toolkit](https://img.shields.io/badge/RTK%20Query-2.x-764ABC?logo=redux&logoColor=white)
![Android | iOS](https://img.shields.io/badge/plataformas-Android%20%7C%20iOS-0EA5E9)
![Idiomas](https://img.shields.io/badge/idiomas-ES%20%7C%20EN-1E40AF)

[**📖 Manual de usuario (PDF)**](MANUAL/manual-de-usuario.pdf) ·
[Manual en Markdown](MANUAL/manual-de-usuario.md) ·
[Arquitectura](CLAUDE.md) ·
[Backend](../USETEAM-POKET-BACK)

</div>

---

## 📱 Vistazo

<table align="center">
  <tr>
    <td align="center"><img src="MANUAL/FOTO%20CAPTURA/oscuro/02-grabaciones-lista.png" width="200" alt="Lista de grabaciones"><br><sub><b>Grabaciones</b></sub></td>
    <td align="center"><img src="MANUAL/FOTO%20CAPTURA/oscuro/05-detalle-resumen.png" width="200" alt="Resumen de una grabación"><br><sub><b>Resumen</b></sub></td>
    <td align="center"><img src="MANUAL/FOTO%20CAPTURA/oscuro/07-detalle-transcripcion.png" width="200" alt="Transcripción con hablantes"><br><sub><b>Transcripción</b></sub></td>
    <td align="center"><img src="MANUAL/FOTO%20CAPTURA/oscuro/09-detalle-mapa-mental.png" width="200" alt="Mapa mental"><br><sub><b>Mapa mental</b></sub></td>
  </tr>
  <tr>
    <td align="center"><img src="MANUAL/FOTO%20CAPTURA/claro/19-preguntar-respuesta.png" width="200" alt="Preguntar a tus grabaciones"><br><sub><b>Preguntar</b></sub></td>
    <td align="center"><img src="MANUAL/FOTO%20CAPTURA/claro/15-tareas.png" width="200" alt="Tareas"><br><sub><b>Tareas</b></sub></td>
    <td align="center"><img src="MANUAL/FOTO%20CAPTURA/claro/23-dispositivo.png" width="200" alt="Grabadora vinculada"><br><sub><b>Grabadora</b></sub></td>
    <td align="center"><img src="MANUAL/FOTO%20CAPTURA/claro/30-conexiones-ia.png" width="200" alt="Conexiones con IA"><br><sub><b>Conexiones con IA</b></sub></td>
  </tr>
</table>

<p align="center"><sub>Tema oscuro arriba, claro abajo. Todas las capturas usan datos de ejemplo inventados.
Hay más de 80 en <a href="MANUAL/FOTO%20CAPTURA"><code>MANUAL/FOTO CAPTURA</code></a>.</sub></p>

---

## ✨ Qué hace

| | Funcionalidad | Detalle |
|:-:|---|---|
| 🎙️ | **Captura** | Grabadora de voz por Bluetooth LE (sincroniza sola las grabaciones nuevas) o importando un archivo de audio. |
| 📝 | **Transcripción** | Separada por hablante, con buscador, edición de texto, renombrado de hablantes y reproducción sincronizada. |
| 📋 | **Resumen** | Con plantillas del sistema o propias; puntos clave, decisiones, «Resumir con…» otra plantilla, copiar y compartir. |
| ✅ | **Tareas** | Extraídas automáticamente con responsable, fecha y el momento del audio donde se dijeron. También a mano. |
| 🧠 | **Mapa mental** | Árbol de temas con zoom y arrastre, exportable a Markdown. |
| 💬 | **Preguntar** | Chat sobre una grabación o sobre toda la biblioteca, con respuestas en streaming y citas que abren el audio en el segundo exacto. |
| 📅 | **Calendario** | Vincula cada grabación con la reunión del calendario del teléfono (Google, Outlook, iCloud). |
| 🔗 | **Integraciones** | Exporta las grabaciones procesadas a **Notion**, **Google Drive** y **OneDrive**, a mano o automáticamente. |
| 🤖 | **Conexiones con IA** | Servidor MCP para que Claude, ChatGPT u otro asistente lean tus grabaciones (solo lectura). |
| 🧭 | **Ayuda integrada** | Tour de bienvenida y guía paso a paso con voz que señala cada parte de la pantalla. |
| 🌗 | **A tu gusto** | Español / inglés, tema claro / oscuro / automático, inicio de sesión con correo o Google. |

> Todo esto está explicado para usuarios finales, pantalla por pantalla, en el
> **[Manual de usuario](MANUAL/manual-de-usuario.pdf)**.

---

## 🚀 Puesta en marcha

### Requisitos

- **Node.js 20+** y npm.
- El **backend** corriendo y accesible desde el teléfono ([`../USETEAM-POKET-BACK`](../USETEAM-POKET-BACK)).
- Para compilar: **Android Studio** (Android SDK + JDK 17) y/o **Xcode** (solo macOS), o una cuenta de
  [EAS](https://docs.expo.dev/eas/) para compilar en la nube.

### 1. Instalar y configurar

```bash
npm install
cp .env.example .env
```

| Variable | Para qué sirve |
|---|---|
| `EXPO_PUBLIC_API_URL` | URL de la API con `/api/v1`, sin barra final. En un teléfono físico usa la IP de la red local del equipo del backend, p. ej. `http://192.168.1.10:3000/api/v1`. |
| `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` | Client ID *Web* de Google OAuth (el mismo `GOOGLE_CLIENT_ID` del backend). Vacío oculta el botón «Continuar con Google». |
| `EXPO_PUBLIC_PLAY_STORE_URL` / `EXPO_PUBLIC_APP_STORE_URL` | Opcionales: enlaces de descarga que muestra la página web. Vacíos ocultan cada botón. |

> [!WARNING]
> Las variables `EXPO_PUBLIC_*` quedan embebidas en la app. **Nunca pongas secretos en ellas.**

### 2. Ejecutar

El Bluetooth (`react-native-ble-plx`) es un módulo nativo que **no existe en Expo Go**, así que la app
corre en una [development build](https://docs.expo.dev/develop/development-builds/introduction/):

```bash
npx expo run:android        # compila e instala la development build (Android)
npx expo run:ios            # lo mismo en iOS (solo macOS)
# o en la nube: npx eas-cli@latest build --profile development

npx expo start              # servidor de desarrollo
```

En Linux también está [`run.sh`](run.sh), un menú que define `JAVA_HOME` / `ANDROID_HOME` y levanta la app
(`bash run.sh 1` elige la primera opción directamente).

> [!TIP]
> ¿Sin grabadora a mano? En **Dispositivo → Añadir** está el **Simulador (demo)** para probar el listado,
> la sincronización y los controles de grabación.

### Comandos

| Comando | Qué hace |
|---|---|
| `npm start` | Servidor de desarrollo (`expo start`) |
| `npm run android` / `npm run ios` | Compila y ejecuta la development build |
| `npm run web` | Muestra la página web: avisa que la app es solo para celulares e invita a instalarla |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint, incluidas las reglas de arquitectura |
| `npm test` | Tests unitarios (Jest) |
| `npm run dead-code` | Busca código muerto con [knip](https://knip.dev): archivos, exports y dependencias sin uso |
| `npm run guide:voice` | Regenera los audios de la guía paso a paso (ElevenLabs) tras cambiar sus textos |

Las dependencias se agregan siempre con `npx expo install <paquete>` para que coincidan con el SDK.

---

## 🏗️ Arquitectura

**Screaming architecture**: las carpetas llevan el nombre del dominio de negocio, no de la capa técnica.

```
index.ts          entrada de la app (Android / iOS)
index.web.tsx     entrada web: solo la página «esta app es para tu celular»
src/
├── app/          rutas de expo-router (finas: solo muestran una pantalla de una feature)
├── features/     una carpeta por dominio
│   ├── recordings   transcript   summary   templates   tasks   chat   mindmap   player
│   ├── device       calendar     integrations   ai-connections
│   ├── auth         settings     trash   guide   tour
│   ├── not-found    (pantalla 404)
│   └── mobile-only  (la página web)
├── shared/       api, store, ui, theme, icons, strings, lib, types, providers, config
├── devices/      capa de dispositivos: RecorderAdapter, transporte BLE, protocolo, simulador
└── sync/         motor de sincronización: planner, ledger (SQLite), SyncEngine
```

Cada feature tiene `api/` (endpoints RTK Query), `components/`, `hooks/`, `model/` (lógica pura con tests),
`screens/` y un `index.ts` público.

```
UI ──► hooks RTK Query (features/*/api) ──► base query (shared/api) ──► backend
                 ▲ invalidación por tags / parches optimistas

RecorderAdapter ─► SyncEngine ─► UploadPort ─► recordings/upload (3 pasos) ─► backend
  (src/devices)     (src/sync)        └──────── features/device/services ────────┘
```

**Reglas de importación** (las hace cumplir ESLint):

1. Una feature se importa solo por su índice público: `@/features/<dominio>`.
2. `shared/` nunca importa de `features/`, `devices/` ni `sync/`.
3. Solo `features/device` usa `@/devices` y `@/sync`.
4. Los archivos de `src/app` no tienen lógica, datos ni estilos.
5. Las dependencias entre features son acíclicas.

<details>
<summary><b>Stack completo</b></summary>

| Tema | Elección |
|---|---|
| Runtime | Expo SDK 58, React Native 0.88 (nueva arquitectura), React 19, React Compiler |
| Lenguaje | TypeScript estricto (sin `any`) |
| Navegación | `expo-router` con rutas tipadas, `Stack.Protected` por sesión |
| Estado del servidor | Redux Toolkit + RTK Query (`injectEndpoints` por feature) |
| Sesión | `expo-secure-store` |
| Login con Google | `@react-native-google-signin/google-signin` |
| Audio | `expo-audio` |
| Calendario | `expo-calendar` (solo lectura) |
| Archivos / subida | `expo-file-system`, `expo-document-picker`, `expo-crypto` |
| Streaming | `expo/fetch` + parser SSE propio |
| Dispositivos | `react-native-ble-plx` + ledger en `expo-sqlite` |
| Gráficos | `react-native-svg`, `react-native-gesture-handler` 3, `react-native-reanimated` 4 |
| Iconos | `lucide-react-native`, un módulo por icono vía `@/shared/icons` |

</details>

<details>
<summary><b>Cómo habla con el backend</b></summary>

La app sigue el contrato `../USETEAM-POKET-BACK/docs/api-contract.md`; sus tipos están en
`src/shared/types/api.ts`.

- Las respuestas vienen como `{ data, statusCode, … }` y la base query desenvuelve `data`.
- Ante un `401` el token se renueva una sola vez (single flight); si falla, se cierra la sesión.
- Subida en 3 pasos: SHA-256 → `POST /recordings` → `PUT` del archivo a `upload.url` →
  `POST /recordings/:id/upload-complete`, con reintentos y backoff exponencial.
- Mientras una grabación se procesa, la app consulta su estado cada 4 s.
- Las respuestas del chat llegan por Server-Sent Events.

</details>

La guía completa de arquitectura y convenciones está en **[CLAUDE.md](CLAUDE.md)**.

---

## 📚 Documentación

| Documento | Para quién |
|---|---|
| [📖 Manual de usuario (PDF)](MANUAL/manual-de-usuario.pdf) | Usuarios finales: cada pantalla explicada con capturas en tema claro y oscuro |
| [Manual en Markdown](MANUAL/manual-de-usuario.md) | La fuente del PDF (se regenera con `MANUAL/generar-pdf.py`) |
| [CLAUDE.md](CLAUDE.md) | Desarrolladores: arquitectura, features, reglas y convenciones |
| [docs/](docs) | Notas de avance del proyecto |

---

<div align="center">
<sub><b>useTeam Pocket</b> · Smart Solutions</sub>
</div>
