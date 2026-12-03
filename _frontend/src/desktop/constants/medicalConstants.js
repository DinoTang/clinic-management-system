/**
 * HẰNG SỐ Y KHOA: TRIỆU CHỨNG THEO KHOA, DANH MỤC ICD-10 & PHÁC ĐỒ THUỐC
 * Áp dụng chuẩn y tế cho quy trình: Tiếp nhận -> Khám ICD-10 -> Kê đơn thuốc
 */

// 1. TRIỆU CHỨNG THƯỜNG GẶP THEO CHUYÊN KHOA
export const SPECIALTY_COMMON_SYMPTOMS = {
  CK_NOI: [
    "Sốt nhẹ / sốt kéo dài",
    "Đau đầu, hoa mắt, chóng mặt",
    "Mệt mỏi toàn thân, uể oải",
    "Ăn uống kém, sút cân",
    "Khó ngủ, mất ngủ kinh niên",
    "Đau mỏi cơ bắp, ê ẩm mình mẩy",
  ],
  CK_TIM: [
    "Đau tức ngực trái từng cơn",
    "Hồi hộp, tim đập nhanh, đánh trống ngực",
    "Khó thở khi gắng sức hoặc nằm ngửa",
    "Huyết áp tăng cao / dao động",
    "Phù mềm hai mu bàn chân, cẳng chân",
    "Choáng váng khi thay đổi tư thế",
  ],
  CK_TAI: [
    "Đau rát cổ họng, nuốt vướng",
    "Ho khan, ho có đờm",
    "Nghẹt mũi, chảy nước mũi trong / đặc",
    "Ù tai, giảm thính lực một bên",
    "Khàn tiếng kéo dài trên 1 tuần",
    "Ngứa tai, chảy mủ hoặc dịch tai",
  ],
  CK_NHI: [
    "Sốt cao, sốt theo cơn",
    "Ho nhiều, thở khò khè, thở rít",
    "Nôn trớ nhiều lần trong ngày",
    "Quấy khóc không dứt, lờ đờ",
    "Bỏ bú, chán ăn, biếng bú",
    "Đi ngoài phân lỏng, nhiều lần",
    "Nổi mẩn đỏ, phát ban khắp người",
  ],
  CK_DAL: [
    "Ngứa da kéo dài, gãi nhiều về đêm",
    "Nổi mẩn đỏ, mảng sẩn hoặc mề đay",
    "Khô da, bong vảy, nứt nẻ",
    "Nổi mụn viêm, mụn mủ vùng mặt hoặc lưng",
    "Tổn thương da hình vòng, lan rộng",
    "Phỏng rộp hoặc kích ứng sau tiếp xúc mỹ phẩm/hóa chất",
  ],
  DEFAULT: [
    "Sốt nhẹ",
    "Đau đầu",
    "Mệt mỏi",
    "Chóng mặt",
    "Đau bụng",
    "Buồn nôn",
    "Khó thở nhẹ",
    "Đau mỏi người",
  ],
};

