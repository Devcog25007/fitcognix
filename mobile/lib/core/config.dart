/// Build-time configuration.
///
/// ```
/// flutter run --dart-define=API_URL=https://api.fitcognix.in/api
/// flutter run --dart-define=RAZORPAY_KEY=rzp_test_xxx
/// ```
class AppConfig {
  AppConfig._();

  /// Base URL of the FitCognix API, including the `/api` prefix.
  /// Empty means "no server": the app offers only the offline demo.
  static const String apiUrl = String.fromEnvironment('API_URL');

  /// Razorpay public key id (never the secret). Used for native checkout.
  static const String razorpayKey = String.fromEnvironment('RAZORPAY_KEY');

  /// Set to false in widget tests so google_fonts never hits the network.
  static bool useGoogleFonts = !const bool.fromEnvironment('NO_GOOGLE_FONTS');

  static bool get hasServer => apiUrl.isNotEmpty;

  static const String supportPhone = '+91 836 000 0000';
}
