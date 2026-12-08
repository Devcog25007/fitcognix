import 'package:flutter/foundation.dart';
import 'package:flutter_tts/flutter_tts.dart';
import 'package:speech_to_text/speech_to_text.dart';

/// Voice in/out for the coach in en-IN, hi-IN and kn-IN, like the web Speech API flow.
class VoiceService {
  final _stt = SpeechToText();
  final _tts = FlutterTts();
  bool _sttReady = false;

  bool get listening => _stt.isListening;

  Future<bool> listen({required String locale, required void Function(String text, bool done) onText}) async {
    try {
      _sttReady = _sttReady || await _stt.initialize();
      if (!_sttReady) return false;
      await _stt.listen(
        onResult: (r) => onText(r.recognizedWords, r.finalResult),
        listenOptions: SpeechListenOptions(localeId: locale.replaceAll('-', '_'), partialResults: true, listenFor: const Duration(seconds: 30), pauseFor: const Duration(seconds: 3)),
      );
      return true;
    } catch (e) {
      debugPrint('stt: $e');
      return false;
    }
  }

  Future<void> stop() async {
    try {
      await _stt.stop();
    } catch (_) {}
  }

  Future<void> speak(String text, {required String locale}) async {
    try {
      await _tts.setLanguage(locale);
      await _tts.setSpeechRate(0.48);
      await _tts.speak(text);
    } catch (e) {
      debugPrint('tts: $e');
    }
  }

  Future<void> silence() async {
    try {
      await _tts.stop();
    } catch (_) {}
  }
}