// 2. DANH MỤC MÃ BỆNH ICD-10 PHỔ BIẾN TẠI PHÒNG KHÁM ĐA KHOA
export const ICD10_CATALOG = [
  // Hô hấp / Tai Mũi Họng (J00 - J99, H65)
  {
    code: "J02.9",
    name: "Viêm họng cấp, không xác định",
    specialty: "CK_TAI",
    chapter: "Hô hấp",
  },
  {
    code: "J00",
    name: "Viêm mũi họng cấp [Cảm thường]",
    specialty: "CK_TAI",
    chapter: "Hô hấp",
  },
  {
    code: "J01.9",
    name: "Viêm xoang cấp, không xác định",
    specialty: "CK_TAI",
    chapter: "Hô hấp",
  },
  {
    code: "J03.9",
    name: "Viêm amiđan cấp, không xác định",
    specialty: "CK_TAI",
    chapter: "Hô hấp",
  },
  {
    code: "J30.9",
    name: "Viêm mũi dị ứng, không xác định",
    specialty: "CK_TAI",
    chapter: "Hô hấp",
  },
  {
    code: "H65.9",
    name: "Viêm tai giữa không mủ, không xác định",
    specialty: "CK_TAI",
    chapter: "Tai Mũi Họng",
  },
  {
    code: "J20.9",
    name: "Viêm phế quản cấp, không xác định",
    specialty: "CK_NOI",
    chapter: "Hô hấp",
  },
  {
    code: "J45.9",
    name: "Cơn hen phế quản thể nhẹ",
    specialty: "CK_NOI",
    chapter: "Hô hấp",
  },

  // Tim mạch & Huyết áp (I00 - I99)
  {
    code: "I10",
    name: "Bệnh tăng huyết áp vô căn (nguyên phát)",
    specialty: "CK_TIM",
    chapter: "Tim mạch",
  },
  {
    code: "I20.9",
    name: "Cơn đau thắt ngực, không xác định",
    specialty: "CK_TIM",
    chapter: "Tim mạch",
  },
  {
    code: "E78.0",
    name: "Tăng cholesterol máu thuần túy (Rối loạn lipid máu)",
    specialty: "CK_TIM",
    chapter: "Chuyển hóa",
  },
  {
    code: "I49.9",
    name: "Rối loạn nhịp tim, không xác định",
    specialty: "CK_TIM",
    chapter: "Tim mạch",
  },

  // Tiêu hóa (K00 - K93)
  {
    code: "K29.7",
    name: "Viêm dạ dày, không xác định",
    specialty: "CK_NOI",
    chapter: "Tiêu hóa",
  },
  {
    code: "K21.9",
    name: "Bệnh trào ngược dạ dày - thực quản (GERD)",
    specialty: "CK_NOI",
    chapter: "Tiêu hóa",
  },
  {
    code: "K25.9",
    name: "Loét dạ dày, không xác định cấp hay mạn",
    specialty: "CK_NOI",
    chapter: "Tiêu hóa",
  },
  {
    code: "K58.9",
    name: "Hội chứng ruột kích thích (IBS)",
    specialty: "CK_NOI",
    chapter: "Tiêu hóa",
  },

  // Nội tiết & Chuyển hóa (E00 - E90)
  {
    code: "E11.9",
    name: "Đái tháo đường típ 2 không có biến chứng",
    specialty: "CK_NOI",
    chapter: "Nội tiết",
  },
  {
    code: "M10.9",
    name: "Bệnh gút (Gout), không xác định",
    specialty: "CK_NOI",
    chapter: "Cơ xương khớp",
  },

  // Nhi khoa & Nhiễm khuẩn (A00 - B99, R50)
  {
    code: "A09",
    name: "Tiêu chảy và viêm dạ dày - ruột do nhiễm khuẩn",
    specialty: "CK_NHI",
    chapter: "Nhiễm khuẩn",
  },
  {
    code: "R50.9",
    name: "Sốt không rõ nguyên nhân",
    specialty: "CK_NHI",
    chapter: "Triệu chứng",
  },
  {
    code: "B34.9",
    name: "Nhiễm vi rút, không xác định",
    specialty: "CK_NHI",
    chapter: "Nhiễm khuẩn",
  },
  {
    code: "J06.9",
    name: "Nhiễm khuẩn đường hô hấp trên cấp ở trẻ em",
    specialty: "CK_NHI",
    chapter: "Hô hấp",
  },

  // Da liễu (L00 - L99, B35)
  {
    code: "L20.9",
    name: "Viêm da cơ địa (Chàm / Eczema), không xác định",
    specialty: "CK_DAL",
    chapter: "Da liễu",
  },
  {
    code: "L30.9",
    name: "Viêm da tiếp xúc dị ứng, không xác định",
    specialty: "CK_DAL",
    chapter: "Da liễu",
  },
  {
    code: "L50.9",
    name: "Mày đay dị ứng, không xác định",
    specialty: "CK_DAL",
    chapter: "Da liễu",
  },
  {
    code: "B35.9",
    name: "Bệnh nấm da (Nấm nông ngoài da), không xác định",
    specialty: "CK_DAL",
    chapter: "Da liễu",
  },
];

