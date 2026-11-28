import axios from "axios";
import { useCallback, useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";
import { useAuth } from "../../../context/AuthContext.jsx";
import {
  BILLING_UNPAID_API,
  CLINIC_CONFIG,
  INVOICE_API,
  MEDICAL_RECORD_API,
  PATIENT_API,
  RECEPTION_API,
} from "./billingConstants.js";
import { formatVnd, isInvoicePaid } from "./billingUtils.js";
import {
  generateVNPaySandboxUrl,
  VNPAY_TEST_CARD,
} from "./vnpayHelper.js";

export function useBilling() {
  const auth = useAuth();
  const staffSession = useMemo(() => {
    try {
      return JSON.parse(
        sessionStorage.getItem("clinic-staff-session") || "null",
      );
    } catch {
      return null;
    }
  }, []);

  const loggedInStaffId =
    auth?.user?.staffId ||
    staffSession?.staffId ||
    staffSession?.user?.staffId ||
    "";
  const loggedInStaffName =
    auth?.user?.fullName ||
    staffSession?.user?.fullName ||
    staffSession?.name ||
    "";

  const currentStaffId = loggedInStaffId || "";

  // State danh sách và bộ lọc
  const [invoices, setInvoices] = useState([]);
  const [filterTab, setFilterTab] = useState("unpaid"); // unpaid | paid | all
  const [searchTerm, setSearchTerm] = useState("");
  const [loadingList, setLoadingList] = useState(false);

  // State hóa đơn đang chọn
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [patientMeta, setPatientMeta] = useState(null);

  // State phương thức thanh toán: Chỉ hỗ trợ CASH (Tiền mặt) và VNPAY (VNPAY Sandbox)
  const [paymentMethod, setPaymentMethod] = useState("CASH"); // CASH | VNPAY
  const [amountGiven, setAmountGiven] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // State URL thanh toán VNPAY Sandbox
  const [vnpayPaymentUrl, setVnpayPaymentUrl] = useState("");
  const [loadingVnpayUrl, setLoadingVnpayUrl] = useState(false);

  // Cấu hình phòng khám
  const [clinicConfig] = useState(CLINIC_CONFIG);

  // State lập hóa đơn nhanh
  const [quickRecordId, setQuickRecordId] = useState("");
  const [quickLoading, setQuickLoading] = useState(false);

  // State modal in biên lai
  const [receiptInvoice, setReceiptInvoice] = useState(null);

  const selectedInvoiceId = selectedInvoice?.id;

  // 1. Tải danh sách hóa đơn theo tab
  const fetchInvoices = useCallback(async () => {
    queueMicrotask(() => setLoadingList(true));
    try {
      let endpoint = INVOICE_API;
      if (filterTab === "unpaid") {
        endpoint = BILLING_UNPAID_API;
      } else if (filterTab === "paid") {
        endpoint = `${INVOICE_API}?status=PAID`;
      }
      const res = await axios.get(endpoint);
      const list = Array.isArray(res.data) ? res.data : [];
      setInvoices(list);

      // Nếu đang chọn một hóa đơn, cập nhật lại trạng thái mới nhất
      if (selectedInvoiceId) {
        const fresh = list.find((i) => i.id === selectedInvoiceId);
        if (fresh) {
          setSelectedInvoice((prev) => (prev ? { ...prev, ...fresh } : prev));
        }
      }
    } catch (err) {
      console.error("Lỗi tải danh sách hóa đơn:", err);
    } finally {
      setLoadingList(false);
    }
  }, [filterTab, selectedInvoiceId]);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) fetchInvoices();
    });
    return () => {
      active = false;
    };
  }, [fetchInvoices]);

  // 2. Chọn một hóa đơn và tải đầy đủ chi tiết (details)
  const handleSelectInvoice = async (invoice) => {
    setLoadingDetails(true);
    setPatientMeta(null);
    try {
      const res = await axios.get(`${INVOICE_API}/${invoice.id}`);
      const fullInvoice = res.data;
      setSelectedInvoice(fullInvoice);
      setAmountGiven(String(fullInvoice.total || ""));

      // Tải bổ sung thông tin Bệnh án & Bệnh nhân để hiển thị
      if (fullInvoice.medicalRecordId) {
        axios
          .get(`${MEDICAL_RECORD_API}/${fullInvoice.medicalRecordId}`)
          .then(async (recRes) => {
            const medRecord = recRes.data;
            if (medRecord?.receptionId) {
              const repRes = await axios.get(
                `${RECEPTION_API}/${medRecord.receptionId}`,
              );
              const reception = repRes.data;
              let patientData = null;
              if (reception?.patientId) {
                try {
                  const patRes = await axios.get(
                    `${PATIENT_API}/${reception.patientId}`,
                  );
                  patientData = patRes.data;
                } catch {
                  // ignore
                }
              }
              setPatientMeta({
                patientName:
                  reception.patientName ||
                  patientData?.fullName ||
                  reception.patientId,
                patientPhone:
                  reception.patientPhone || patientData?.phoneNumber || "—",
                gender: reception.patientGender || patientData?.gender || "—",
                doctorId: reception.doctorId,
                roomId: reception.roomId,
                diagnosis: medRecord.diagnosis,
              });
            }
          })
          .catch(() => setPatientMeta(null));
      }
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Lỗi",
        text:
          "Không thể nạp chi tiết hóa đơn: " +
          (err.response?.data?.message || err.message),
      });
    } finally {
      setLoadingDetails(false);
    }
  };

  // 3. Tự động sinh URL thanh toán VNPAY Sandbox khi chọn hóa đơn
  useEffect(() => {
    let isCancelled = false;
    if (!selectedInvoice || isInvoicePaid(selectedInvoice.paymentStatus)) {
      queueMicrotask(() => {
        if (!isCancelled) setVnpayPaymentUrl("");
      });
      return;
    }

    axios
      .get(`/api/billing/vnpay/create-url?invoiceId=${selectedInvoice.id}`)
      .then((res) => {
        if (!isCancelled && res.data?.paymentUrl) {
          setVnpayPaymentUrl(res.data.paymentUrl);
        }
      })
      .catch(() => {
        // Fallback sinh tại client qua Web Crypto
        generateVNPaySandboxUrl(selectedInvoice).then((url) => {
          if (!isCancelled) setVnpayPaymentUrl(url);
        });
      })
      .finally(() => {
        if (!isCancelled) setLoadingVnpayUrl(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [selectedInvoice]);

  // 4. Mở cổng thanh toán VNPAY Sandbox trong tab mới
  const openVnpaySandbox = () => {
    if (!vnpayPaymentUrl) {
      Swal.fire({
        icon: "warning",
        title: "Chưa sẵn sàng",
        text: "Đang khởi tạo đường dẫn VNPAY Sandbox, vui lòng thử lại sau 1 giây.",
      });
      return;
    }
    window.open(vnpayPaymentUrl, "_blank", "noopener,noreferrer");
  };

  // 5. Kiểm tra kết quả trả về từ VNPAY Sandbox (nếu có redirect về URL)
  useEffect(() => {
    const search = window.location.search;
    if (!search) return;

    const params = new URLSearchParams(search);
    const responseCode = params.get("vnp_ResponseCode");
    const txnRef = params.get("vnp_TxnRef");

    if (responseCode) {
      const invoiceId = txnRef && txnRef.includes("_") ? txnRef.split("_")[0] : txnRef;
      if (responseCode === "00") {
        Swal.fire({
          icon: "success",
          title: "VNPAY Sandbox: Thanh toán thành công!",
          text: `Giao dịch VNPAY cho hóa đơn ${invoiceId || ""} đã được thực hiện thành công.`,
          timer: 3000,
        });
        queueMicrotask(() => {
          fetchInvoices();
        });
      } else {
        Swal.fire({
          icon: "info",
          title: "VNPAY Sandbox: Chưa hoàn tất",
          text: `Mã phản hồi từ VNPAY: ${responseCode}`,
        });
      }
      // Dọn dẹp query param trên thanh URL để tránh alert lại khi F5
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [fetchInvoices]);

  // 6. Lập hóa đơn nhanh cho bệnh án vừa khám
  const handleQuickCreate = async (e) => {
    e.preventDefault();
    if (!currentStaffId) {
      Swal.fire({
        icon: "warning",
        title: "Chưa đăng nhập nhân viên",
        text: "Không xác định được mã nhân viên đang đăng nhập! Vui lòng đăng nhập lại tài khoản nhân viên thu ngân.",
      });
      return;
    }
    if (!quickRecordId.trim()) {
      Swal.fire({
        icon: "warning",
        title: "Chưa nhập mã",
        text: "Vui lòng nhập mã bệnh án (ví dụ: BA001).",
      });
      return;
    }
    setQuickLoading(true);
    try {
      const res = await axios.post(INVOICE_API, {
        medicalRecordId: quickRecordId.trim().toUpperCase(),
        staffId: currentStaffId,
      });
      Swal.fire({
        icon: "success",
        title: "Thành công!",
        text: `Đã lập hóa đơn ${res.data.id} cho bệnh án ${quickRecordId}.`,
        timer: 1800,
        showConfirmButton: false,
      });
      setQuickRecordId("");
      await fetchInvoices();
      handleSelectInvoice(res.data);
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Lập hóa đơn thất bại",
        text:
          err.response?.data?.message ||
          err.message ||
          "Vui lòng kiểm tra lại mã bệnh án.",
      });
    } finally {
      setQuickLoading(false);
    }
  };

  // 7. Tính toán tiền thối lại cho Tiền mặt
  const totalAmount = Number(selectedInvoice?.total) || 0;
  const numGiven = Number(amountGiven) || 0;
  const changeAmount = numGiven >= totalAmount ? numGiven - totalAmount : 0;
  const isCashInsufficient = paymentMethod === "CASH" && numGiven < totalAmount;

  // 8. Xử lý thanh toán
  const handlePayment = async () => {
    if (!selectedInvoice) return;
    if (!currentStaffId) {
      Swal.fire({
        icon: "warning",
        title: "Chưa đăng nhập nhân viên",
        text: "Không xác định được mã nhân viên đang đăng nhập! Vui lòng đăng nhập lại tài khoản nhân viên thu ngân.",
      });
      return;
    }
    if (isInvoicePaid(selectedInvoice.paymentStatus)) {
      Swal.fire({
        icon: "info",
        title: "Đã thanh toán",
        text: "Hóa đơn này đã được thanh toán trước đó.",
      });
      return;
    }

    if (paymentMethod === "CASH" && isCashInsufficient) {
      Swal.fire({
        icon: "warning",
        title: "Số tiền chưa đủ",
        text: "Số tiền khách đưa phải lớn hơn hoặc bằng tổng tiền hóa đơn.",
      });
      return;
    }

    const confirmResult = await Swal.fire({
      title: "Xác nhận thanh toán",
      html: `
        <div style="text-align: left; font-size: 14px;">
          <p><b>Mã hóa đơn:</b> ${selectedInvoice.id}</p>
          <p><b>Tổng tiền:</b> <span style="color: #0f766e; font-size: 16px; font-weight: 700;">${formatVnd(totalAmount)}</span></p>
          <p><b>Phương thức:</b> ${
            paymentMethod === "VNPAY"
              ? "VNPAY Sandbox (Cổng thanh toán điện tử)"
              : "Tiền mặt"
          }</p>
        </div>
      `,
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Đồng ý thu tiền",
      cancelButtonText: "Hủy",
      confirmButtonColor: "#10b981",
    });

    if (!confirmResult.isConfirmed) return;

    setIsSubmitting(true);
    try {
      const payload = {
        method: paymentMethod === "VNPAY" ? "VNPAY" : "CASH",
        amountGiven: paymentMethod === "CASH" ? numGiven : totalAmount,
        staffId: currentStaffId,
      };

      const res = await axios.put(
        `${INVOICE_API}/${selectedInvoice.id}/payment`,
        payload,
      );
      const updatedInvoice = res.data;

      Swal.fire({
        icon: "success",
        title: "Thanh toán thành công!",
        text: `Hóa đơn ${updatedInvoice.id} đã hoàn tất thanh toán (${
          paymentMethod === "VNPAY" ? "VNPAY Sandbox" : "Tiền mặt"
        }).`,
        timer: 1600,
        showConfirmButton: false,
      });

      // Cập nhật lại hóa đơn hiện tại
      setSelectedInvoice((prev) => ({
        ...prev,
        ...updatedInvoice,
      }));

      // Nạp lại danh sách
      await fetchInvoices();

      // Mở modal in biên lai ngay sau khi thanh toán thành công
      setReceiptInvoice({
        ...selectedInvoice,
        ...updatedInvoice,
        patientMeta,
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Lỗi thanh toán",
        text:
          err.response?.data?.message ||
          err.message ||
          "Không thể xử lý thanh toán.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // 9. Lọc hóa đơn theo tìm kiếm
  const filteredInvoices = useMemo(() => {
    return invoices.filter((item) => {
      const q = searchTerm.trim().toLowerCase();
      if (!q) return true;
      return (
        String(item.id || "")
          .toLowerCase()
          .includes(q) ||
        String(item.medicalRecordId || "")
          .toLowerCase()
          .includes(q) ||
        String(item.staffId || "")
          .toLowerCase()
          .includes(q)
      );
    });
  }, [invoices, searchTerm]);

  // Đếm số lượng hóa đơn chưa thanh toán
  const unpaidCount = useMemo(() => {
    return invoices.filter((i) => !isInvoicePaid(i.paymentStatus)).length;
  }, [invoices]);

  return {
    loggedInStaffId,
    loggedInStaffName,
    currentStaffId,
    // Danh sách & Bộ lọc
    invoices,
    filterTab,
    setFilterTab,
    searchTerm,
    setSearchTerm,
    loadingList,
    filteredInvoices,
    unpaidCount,
    fetchInvoices,
    // Hóa đơn đang chọn & Chi tiết
    selectedInvoice,
    setSelectedInvoice,
    loadingDetails,
    patientMeta,
    handleSelectInvoice,
    // Lập HĐ nhanh
    quickRecordId,
    setQuickRecordId,
    quickLoading,
    handleQuickCreate,
    // Thanh toán & Tiền mặt
    paymentMethod,
    setPaymentMethod,
    amountGiven,
    setAmountGiven,
    isSubmitting,
    totalAmount,
    numGiven,
    changeAmount,
    isCashInsufficient,
    handlePayment,
    // Cấu hình & VNPAY Sandbox
    clinicConfig,
    vnpayPaymentUrl,
    loadingVnpayUrl,
    openVnpaySandbox,
    vnpayTestCard: VNPAY_TEST_CARD,
    // Modal in biên lai
    receiptInvoice,
    setReceiptInvoice,
  };
}
