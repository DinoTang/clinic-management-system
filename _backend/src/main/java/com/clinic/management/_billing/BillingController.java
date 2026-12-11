package com.clinic.management._billing;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.util.HtmlUtils;
import org.springframework.data.domain.Page;
import com.clinic.management.common.enums.PaymentMethod;
import com.clinic.management.common.enums.PaymentStatus;

import com.clinic.management._billing.vnpay.VNPayService;
import jakarta.servlet.http.HttpServletRequest;

import java.text.NumberFormat;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class BillingController {

    private final BillingService billingService;
    private final InvoiceRepository invoiceRepository;
    private final VNPayService vnPayService;

    public BillingController(BillingService billingService, InvoiceRepository invoiceRepository, VNPayService vnPayService) {
        this.billingService = billingService;
        this.invoiceRepository = invoiceRepository;
        this.vnPayService = vnPayService;
    }

    @GetMapping({"/billing/invoices/paginate", "/invoices/paginate"})
    public Page<Invoice> listInvoicesPaginate(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String method,
            @RequestParam(required = false) String search
    ) {
        PaymentStatus paymentStatus = (status != null && !status.isBlank() && !"all".equalsIgnoreCase(status))
                ? parsePaymentStatus(status)
                : null;

        PaymentMethod paymentMethod = (method != null && !method.isBlank() && !"all".equalsIgnoreCase(method))
                ? parsePaymentMethod(method)
                : null;

        return billingService.findAll(page, size, paymentStatus, paymentMethod, search);
    }

    @GetMapping("/billing/unpaid")
    public List<Invoice> listUnpaid() {
        return billingService.listUnpaid();
    }

    @GetMapping({"/billing/invoices", "/invoices"})
    public List<Invoice> listInvoices(@RequestParam(required = false) String status) {
        if (status != null && !status.isBlank()) {
            return invoiceRepository.findByPaymentStatusAndDeletedFalseOrderByCreatedAtDesc(parsePaymentStatus(status));
        }
        return invoiceRepository.findByDeletedFalseOrderByCreatedAtDesc();
    }

    private PaymentStatus parsePaymentStatus(String status) {
        if ("DaThanhToan".equalsIgnoreCase(status) || "PAID".equalsIgnoreCase(status)) {
            return PaymentStatus.PAID;
        }
        if ("ChuaThanhToan".equalsIgnoreCase(status) || "UNPAID".equalsIgnoreCase(status)) {
            return PaymentStatus.UNPAID;
        }
        if ("DaHuy".equalsIgnoreCase(status) || "CANCELLED".equalsIgnoreCase(status)) {
            return PaymentStatus.CANCELLED;
        }
        return PaymentStatus.valueOf(status.trim().toUpperCase());
    }

    private PaymentMethod parsePaymentMethod(String method) {
        if ("TienMat".equalsIgnoreCase(method) || "CASH".equalsIgnoreCase(method)) {
            return PaymentMethod.CASH;
        }
        if ("VNPAY".equalsIgnoreCase(method) || "VNPAY_SANDBOX".equalsIgnoreCase(method)) {
            return PaymentMethod.VNPAY;
        }
        if ("ChuyenKhoan".equalsIgnoreCase(method) || "TRANSFER".equalsIgnoreCase(method)) {
            return PaymentMethod.TRANSFER;
        }
        if ("The".equalsIgnoreCase(method) || "CARD".equalsIgnoreCase(method)) {
            return PaymentMethod.CARD;
        }
        return PaymentMethod.valueOf(method.trim().toUpperCase());
    }

    @GetMapping({"/billing/invoices/{id}", "/invoices/{id}"})
    public ResponseEntity<Invoice> getInvoice(@PathVariable String id) {
        return billingService.findById(id)
                .map(inv -> ResponseEntity.ok(billingService.withDetails(inv)))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PutMapping({"/billing/invoices/{id}/payment", "/invoices/{id}/payment"})
    public ResponseEntity<Invoice> pay(@PathVariable String id, @RequestBody PaymentRequest request) {
        return billingService.findById(id)
                .map(inv -> ResponseEntity.ok(billingService.pay(inv, request)))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    /* IllegalArgumentException (BR-xxx) do GlobalExceptionHandler bắt → 400 {message}. */
    @PostMapping("/invoices")
    public ResponseEntity<Invoice> create(@RequestBody InvoiceCreateRequest request) {
        return ResponseEntity.ok(billingService.create(request));
    }

    /**
     * Tạo URL thanh toán VNPAY Sandbox cho hóa đơn (bao gồm link mở trên PC và QR dùng callback LAN/public cho điện thoại).
     */
    @GetMapping({"/billing/vnpay/create-url", "/vnpay/create-url"})
    public ResponseEntity<Map<String, String>> createVNPayUrl(
            @RequestParam String invoiceId,
            @RequestParam(required = false) String returnUrl,
            @RequestParam(required = false) String qrReturnBaseUrl,
            HttpServletRequest request
    ) {
        Invoice invoice = billingService.findById(invoiceId)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy hóa đơn " + invoiceId));
        long amount = invoice.getTotal().longValue();
        String clientIp = request.getHeader("X-Forwarded-For");
        if (clientIp == null || clientIp.isBlank()) {
            clientIp = request.getRemoteAddr();
        }

        int serverPort = request.getServerPort() > 0 ? request.getServerPort() : 8080;
        String lanBaseUrl = "http://" + vnPayService.detectLanIpv4() + ":" + serverPort;
        String effectiveQrBase = (qrReturnBaseUrl != null && !qrReturnBaseUrl.isBlank())
                ? qrReturnBaseUrl.trim().replaceAll("/+$", "")
                : lanBaseUrl;
        String mobileReturnUrl = effectiveQrBase + "/api/billing/vnpay/mobile-return";

        String paymentUrl = vnPayService.createPaymentUrl(invoice.getId(), amount, returnUrl, clientIp);
        String qrPaymentUrl = vnPayService.createPaymentUrl(invoice.getId(), amount, mobileReturnUrl, clientIp);

        return ResponseEntity.ok(Map.of(
                "invoiceId", invoice.getId(),
                "amount", String.valueOf(amount),
                "paymentUrl", paymentUrl,
                "qrPaymentUrl", qrPaymentUrl,
                "lanBackendUrl", lanBaseUrl
        ));
    }

    /**
     * Xác minh kết quả trả về từ VNPAY Sandbox:
     * trả HTML khi trình duyệt mở trực tiếp (Accept: text/html), trả JSON cho axios/fetch.
     */
    @GetMapping({"/billing/vnpay/return", "/vnpay/return"})
    public ResponseEntity<?> verifyVNPayReturn(
            @RequestParam Map<String, String> allParams,
            @RequestHeader(value = "Accept", required = false) String acceptHeader
    ) {
        Map<String, Object> result = settleVNPayReturn(allParams);
        boolean wantsHtml = acceptHeader != null && acceptHeader.contains(MediaType.TEXT_HTML_VALUE);
        if (wantsHtml) {
            boolean success = Boolean.TRUE.equals(result.get("success"));
            String note = success
                    ? "Thanh toán thành công — Bạn có thể đóng tab này."
                    : "Vui lòng kiểm tra lại giao dịch hoặc thử thanh toán lại trên quầy thu ngân.";
            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType("text/html;charset=UTF-8"))
                    .body(buildVNPayReturnHtml(result, note));
        }
        if (Boolean.FALSE.equals(result.get("validSignature"))) {
            return ResponseEntity.badRequest().body(result);
        }
        return ResponseEntity.ok(result);
    }

    /**
     * Callback trả về dạng trang HTML cho điện thoại sau khi quét QR VNPAY Sandbox và xác nhận thanh toán.
     */
    @GetMapping(value = {"/billing/vnpay/mobile-return", "/vnpay/mobile-return"}, produces = MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<String> verifyVNPayMobileReturn(@RequestParam Map<String, String> allParams) {
        Map<String, Object> result = settleVNPayReturn(allParams);
        boolean success = Boolean.TRUE.equals(result.get("success"));
        String subNote = success
                ? "Hệ thống thu ngân trên máy tính đã tự động xác nhận và chuyển trạng thái hóa đơn."
                : "Vui lòng kiểm tra lại giao dịch hoặc thử quét lại mã trên quầy thu ngân.";
        return ResponseEntity.ok(buildVNPayReturnHtml(result, subNote));
    }

    private String buildVNPayReturnHtml(Map<String, Object> result, String subNote) {
        boolean success = Boolean.TRUE.equals(result.get("success"));
        String invoiceId = HtmlUtils.htmlEscape(String.valueOf(result.getOrDefault("invoiceId", "")));
        String message = HtmlUtils.htmlEscape(String.valueOf(result.getOrDefault("message", "")));
        String txnNo = HtmlUtils.htmlEscape(String.valueOf(result.getOrDefault("transactionNo", "")));
        String amountText = HtmlUtils.htmlEscape(String.valueOf(result.getOrDefault("amountFormatted", "")));

        String accent = success ? "#16a34a" : "#dc2626";
        String badgeBg = success ? "#dcfce7" : "#fee2e2";
        String title = success ? "Thanh Toán Thành Công!" : "Thanh Toán Chưa Hoàn Tất";

        String html = """
                <!DOCTYPE html>
                <html lang="vi">
                <head>
                  <meta charset="UTF-8" />
                  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
                  <title>%s - MediGo Clinic</title>
                  <style>
                    body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #f1f5f9; color: #0f172a; padding: 20px; }
                    .card { max-width: 420px; margin: 28px auto; background: #ffffff; border-radius: 16px; padding: 28px 22px; box-shadow: 0 10px 25px rgba(15, 23, 42, 0.08); text-align: center; }
                    .icon { width: 64px; height: 64px; border-radius: 999px; margin: 0 auto 14px; display: flex; align-items: center; justify-content: center; background: %s; color: %s; font-size: 32px; font-weight: 800; }
                    h1 { font-size: 20px; margin: 0 0 8px; color: %s; }
                    p { font-size: 14px; color: #475569; margin: 0 0 18px; line-height: 1.5; }
                    .meta { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px; text-align: left; font-size: 14px; }
                    .row { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px dashed #e2e8f0; gap: 10px; }
                    .row:last-child { border-bottom: none; }
                    .lbl { color: #64748b; }
                    .val { font-weight: 700; color: #0f172a; }
                    .note { margin-top: 16px; font-size: 13px; color: #0369a1; background: #e0f2fe; padding: 10px 12px; border-radius: 10px; }
                  </style>
                </head>
                <body>
                  <div class="card">
                    <div class="icon">%s</div>
                    <h1>%s</h1>
                    <p>%s</p>
                    <div class="meta">
                      <div class="row"><span class="lbl">Mã hóa đơn</span><span class="val">%s</span></div>
                      <div class="row"><span class="lbl">Số tiền</span><span class="val">%s</span></div>
                      <div class="row"><span class="lbl">Mã GD VNPAY</span><span class="val">%s</span></div>
                      <div class="row"><span class="lbl">Phương thức</span><span class="val">VNPAY</span></div>
                    </div>
                    <div class="note">%s</div>
                  </div>
                </body>
                </html>
                """.formatted(
                title,
                badgeBg, accent, accent,
                success ? "✓" : "!",
                title,
                message,
                invoiceId.isBlank() ? "—" : invoiceId,
                amountText.isBlank() ? "—" : amountText,
                txnNo.isBlank() ? "—" : txnNo,
                subNote
        );

        return html;
    }

    private Map<String, Object> settleVNPayReturn(Map<String, String> allParams) {
        boolean valid = vnPayService.verifyReturn(allParams);
        String responseCode = allParams.get("vnp_ResponseCode");
        String txnRef = allParams.get("vnp_TxnRef");
        String txnNo = allParams.getOrDefault("vnp_TransactionNo", "");
        String invoiceId = (txnRef != null && txnRef.contains("_")) ? txnRef.substring(0, txnRef.indexOf('_')) : txnRef;

        Map<String, Object> res = new HashMap<>();
        res.put("validSignature", valid);
        res.put("invoiceId", invoiceId != null ? invoiceId : "");
        res.put("responseCode", responseCode != null ? responseCode : "");
        res.put("transactionNo", txnNo);

        if (!valid) {
            res.put("success", false);
            res.put("message", "Chữ ký VNPAY không hợp lệ (Invalid Checksum)");
            return res;
        }

        if ("00".equals(responseCode)) {
            final String[] formattedTotal = {""};
            if (invoiceId != null) {
                billingService.findById(invoiceId).ifPresent(inv -> {
                    if (inv.getTotal() != null) {
                        NumberFormat nf = NumberFormat.getNumberInstance(Locale.forLanguageTag("vi-VN"));
                        formattedTotal[0] = nf.format(inv.getTotal().longValue()) + " đ";
                    }
                    if (inv.getPaymentStatus() == PaymentStatus.UNPAID) {
                        PaymentRequest pr = new PaymentRequest();
                        pr.setMethod("VNPAY");
                        pr.setAmountGiven(inv.getTotal());
                        pr.setStaffId(inv.getStaffId());
                        billingService.pay(inv, pr);
                    }
                });
            }
            res.put("success", true);
            res.put("amountFormatted", formattedTotal[0]);
            res.put("message", "Thanh toán VNPAY thành công");
            return res;
        }

        res.put("success", false);
        res.put("amountFormatted", "");
        res.put("message", "Giao dịch VNPAY không thành công (mã phản hồi: " + responseCode + ")");
        return res;
    }
}
