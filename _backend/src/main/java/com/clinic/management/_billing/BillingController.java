package com.clinic.management._billing;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.data.domain.Page;
import com.clinic.management.common.enums.PaymentMethod;
import com.clinic.management.common.enums.PaymentStatus;

import com.clinic.management._billing.vnpay.VNPayService;
import jakarta.servlet.http.HttpServletRequest;

import java.util.List;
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
     * Tạo URL thanh toán VNPAY Sandbox cho hóa đơn.
     */
    @GetMapping({"/billing/vnpay/create-url", "/vnpay/create-url"})
    public ResponseEntity<Map<String, String>> createVNPayUrl(
            @RequestParam String invoiceId,
            @RequestParam(required = false) String returnUrl,
            HttpServletRequest request
    ) {
        Invoice invoice = billingService.findById(invoiceId)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy hóa đơn " + invoiceId));
        long amount = invoice.getTotal().longValue();
        String clientIp = request.getHeader("X-Forwarded-For");
        if (clientIp == null || clientIp.isBlank()) {
            clientIp = request.getRemoteAddr();
        }
        String paymentUrl = vnPayService.createPaymentUrl(invoice.getId(), amount, returnUrl, clientIp);
        return ResponseEntity.ok(Map.of(
                "invoiceId", invoice.getId(),
                "amount", String.valueOf(amount),
                "paymentUrl", paymentUrl
        ));
    }

    /**
     * Xác minh kết quả trả về từ VNPAY Sandbox (IPN / Return callback).
     */
    @GetMapping({"/billing/vnpay/return", "/vnpay/return"})
    public ResponseEntity<Map<String, Object>> verifyVNPayReturn(@RequestParam Map<String, String> allParams) {
        boolean valid = vnPayService.verifyReturn(allParams);
        String responseCode = allParams.get("vnp_ResponseCode");
        String txnRef = allParams.get("vnp_TxnRef");
        String invoiceId = (txnRef != null && txnRef.contains("_")) ? txnRef.substring(0, txnRef.indexOf('_')) : txnRef;

        if (!valid) {
            return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", "Chữ ký VNPAY không hợp lệ (Invalid Checksum)"
            ));
        }

        if ("00".equals(responseCode)) {
            // Tự động thanh toán hóa đơn nếu chưa thanh toán
            if (invoiceId != null) {
                billingService.findById(invoiceId).ifPresent(inv -> {
                    if (inv.getPaymentStatus() == PaymentStatus.UNPAID) {
                        PaymentRequest pr = new PaymentRequest();
                        pr.setMethod("VNPAY");
                        pr.setAmountGiven(inv.getTotal());
                        pr.setStaffId(inv.getStaffId());
                        billingService.pay(inv, pr);
                    }
                });
            }
            return ResponseEntity.ok(Map.of(
                    "success", true,
                    "invoiceId", invoiceId != null ? invoiceId : "",
                    "message", "Thanh toán VNPAY Sandbox thành công"
            ));
        }

        return ResponseEntity.ok(Map.of(
                "success", false,
                "invoiceId", invoiceId != null ? invoiceId : "",
                "responseCode", responseCode != null ? responseCode : "",
                "message", "Giao dịch VNPAY không thành công (mã phản hồi: " + responseCode + ")"
        ));
    }
}
