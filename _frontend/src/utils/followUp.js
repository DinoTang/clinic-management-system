export const FOLLOW_UP_PRESETS = [
  { value: "", label: "Không hẹn" },
  { value: "1", label: "Sau 1 tuần", weeks: 1 },
  { value: "2", label: "Sau 2 tuần", weeks: 2 },
  { value: "3", label: "Sau 3 tuần", weeks: 3 },
  { value: "4", label: "Sau 4 tuần", weeks: 4 },
  { value: "8", label: "Sau 8 tuần", weeks: 8 },
  { value: "custom", label: "Chọn ngày khác" },
];

export const EMPTY_FOLLOW_UP = {
  preset: "",
  date: "",
  note: "",
};

const FOLLOW_UP_REGEX = /\[Hẹn tái khám:\s*([^\]]+)\]/i;
const FOLLOW_UP_REGEX_GLOBAL = /\n?\[Hẹn tái khám:\s*([^\]]+)\]/gi;

export function addWeeksToDate(baseDateStr, weeks) {
  if (!baseDateStr || !Number.isFinite(Number(weeks)) || Number(weeks) <= 0) {
    return "";
  }
  const parts = String(baseDateStr).split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return "";
  const [year, month, day] = parts;
  const d = new Date(year, month - 1, day + Number(weeks) * 7);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
}

export function formatViDate(isoDate) {
  if (!isoDate) return "";
  const parts = String(isoDate).trim().split("-");
  if (parts.length !== 3) return String(isoDate);
  const [y, m, d] = parts;
  return `${d.padStart(2, "0")}/${m.padStart(2, "0")}/${y}`;
}

export function viDateToIso(viDate) {
  if (!viDate) return "";
  const parts = String(viDate).trim().split("/");
  if (parts.length !== 3) return "";
  const [d, m, y] = parts;
  return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
}

export function buildFollowUpSummary(followUp) {
  if (!followUp || !followUp.date) return "";
  const displayDate = formatViDate(followUp.date);
  const presetItem = FOLLOW_UP_PRESETS.find((p) => p.value === followUp.preset);
  const weekPart =
    presetItem && presetItem.weeks ? ` (sau ${presetItem.weeks} tuần)` : "";
  const notePart =
    followUp.note && followUp.note.trim() ? ` - ${followUp.note.trim()}` : "";
  return `${displayDate}${weekPart}${notePart}`;
}

export function stripFollowUpTag(notes) {
  if (!notes) return "";
  return String(notes).replace(FOLLOW_UP_REGEX_GLOBAL, "").trim();
}

export function mergeNotesWithFollowUp(rawNotes, followUp) {
  const clean = stripFollowUpTag(rawNotes);
  const summary = buildFollowUpSummary(followUp);
  if (!summary) return clean;
  const tag = `[Hẹn tái khám: ${summary}]`;
  return clean ? `${clean}\n${tag}` : tag;
}

export function parseFollowUpFromNotes(notes) {
  const raw = notes ? String(notes) : "";
  const cleanNotes = stripFollowUpTag(raw);
  const match = raw.match(FOLLOW_UP_REGEX);
  if (!match || !match[1]) {
    return { cleanNotes, followUp: null };
  }

  const summary = match[1].trim();
  const dateMatch = summary.match(/(\d{2}\/\d{2}\/\d{4})/);
  const weeksMatch = summary.match(/\(sau\s+(\d+)\s+tuần\)/i);
  const noteSplit = summary.split(/\s+-\s+(.+)/);

  const displayDate = dateMatch ? dateMatch[1] : "";
  const isoDate = displayDate ? viDateToIso(displayDate) : "";
  const weeksNum = weeksMatch ? weeksMatch[1] : "";
  const knownPreset = ["1", "2", "3", "4", "8"].includes(weeksNum)
    ? weeksNum
    : isoDate
      ? "custom"
      : "";

  return {
    cleanNotes,
    followUp: {
      preset: knownPreset,
      date: isoDate,
      displayDate,
      weeksLabel: weeksNum ? `Sau ${weeksNum} tuần` : "",
      note: noteSplit[1] ? noteSplit[1].trim() : "",
      summary,
    },
  };
}
