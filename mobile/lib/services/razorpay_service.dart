import 'dart:async';

import 'package:razorpay_flutter/razorpay_flutter.dart';

import '../core/config.dart';
import '../data/api/api.dart';
import '../data/models.dart';

class CheckoutResult {
  const CheckoutResult({required this.ok, this.paymentId, this.method, this.message});
  final bool ok;
  final String? paymentId, method, message;
}

/// Razorpay native checkout. The order is created on the server (amount can't be
/// tampered with on the device), the SDK collects the payment, and the server
/// verifies the signature; the `payment.captured` webhook stays the source of truth.
class RazorpayService {
  Future<CheckoutResult> pay({
    required FitCognixApi api,
    required MembershipPlan plan,
    required String name,
    required String phone,
  }) async {
    final order = await api.createOrder(plan.id);
    if (order['stub'] == true) {
      // Server has no Razorpay keys (development): finish the stub order server-side.
      final v = await api.devCompletePayment('${order['orderId']}');
      return CheckoutResult(ok: true, paymentId: '${v['razorpayPaymentId'] ?? v['id'] ?? 'test'}', method: 'Test checkout');
    }
    final rzp = Razorpay();
    final done = Completer<CheckoutResult>();
    rzp.on(Razorpay.EVENT_PAYMENT_SUCCESS, (PaymentSuccessResponse r) async {
      try {
        await api.verifyPayment(orderId: r.orderId ?? '${order['orderId']}', paymentId: r.paymentId ?? '', signature: r.signature ?? '');
        if (!done.isCompleted) done.complete(CheckoutResult(ok: true, paymentId: r.paymentId, method: 'Razorpay'));
      } catch (e) {
        if (!done.isCompleted) done.complete(CheckoutResult(ok: false, message: 'Paid, but verification failed: $e. The front desk will confirm.'));
      }
    });
    rzp.on(Razorpay.EVENT_PAYMENT_ERROR, (PaymentFailureResponse r) {
      if (!done.isCompleted) done.complete(CheckoutResult(ok: false, message: r.message));
    });
    rzp.on(Razorpay.EVENT_EXTERNAL_WALLET, (ExternalWalletResponse r) {
      if (!done.isCompleted) done.complete(CheckoutResult(ok: false, message: 'Finish the payment in ${r.walletName}.'));
    });
    rzp.open({
      'key': order['keyId'] ?? AppConfig.razorpayKey,
      'order_id': order['orderId'],
      'amount': order['amount'],
      'currency': order['currency'] ?? 'INR',
      'name': 'FitCognix',
      'description': plan.name,
      'prefill': {'contact': phone, 'name': name},
      'theme': {'color': '#D4FF3A'},
    });
    try {
      return await done.future;
    } finally {
      rzp.clear();
    }
  }
}
