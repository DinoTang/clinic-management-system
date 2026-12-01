import { QRCodeCanvas } from "qrcode.react";
import { formatVnd, isInvoicePaid, isVnpayMethod } from "../billingUtils.js";
import { VNPAY_TEST_CARD } from "../vnpayHelper.js";

export default function PaymentMethodsSection({
  selectedInvoice,
  paymentMethod,
  setPaymentMethod,
  totalAmount,
  amountGiven,
  setAmountGiven,
  isCashInsufficient,
  changeAmount,
  vnpayPaymentUrl,
  vnpayQrUrl,
  refreshVnpayUrls,
  loadingVnpayUrl,
  openVnpaySandbox,
  isSubmitting,
  onPayment,
  onOpenReceipt,
}) {
  if (!selectedInvoice) return null;

  const qrValue = vnpayQrUrl || vnpayPaymentUrl;

  if (isInvoicePaid(selectedInvoice.paymentStatus)) {
    const isVnpay = isVnpayMethod(selectedInvoice.paymentMethod);

    return (
      <div
        style={{
          background: "#d1fae5",
          border: "1px solid #6ee7b7",
          borderRadius: "10px",
          padding: "16px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div>
          <h4 style={{ margin: "0 0 4px 0", color: "#065f46" }}>
            HÓA ĐƠN NÀY ĐÃ ĐƯỢC THANH TOÁN
          </h4>
          <div style={{ fontSize: "13px", color: "#047857" }}>
            Phương thức:{" "}
            <b>
              {isVnpay ? "VNPAY" : "Tiền mặt"}
            </b>{" "}
            • Thời gian:{" "}
            {selectedInvoice.paidAt
              ? new Date(selectedInvoice.paidAt).toLocaleString("vi-VN")
              : "Vừa xong"}
          </div>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={onOpenReceipt}
          style={{ background: "#059669", borderColor: "#059669" }}
        >
          In Lại Biên Lai
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="payment-methods-title">
        <span>Phương Thức Thanh Toán (Tiền mặt & VNPAY):</span>
      </div>

      <div className="payment-methods-grid">
        {/* 1. TIỀN MẶT */}
        <div
          className={`payment-method-card ${
            paymentMethod === "CASH" ? "active" : ""
          }`}
          onClick={() => setPaymentMethod("CASH")}
        >
          <div
            className="icon-wrap"
            style={{ background: "#dcfce7", color: "#15803d" }}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="2" y="6" width="20" height="12" rx="2" />
              <circle cx="12" cy="12" r="2" />
              <path d="M6 12h.01M18 12h.01" />
            </svg>
          </div>
          <span className="method-name" style={{ fontSize: "13px" }}>
            Tiền Mặt (CASH)
          </span>
          <span style={{ fontSize: "11px", color: "#64748b" }}>
            Thu tiền trực tiếp tại quầy
          </span>
        </div>

        {/* 2. VNPAY SANDBOX */}
        <div
          className={`payment-method-card vnpay ${
            paymentMethod === "VNPAY" ? "active" : ""
          }`}
          onClick={() => setPaymentMethod("VNPAY")}
        >
          <div
            className="icon-wrap"
            style={{ background: "#e0f2fe", color: "#005baa" }}
          >
            <svg
              width="26"
              height="26"
              viewBox="0 0 24 24"
              fill="none"
            >
              <rect width="24" height="24" rx="4" fill="#005baa" />
              <path
                d="M4 8l4 8 4-8"
                stroke="#fff"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <path
                d="M12 8h4a3 3 0 0 1 0 6h-4v2"
                stroke="#e11b22"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <span
            className="method-name"
            style={{ color: "#005baa", fontSize: "13px" }}
          >
            VNPAY
          </span>
          <span style={{ fontSize: "11px", color: "#0284c7" }}>
            Quét mã QR / Cổng thanh toán VNPAY
          </span>
        </div>
      </div>

      {/* NỘI DUNG CHI TIẾT TỪNG PHƯƠNG THỨC */}
      <div className="payment-detail-box">
        {/* 1. TIỀN MẶT */}
        {paymentMethod === "CASH" && (
          <div className="cash-calculator">
            <div className="cash-row">
              <label htmlFor="cash-given">Khách đưa:</label>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <input
                  id="cash-given"
                  type="number"
                  className="cash-input"
                  value={amountGiven}
                  onChange={(e) => setAmountGiven(e.target.value)}
                  min={totalAmount}
                />
                <span style={{ fontWeight: "700" }}>₫</span>
              </div>
            </div>

            <div className="quick-amount-chips">
              <span
                style={{
                  fontSize: "12px",
                  color: "#64748b",
                  alignSelf: "center",
                }}
              >
                Gợi ý nhanh:
              </span>
              <button
                type="button"
                className="chip-btn"
                onClick={() => setAmountGiven(String(totalAmount))}
              >
                Đúng số tiền ({formatVnd(totalAmount)})
              </button>
              <button
                type="button"
                className="chip-btn"
                onClick={() =>
                  setAmountGiven(String(totalAmount + 50000))
                }
              >
                +50.000 ₫
              </button>
              <button
                type="button"
                className="chip-btn"
                onClick={() =>
                  setAmountGiven(String(totalAmount + 100000))
                }
              >
                +100.000 ₫
              </button>
              <button
                type="button"
                className="chip-btn"
                onClick={() =>
                  setAmountGiven(String(totalAmount + 200000))
                }
              >
                +200.000 ₫
              </button>
              <button
                type="button"
                className="chip-btn"
                onClick={() =>
                  setAmountGiven(String(totalAmount + 500000))
                }
              >
                +500.000 ₫
              </button>
            </div>

            <div
              className="cash-row"
              style={{
                borderTop: "1px dashed #e2e8f0",
                paddingTop: "8px",
              }}
            >
              <label>Tiền thừa trả khách:</label>
              <span
                className={`change-amount-badge ${
                  isCashInsufficient ? "insufficient" : ""
                }`}
              >
                {isCashInsufficient
                  ? "Khách đưa chưa đủ tiền!"
                  : formatVnd(changeAmount)}
              </span>
            </div>
          </div>
        )}

        {/* 2. VNPAY SANDBOX */}
        {paymentMethod === "VNPAY" && (
          <div className="vnpay-payment-card">
            <div className="vnpay-qr-wrap">
              {loadingVnpayUrl ? (
                <div
                  style={{
                    width: "150px",
                    height: "150px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "12px",
                    color: "#0369a1",
                  }}
                >
                  Đang tạo mã QR...
                </div>
              ) : qrValue ? (
                <QRCodeCanvas
                  value={qrValue}
                  size={150}
                  level="M"
                  includeMargin
                />
              ) : (
                <div
                  style={{
                    width: "150px",
                    height: "150px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "12px",
                    color: "#94a3b8",
                  }}
                >
                  Chưa có mã QR
                </div>
              )}
              <span className="vnpay-qr-label" style={{ background: "#005baa", color: "#ffffff", padding: "2px 6px", borderRadius: "4px", fontSize: "10px", fontWeight: "700" }}>
                VNPAY QR
              </span>
            </div>

            <div className="vnpay-info">
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "8px",
                }}
              >
                <div className="vnpay-header-logo">
                  VN<span>PAY</span>
                </div>
              </div>

              <div>
                <b>Điểm chấp nhận thanh toán:</b> PHÒNG KHÁM ĐA KHOA MEDIGO
              </div>
              <div>
                <b>Mã hóa đơn:</b> {selectedInvoice.id}
              </div>
              <div>
                <b>Số tiền thanh toán:</b>{" "}
                <span
                  style={{
                    fontSize: "16px",
                    fontWeight: "800",
                    color: "#e11b22",
                  }}
                >
                  {formatVnd(totalAmount)}
                </span>
              </div>
              <div>
                <b>Nội dung:</b>{" "}
                <span
                  style={{
                    background: "#f1f5f9",
                    padding: "2px 6px",
                    borderRadius: "4px",
                    border: "1px solid #cbd5e1",
                    fontWeight: "600",
                  }}
                >
                  Thanh toan vien phi {selectedInvoice.id}
                </span>
              </div>

              {/* Nút mở cổng thanh toán VNPAY Sandbox trực tiếp & làm mới QR */}
              <div style={{ marginTop: "6px", display: "flex", flexWrap: "wrap", gap: "8px" }}>
                <button
                  type="button"
                  onClick={openVnpaySandbox}
                  disabled={!vnpayPaymentUrl}
                  style={{
                    background: "#005baa",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "6px",
                    padding: "8px 14px",
                    fontSize: "13px",
                    fontWeight: "600",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    boxShadow: "0 2px 4px rgba(0, 91, 170, 0.25)",
                  }}
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                    <polyline points="15 3 21 3 21 9" />
                    <line x1="10" y1="14" x2="21" y2="3" />
                  </svg>
                  Mở Cổng VNPAY (Tab Mới)
                </button>
                <button
                  type="button"
                  onClick={refreshVnpayUrls}
                  disabled={loadingVnpayUrl}
                  style={{
                    background: "#ffffff",
                    color: "#005baa",
                    border: "1px solid #93c5fd",
                    borderRadius: "6px",
                    padding: "8px 12px",
                    fontSize: "12.5px",
                    fontWeight: "600",
                    cursor: "pointer",
                  }}
                >
                  {loadingVnpayUrl ? "Đang tạo..." : "Làm mới mã QR"}
                </button>
              </div>

              {/* Hộp thông tin thẻ hỗ trợ VNPAY */}
              <div
                style={{
                  background: "#f8fafc",
                  border: "1px dashed #93c5fd",
                  borderRadius: "8px",
                  padding: "8px 10px",
                  fontSize: "11.5px",
                  color: "#1e3a8a",
                  lineHeight: "1.5",
                  marginTop: "6px",
                }}
              >
                <div style={{ fontWeight: "700", marginBottom: "2px" }}>
                  Thẻ thanh toán VNPAY (Ngân hàng {VNPAY_TEST_CARD.bankCode}):
                </div>
                <div>
                  • Số thẻ: <b>{VNPAY_TEST_CARD.cardNumber}</b> | Tên:{" "}
                  <b>{VNPAY_TEST_CARD.cardHolder}</b>
                </div>
                <div>
                  • Ngày phát hành: <b>{VNPAY_TEST_CARD.issueDate}</b> | OTP:{" "}
                  <b>{VNPAY_TEST_CARD.otp}</b>
                </div>
              </div>

              <div
                style={{
                  marginTop: "6px",
                  fontSize: "12px",
                  color: "#0369a1",
                  fontWeight: "600",
                }}
              >
                Sau khi thanh toán thành công trên cổng VNPAY, hệ thống
                sẽ tự động quay về trang Thu ngân và chốt trạng thái hóa đơn.
              </div>
            </div>
          </div>
        )}
      </div>

      {/* NÚT HOÀN TẤT THANH TOÁN (chỉ dùng cho Tiền mặt tại quầy) */}
      {paymentMethod === "CASH" && (
        <button
          type="button"
          className="btn-pay-submit"
          onClick={onPayment}
          disabled={isSubmitting || isCashInsufficient}
        >
          {isSubmitting
            ? "Đang xử lý giao dịch..."
            : `Xác Nhận Đã Thu ${formatVnd(totalAmount)} (Tiền mặt)`}
        </button>
      )}
    </>
  );
}
