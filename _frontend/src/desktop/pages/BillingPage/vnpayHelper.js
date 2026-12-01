/**
 * Tiện ích tạo URL thanh toán và xác minh kết quả VNPAY Sandbox
 */

export const VNPAY_SANDBOX_CONFIG = {
  tmnCode: "5VKZAAJR",
  hashSecret: "DDPPIYDOMWEKRTZNOSUCPWQNDSCILITC",
  payUrl: "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html",
};

export const VNPAY_TEST_CARD = {
  bankName: "Ngân hàng TMCP Quốc Dân (NCB)",
  bankCode: "NCB",
  cardNumber: "9704198526191432198",
  cardHolder: "NGUYEN VAN A",
  issueDate: "07/15",
  otp: "123456",
};

/**
 * Format ngày theo giờ Việt Nam (GMT+7): yyyyMMddHHmmss
 */
export function formatVNPayDate(date = new Date()) {
  const gmt7 = new Date(
    date.getTime() + (7 * 60 + date.getTimezoneOffset()) * 60000,
  );
  const pad = (n) => n.toString().padStart(2, "0");
  const year = gmt7.getFullYear();
  const month = pad(gmt7.getMonth() + 1);
  const day = pad(gmt7.getDate());
  const hours = pad(gmt7.getHours());
  const minutes = pad(gmt7.getMinutes());
  const seconds = pad(gmt7.getSeconds());
  return `${year}${month}${day}${hours}${minutes}${seconds}`;
}

/**
 * Sắp xếp các tham số theo thứ tự alphabet của key
 */
function sortObject(obj) {
  const sorted = {};
  const keys = Object.keys(obj).sort();
  for (const key of keys) {
    if (obj[key] !== null && obj[key] !== undefined && obj[key] !== "") {
      sorted[key] = encodeURIComponent(String(obj[key])).replace(/%20/g, "+");
    }
  }
  return sorted;
}

/**
 * Tính mã băm HMAC-SHA512
 */
export async function hmacSha512(key, message) {
  const enc = new TextEncoder();
  const cryptoKey = await window.crypto.subtle.importKey(
    "raw",
    enc.encode(key),
    { name: "HMAC", hash: "SHA-512" },
    false,
    ["sign"],
  );
  const signature = await window.crypto.subtle.sign(
    "HMAC",
    cryptoKey,
    enc.encode(message),
  );
  return Array.from(new Uint8Array(signature))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Tạo URL thanh toán VNPAY Sandbox chính thức cho một hóa đơn
 */
export async function generateVNPaySandboxUrl(
  invoice,
  returnUrl = window.location.href.split("?")[0],
) {
  if (!invoice || !invoice.id) return "";

  const amount = Math.round(Number(invoice.total || 0) * 100);
  const now = new Date();
  const createDate = formatVNPayDate(now);
  const expireDate = formatVNPayDate(new Date(now.getTime() + 15 * 60 * 1000));
  const txnRef = `${invoice.id}_${Date.now()}`;

  const vnpParams = {
    vnp_Version: "2.1.0",
    vnp_Command: "pay",
    vnp_TmnCode: VNPAY_SANDBOX_CONFIG.tmnCode,
    vnp_Locale: "vn",
    vnp_CurrCode: "VND",
    vnp_TxnRef: txnRef,
    vnp_OrderInfo: `Thanh toan vien phi ${invoice.id}`,
    vnp_OrderType: "other",
    vnp_Amount: amount,
    vnp_ReturnUrl: returnUrl,
    vnp_IpAddr: "127.0.0.1",
    vnp_CreateDate: createDate,
    vnp_ExpireDate: expireDate,
  };

  const sorted = sortObject(vnpParams);
  const signData = Object.entries(sorted)
    .map(([k, v]) => `${k}=${v}`)
    .join("&");

  const secureHash = await hmacSha512(VNPAY_SANDBOX_CONFIG.hashSecret, signData);
  return `${VNPAY_SANDBOX_CONFIG.payUrl}?${signData}&vnp_SecureHash=${secureHash}`;
}

/**
 * Xác minh chữ ký trả về từ VNPAY Sandbox
 */
export async function verifyVNPayReturnHash(params) {
  const vnpParams = { ...params };
  const secureHash = vnpParams["vnp_SecureHash"];

  delete vnpParams["vnp_SecureHash"];
  delete vnpParams["vnp_SecureHashType"];

  const sorted = sortObject(vnpParams);
  const signData = Object.entries(sorted)
    .map(([k, v]) => `${k}=${v}`)
    .join("&");

  const calculatedHash = await hmacSha512(
    VNPAY_SANDBOX_CONFIG.hashSecret,
    signData,
  );
  return secureHash && secureHash.toLowerCase() === calculatedHash.toLowerCase();
}
