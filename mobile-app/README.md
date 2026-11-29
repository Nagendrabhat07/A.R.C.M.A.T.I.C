# ARCMATIC Mobile

Android-first React Native app. After Clerk restores or completes sign-in, the primary screen opens the camera-based AR experience. It uses `@reactvision/react-viro` with ARCore; successful plane detection and placement still require physical-device verification. Expo Go does not contain the Viro native libraries and cannot run this AR path.

## Audit and architecture

- The topology stage remains a secondary logical preview with tappable cards and is labeled **NON-AR**. It is not presented as camera AR.
- The app now includes `@reactvision/react-viro` 2.57.3. Its peer ranges support Expo `>=55 <58` and React Native `>=0.83 <0.87`; this app uses Expo 57, RN 0.86.3, and React 19.2.3. The installed Viro package's current declarations are used for the plane-selector callbacks and AR support APIs. See [ViroReact installation instructions](https://viro-community.readme.io/docs/installation-instructions) and the [official Expo TypeScript starter](https://github.com/ReactVision/expo-starter-kit-typescript).
- `app.json` selects Android AR mode through Viro's config plugin and requests camera permission. The checked-in Android project includes Viro Gradle modules, `ReactViroPackage(ViroPlatform.AR)`, camera permission, optional ARCore device metadata, and package ID `com.arcmatic.mobile`.
- AR is the initial signed-in screen. Project selection and settings are compact overlays; dashboard, threat history, and logical topology remain reachable from the AR menu. The AR scene can open without a selected project or an available socket stream.
- The AR screen checks camera permission and ARCore support, launches `ViroARSceneNavigator` with the rear camera, detects horizontal planes, forwards plane anchors to `ViroARPlaneSelector`, and renders the four-node layout centered on the selected tap point. Reset clears the selector without remounting the navigator, preserving the active camera/session. These code paths still require camera-based verification on a physical phone.
- Viro cleanup runs when the AR navigator unmounts on exit or when the user opens a secondary screen. The scene uses a small fixed node/connector set, native Viro animation for alert emphasis, and no per-frame JavaScript updates.

## Authentication and telemetry audit

- Project access calls `GET /api/v1/projects` with the Clerk session JWT as a Bearer token. If the normal token getter returns nothing, it requests one uncached token; if the server returns 401 it also requests one uncached Clerk token and retries. A missing token or a still-rejected refreshed JWT produces an explicit session error. Project access therefore depends on a currently valid Clerk session and the backend accepting that JWT. Sign in again when the refresh attempt fails.
- The mobile stream adapter deliberately returns `unavailable`. AR continues to work independently; the threat overlay and node highlighting consume validated threat records when delivered through the existing adapter. The current adapter cannot receive live events until the backend offers an authenticated mobile stream grant. Its monitor handshake accepts `isDashboardMonitor` without Clerk verification, while SDK ingestion requires a permanent project API key; neither is appropriate for the APK.
- The backend capability needed is a server-verified Clerk mobile stream grant: authenticate the Clerk JWT, authorize the user for the requested project, issue a short-lived scoped monitor grant, and support authenticated subscription to project threat events and telemetry. Do not put a project API key in the client. Until that exists the dashboard states that streaming is unavailable and no live metrics/events are claimed.
- Project HTTP access and streaming are isolated in typed service boundaries. The stream boundary accepts threat events as `unknown` and validates them through `mapThreat` before dispatch. AR and the non-AR topology need no backend connection.

## Build and install a development client

Use a physical Android phone supported by ARCore, enable USB debugging, and install Android Studio's SDK/platform tools and a supported JDK. From `mobile-app/`, build and install the custom development app directly:

```powershell
npm install
npx expo run:android --device
```

This uses the existing `android/` project and installs the `debug` development build on the connected device. To build the APK without installing it first:

```powershell
cd android
.\gradlew.bat :app:assembleDebug
cd ..
```

The APK is `android/app/build/outputs/apk/debug/app-debug.apk`. Install or update it with:

```powershell
adb install -r .\android\app\build\outputs\apk\debug\app-debug.apk
```

Alternatively, from `mobile-app/`, create an internal EAS development APK and then install the downloaded APK:

```powershell
npx eas-cli build --profile development --platform android
adb install -r .\path\to\downloaded-development.apk
```

Start Metro with `npm run start` and open the installed ARCMATIC development build. Do not launch Expo Go for AR. ARCore support depends on the physical device and its Google Play Services for AR installation/update state.

## Verification status

| Check | Status |
| --- | --- |
| Expo/RN/Viro peer-version compatibility and Android package/plugin/module/permission configuration | Verified from package metadata and checked-in configuration; Android source references the Viro/ARCore Gradle projects and registers `ReactViroPackage(ViroPlatform.AR)` |
| Existing Android debug APK contains Viro and ARCore native libraries | Verified by inspecting the APK entries and DEX symbols; that APK predates the current JavaScript UI changes |
| Current AR-first JavaScript changes | TypeScript, ESLint, and unit tests pass; APK was not rebuilt in this turn |
| Camera feed, physical plane detection, tap placement, anchor stability, and background/foreground behavior | Requires testing on a physical Android device; not verified here |
| AR experience | Not claimed as fully stable until the current build passes camera-based plane detection and placement checks on a physical Android device |
| Authenticated mobile telemetry | Unsupported by current backend; no live stream is claimed |

Useful local checks:

```powershell
npm run typecheck
npm test
npx expo config --type public
```
