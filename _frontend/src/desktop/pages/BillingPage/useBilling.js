import axios from "axios";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
import { parseFollowUpFromNotes } from "../../../utils/followUp.js";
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

  // State URL thanh toán VNPAY
  const [vnpayPaymentUrl, setVnpayPaymentUrl] = useState("");
  const [vnpayQrUrl, setVnpayQrUrl] = useState("");
  const [vnpayRefreshNonce, setVnpayRefreshNonce] = useState(0);
  const [loadingVnpayUrl, setLoadingVnpayUrl] = useState(false);

  const refreshVnpayUrls = () => {
    setVnpayRefreshNonce((n) => n + 1);
  };

  // Cấu hình phòng khám
  const [clinicConfig] = useState(CLINIC_CONFIG);

  // State lập hóa đơn nhanh
  const [quickRecordId, setQuickRecordId] = useState("");
  const [quickLoading, setQuickLoading] = useState(false);

  // State modal in biên lai
  const [receiptInvoice, setReceiptInvoice] = useState(null);
  const handledVnpayReturnRef = useRef(false);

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

  const loadPatientMetaForInvoice = useCallback(async (fullInvoice) => {
    if (!fullInvoice?.medicalRecordId) {
      setPatientMeta(null);
      return null;
    }
    try {
      const recRes = await axios.get(
        `${MEDICAL_RECORD_API}/${fullInvoice.medicalRecordId}`,
      );
      const medRecord = recRes.data;
      if (!medRecord?.receptionId) {
        setPatientMeta(null);
        return null;
      }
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
      const { followUp } = parseFollowUpFromNotes(medRecord.notes);
      const meta = {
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
        followUp,
      };
      setPatientMeta(meta);
      return meta;
    } catch {
      setPatientMeta(null);
      return null;
    }
  }, []);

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
      loadPatientMetaForInvoice(fullInvoice);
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

  // 3. Tự động sinh URL thanh toán VNPAY Sandbox khi chọn hóa đơn (tách link tab PC và QR cho điện thoại)
  useEffect(() => {
    let isCancelled = false;
    if (!selectedInvoice || isInvoicePaid(selectedInvoice.paymentStatus)) {
      queueMicrotask(() => {
        if (!isCancelled) {
          setVnpayPaymentUrl("");
          setVnpayQrUrl("");
        }
      });
      return;
    }

    const isElectron =
      typeof navigator !== "undefined" && navigator.userAgent.includes("Electron");
    const returnUrl =
      isElectron || window.location.protocol === "file:"
        ? "http://localhost:8080/api/billing/vnpay/return"
        : `${window.location.origin}/staff/billing`;
    const params = new URLSearchParams({
      invoiceId: selectedInvoice.id,
      returnUrl,
    });

    queueMicrotask(() => {
      if (!isCancelled) setLoadingVnpayUrl(true);
    });

    axios
      .get(`/api/billing/vnpay/create-url?${params.toString()}`)
      .then((res) => {
        if (isCancelled) return;
        if (res.data?.paymentUrl) {
          setVnpayPaymentUrl(res.data.paymentUrl);
        }
        if (res.data?.qrPaymentUrl) {
          setVnpayQrUrl(res.data.qrPaymentUrl);
        }
      })
      .catch(() => {
        // Fallback sinh tại client qua Web Crypto
        generateVNPaySandboxUrl(selectedInvoice, returnUrl).then((url) => {
          if (!isCancelled) {
            setVnpayPaymentUrl(url);
            setVnpayQrUrl(url);
          }
        });
      })
      .finally(() => {
        if (!isCancelled) setLoadingVnpayUrl(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [selectedInvoice, vnpayRefreshNonce]);

  // 3b. Tự động kiểm tra trạng thái hóa đơn mỗi 2.5s khi đang mở QR VNPAY để tự chốt khi điện thoại thanh toán xong
  useEffect(() => {
    if (
      !selectedInvoice?.id ||
      paymentMethod !== "VNPAY" ||
      isInvoicePaid(selectedInvoice.paymentStatus)
    ) {
      return;
    }

    let stopped = false;
    const invoiceId = selectedInvoice.id;

    const timer = setInterval(async () => {
      if (stopped) return;
      try {
        const res = await axios.get(`${INVOICE_API}/${invoiceId}`);
        const fresh = res.data;
        if (!stopped && fresh && isInvoicePaid(fresh.paymentStatus)) {
          stopped = true;
          clearInterval(timer);
          setSelectedInvoice((prev) =>
            prev && prev.id === fresh.id ? { ...prev, ...fresh } : fresh,
          );
          await fetchInvoices();
          setReceiptInvoice({
            ...selectedInvoice,
            ...fresh,
            patientMeta,
          });
          Swal.fire({
            icon: "success",
            title: "VNPAY: Thanh toán thành công!",
            text: `Hóa đơn ${fresh.id} đã được xác nhận thanh toán tự động.`,
            timer: 2400,
            showConfirmButton: false,
          });
        }
      } catch {
        // ignore transient polling error
      }
    }, 2500);

    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [selectedInvoice, paymentMethod, fetchInvoices, patientMeta]);

  // 4. Mở cổng thanh toán VNPAY trong tab mới
  const openVnpaySandbox = () => {
    if (!vnpayPaymentUrl) {
      Swal.fire({
        icon: "warning",
        title: "Chưa sẵn sàng",
        text: "Đang khởi tạo đường dẫn VNPAY, vui lòng thử lại sau 1 giây.",
      });
      return;
    }
    window.open(vnpayPaymentUrl, "_blank", "noopener,noreferrer");
  };

  // 5. Xác minh và chốt thanh toán khi VNPAY redirect về /staff/billing
  useEffect(() => {
    const search = window.location.search;
    if (!search || handledVnpayReturnRef.current) return;

    const params = new URLSearchParams(search);
    const responseCode = params.get("vnp_ResponseCode");
    if (!responseCode) return;

    handledVnpayReturnRef.current = true;
    const txnRef = params.get("vnp_TxnRef");
    const fallbackInvoiceId =
      txnRef && txnRef.includes("_") ? txnRef.split("_")[0] : txnRef;

    // Dọn dẹp query param trên thanh URL ngay để tránh xử lý lặp khi F5
    window.history.replaceState({}, document.title, window.location.pathname);

    axios
      .get(`/api/billing/vnpay/return${search}`)
      .then(async (res) => {
        const result = res.data || {};
        const invoiceId = result.invoiceId || fallbackInvoiceId || "";
        if (result.success) {
          Swal.fire({
            icon: "success",
            title: "VNPAY: Thanh toán thành công!",
            text: `Hóa đơn ${invoiceId} đã được xác minh và cập nhật ĐÃ THANH TOÁN.`,
            timer: 2600,
          });
          await fetchInvoices();
          if (invoiceId) {
            try {
              const invRes = await axios.get(`${INVOICE_API}/${invoiceId}`);
              setSelectedInvoice(invRes.data);
              const meta = await loadPatientMetaForInvoice(invRes.data);
              if (isInvoicePaid(invRes.data?.paymentStatus)) {
                setReceiptInvoice({ ...invRes.data, patientMeta: meta });
              }
            } catch {
              // ignore
            }
          }
        } else {
          Swal.fire({
            icon: "info",
            title: "VNPAY: Chưa hoàn tất",
            text:
              result.message || `Mã phản hồi từ VNPAY: ${responseCode}`,
          });
        }
      })
      .catch((err) => {
        Swal.fire({
          icon: "error",
          title: "Xác minh VNPAY thất bại",
          text:
            err.response?.data?.message ||
            err.message ||
            "Không thể xác minh giao dịch VNPAY.",
        });
      });
  }, [fetchInvoices, loadPatientMetaForInvoice]);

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
              ? "VNPAY (Cổng thanh toán điện tử)"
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
          paymentMethod === "VNPAY" ? "VNPAY" : "Tiền mặt"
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
        amountGiven: paymentMethod === "CASH" ? numGiven : totalAmount,
        changeAmount: paymentMethod === "CASH" ? changeAmount : 0,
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
    // Cấu hình & VNPAY
    clinicConfig,
    vnpayPaymentUrl,
    vnpayQrUrl,
    refreshVnpayUrls,
    loadingVnpayUrl,
    openVnpaySandbox,
    vnpayTestCard: VNPAY_TEST_CARD,
    // Modal in biên lai
    receiptInvoice,
    setReceiptInvoice,
  };
}
