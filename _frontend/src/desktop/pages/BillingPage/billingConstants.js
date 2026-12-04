/**
 * HẰNG SỐ & CẤU HÌNH DÙNG CHO TRANG QUẢN LÝ HÓA ĐƠN & VIỆN PHÍ (BILLING PAGE)
 * Chỉ hỗ trợ: Tiền mặt (CASH) và VNPAY
 */

export const INVOICE_API = "/api/invoices";
export const BILLING_UNPAID_API = "/api/billing/unpaid";
export const MEDICAL_RECORD_API = "/api/medical-records";
export const RECEPTION_API = "/api/receptions";
export const PATIENT_API = "/api/patients";

export const CLINIC_CONFIG = {
  // 1. Thông tin phòng khám & hiển thị trên hóa đơn/biên lai
  clinicName: "PHÒNG KHÁM ĐA KHOA MEDIGO",
  clinicAddress: "123 Nguyễn Văn Cừ, Quận 5, TP. Hồ Chí Minh",
  hotline: "1900 6868",

  // 2. Cấu hình Cổng thanh toán VNPAY
  vnpayTmnCode: "5VKZAAJR",
  vnpayHashSecret: "DDPPIYDOMWEKRTZNOSUCPWQNDSCILITC",
  vnpayUrl: "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html",
  vnpayReturnUrl:
    typeof window !== "undefined"
      ? `${window.location.origin}/staff/billing`
      : "http://localhost:5173/staff/billing",
};