// 3. PHÁC ĐỒ GỢI Ý THUỐC THEO MÃ BỆNH ICD-10
// Khớp với danh mục thuốc trong Database (TH001 - TH018)
export const ICD10_MEDICINE_PRESETS = {
  // Hô hấp / Tai Mũi Họng
  "J02.9": [
    {
      medicineId: "TH005",
      quantity: 14,
      dosage: "1 viên x 2 lần/ngày (sau ăn sáng, tối)",
    },
    {
      medicineId: "TH006",
      quantity: 10,
      dosage: "1 viên khi sốt >= 38.5°C hoặc đau rát họng",
    },
  ],
  "J00": [
    {
      medicineId: "TH006",
      quantity: 10,
      dosage: "1 viên khi sốt hoặc đau đầu (cách 4-6 giờ)",
    },
    {
      medicineId: "TH010",
      quantity: 7,
      dosage: "1 viên/ngày sau bữa ăn giảm sổ mũi",
    },
  ],
  "J01.9": [
    {
      medicineId: "TH008",
      quantity: 14,
      dosage: "1 viên x 2 lần/ngày ngay trước bữa ăn (7 ngày)",
    },
    {
      medicineId: "TH011",
      quantity: 15,
      dosage: "1 gói x 3 lần/ngày sau ăn giúp loãng dịch xoang",
    },
  ],
  "J03.9": [
    {
      medicineId: "TH008",
      quantity: 14,
      dosage: "1 viên x 2 lần/ngày ngay trước bữa ăn (7 ngày)",
    },
    {
      medicineId: "TH006",
      quantity: 10,
      dosage: "1 viên khi sốt hoặc đau nuốt",
    },
  ],
  "J30.9": [
    {
      medicineId: "TH009",
      quantity: 14,
      dosage: "1 viên/ngày vào buổi tối",
    },
  ],
  "H65.9": [
    {
      medicineId: "TH008",
      quantity: 14,
      dosage: "1 viên x 2 lần/ngày trước ăn",
    },
    {
      medicineId: "TH006",
      quantity: 10,
      dosage: "1 viên khi đau tai hoặc sốt",
    },
  ],
  "J20.9": [
    {
      medicineId: "TH005",
      quantity: 14,
      dosage: "1 viên x 2 lần/ngày (uống 7 ngày)",
    },
    {
      medicineId: "TH011",
      quantity: 15,
      dosage: "1 gói x 3 lần/ngày sau ăn giúp tiêu đờm",
    },
  ],

  // Tim mạch & Mỡ máu
  "I10": [
    {
      medicineId: "TH001",
      quantity: 30,
      dosage: "1 viên/ngày (uống vào buổi sáng cố định)",
    },
  ],
  "E78.0": [
    {
      medicineId: "TH002",
      quantity: 30,
      dosage: "1 viên/ngày (uống vào buổi tối trước khi đi ngủ)",
    },
  ],
  "I20.9": [
    {
      medicineId: "TH001",
      quantity: 30,
      dosage: "1 viên/ngày (uống sáng)",
    },
    {
      medicineId: "TH002",
      quantity: 30,
      dosage: "1 viên/ngày (uống tối)",
    },
  ],

  // Tiêu hóa / Nội tiết / Chuyển hóa
  "K29.7": [
    {
      medicineId: "TH003",
      quantity: 14,
      dosage: "1 viên/ngày (uống trước ăn sáng 30 phút)",
    },
    {
      medicineId: "TH004",
      quantity: 20,
      dosage: "Nhai 1 viên sau ăn khi có cảm giác đau rát",
    },
  ],
  "K21.9": [
    {
      medicineId: "TH003",
      quantity: 28,
      dosage: "1 viên/ngày (uống trước ăn sáng 30 phút)",
    },
    {
      medicineId: "TH004",
      quantity: 20,
      dosage: "Nhai 1 viên khi ợ chua hoặc đau tức ngực",
    },
  ],
  "K25.9": [
    {
      medicineId: "TH003",
      quantity: 28,
      dosage: "1 viên/ngày (uống trước ăn sáng 30 phút)",
    },
    {
      medicineId: "TH005",
      quantity: 28,
      dosage: "1 viên x 2 lần/ngày (phác đồ diệt khuẩn kèm theo)",
    },
  ],
  "E11.9": [
    {
      medicineId: "TH014",
      quantity: 60,
      dosage: "1 viên x 2 lần/ngày ngay sau bữa ăn sáng và tối",
    },
  ],
  "M10.9": [
    {
      medicineId: "TH015",
      quantity: 30,
      dosage: "1 viên/ngày sau bữa ăn chính",
    },
  ],

  // Nhi khoa
  "A09": [
    {
      medicineId: "TH012",
      quantity: 10,
      dosage: "Pha 1 gói trong 200ml nước sôi để nguội uống bù điện giải",
    },
    {
      medicineId: "TH013",
      quantity: 10,
      dosage: "1-2 ống/ngày trước hoặc sau ăn",
    },
  ],
  "R50.9": [
    {
      medicineId: "TH007",
      quantity: 10,
      dosage: "Pha 1 gói khi trẻ sốt >= 38.5°C, cách 4-6 giờ",
    },
    {
      medicineId: "TH012",
      quantity: 6,
      dosage: "Pha uống từng ngụm bù nước khi sốt",
    },
  ],
  "B34.9": [
    {
      medicineId: "TH007",
      quantity: 10,
      dosage: "Pha 1 gói khi trẻ sốt >= 38.5°C",
    },
  ],
  "J06.9": [
    {
      medicineId: "TH007",
      quantity: 10,
      dosage: "Pha 1 gói khi trẻ sốt >= 38.5°C",
    },
    {
      medicineId: "TH011",
      quantity: 10,
      dosage: "Pha 1 gói x 2 lần/ngày sau ăn giúp loãng đờm",
    },
  ],

  // Da liễu
  "L20.9": [
    {
      medicineId: "TH016",
      quantity: 1,
      dosage: "Bôi lớp mỏng lên vùng da tổn thương 1-2 lần/ngày",
    },
    {
      medicineId: "TH018",
      quantity: 1,
      dosage: "Thoa giữ ẩm và phục hồi da 2 lần/ngày",
    },
    {
      medicineId: "TH009",
      quantity: 10,
      dosage: "1 viên/ngày buổi tối giảm ngứa",
    },
  ],
  "L30.9": [
    {
      medicineId: "TH016",
      quantity: 1,
      dosage: "Bôi lớp mỏng vùng da dị ứng 1-2 lần/ngày",
    },
    {
      medicineId: "TH010",
      quantity: 10,
      dosage: "1 viên/ngày sau ăn",
    },
  ],
  "L50.9": [
    {
      medicineId: "TH009",
      quantity: 14,
      dosage: "1 viên/ngày buổi tối",
    },
    {
      medicineId: "TH018",
      quantity: 1,
      dosage: "Thoa làm dịu da 2 lần/ngày",
    },
  ],
  "B35.9": [
    {
      medicineId: "TH017",
      quantity: 1,
      dosage: "Bôi vùng da bị nấm 1-2 lần/ngày liên tục 2-4 tuần",
    },
  ],
};

