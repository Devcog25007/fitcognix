# FitCognix mobile (Phase 2)

The Flutter app is Phase 2. Until then the web app in `../web` is the reference UX: every screen, copy string and data shape there is what the native app will reproduce. It already works as an installable mobile web app (home-screen shortcut, bottom tab bar, safe-area insets).

## Why wait

- The web prototype lets the studio validate flows with real members before we freeze them into native code.
- The NestJS API in `../server` is the contract both apps will share; the native app starts once those endpoints are stable.

## Planned stack

| Concern | Package |
| --- | --- |
| State | `flutter_riverpod` |
| Routing | `go_router` |
| HTTP / API client | `dio` + `retrofit`, generated from the API's OpenAPI spec |
| Local cache / offline logs | `drift` (SQLite) |
| Secure token storage | `flutter_secure_storage` |
| Charts | `fl_chart` |
| QR membership card | `qr_flutter`; front-desk scanning with `mobile_scanner` |
| Payments | `razorpay_flutter` |
| Pose / form check | `google_mlkit_pose_detection` |
| Camera / photos | `camera`, `image_picker` |
| Voice coach | `speech_to_text`, `flutter_tts` (en-IN, hi-IN, kn-IN) |
| Push | `firebase_messaging` |
| i18n | `flutter_localizations` + ARB files ported from `web/src/lib/i18n.ts` |
| Health data | `health` (Google Fit / Apple Health steps, sleep) |

## Milestones

1. Auth (OTP), dashboard, workout logger, food log — offline-first with background sync.
2. Classes and payments (Razorpay native checkout), membership card with QR.
3. AI coach through the server gateway only (no keys on device), on-device pose detection.
4. Trainer mode in the same app behind the role claim in the JWT.