/**
 * Trợ giúp lấy danh sách triệu chứng thường gặp theo chuyên khoa
 */
export function getSymptomsBySpecialty(specialtyId) {
  if (!specialtyId) return SPECIALTY_COMMON_SYMPTOMS.DEFAULT;
  const key = String(specialtyId).toUpperCase();
  if (key.includes("TIM")) return SPECIALTY_COMMON_SYMPTOMS.CK_TIM;
  if (key.includes("TAI") || key.includes("TMH") || key.includes("HOHAP"))
    return SPECIALTY_COMMON_SYMPTOMS.CK_TAI;
  if (key.includes("NHI")) return SPECIALTY_COMMON_SYMPTOMS.CK_NHI;
  if (key.includes("DAL") || key.includes("DA"))
    return SPECIALTY_COMMON_SYMPTOMS.CK_DAL;
  if (key.includes("NOI")) return SPECIALTY_COMMON_SYMPTOMS.CK_NOI;
  return SPECIALTY_COMMON_SYMPTOMS[key] || SPECIALTY_COMMON_SYMPTOMS.DEFAULT;
}

function escapeSymptomRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildSymptomRegex(symptom) {
  const clean = String(symptom || "").trim();
  if (!clean) return null;
  return new RegExp(
    `(^|[,;\\n]\\s*)${escapeSymptomRegex(clean)}(?=\\s*(?:$|[,;\\n]))`,
    "gi",
  );
}

export function isSymptomSelected(currentText, symptom) {
  if (!currentText || !symptom) return false;
  const regex = buildSymptomRegex(symptom);
  return regex ? regex.test(String(currentText)) : false;
}

export function toggleSymptomText(currentText, symptom) {
  const cleanSymp = String(symptom || "").trim();
  if (!cleanSymp) return String(currentText || "");

  const raw = String(currentText || "").trim();
  if (!raw) return cleanSymp;

  if (isSymptomSelected(raw, cleanSymp)) {
    const regex = buildSymptomRegex(cleanSymp);
    return raw
      .replace(regex, "")
      .replace(/\s*[,;]\s*(?:[,;]\s*)+/g, ", ")
      .replace(/^\s*[,;\n]+\s*|\s*[,;\n]+\s*$/g, "")
      .trim();
  }

  return `${raw.replace(/\s*[,;]+\s*$/, "")}, ${cleanSymp}`;
}
