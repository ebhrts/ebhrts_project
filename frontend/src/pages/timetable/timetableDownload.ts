import type {
  ClassTimetableResponse,
  PeriodTiming,
  TeacherPeriod,
  TeacherScheduleResponse,
} from "../../services/timetableApi";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const DEFAULT_PERIOD_TIMES: Record<number, { start: string; end: string }> = {
  1: { start: "09:00", end: "09:45" },
  2: { start: "09:45", end: "10:30" },
  3: { start: "10:30", end: "11:15" },
  4: { start: "11:30", end: "12:15" },
  5: { start: "12:15", end: "13:00" },
  6: { start: "13:45", end: "14:30" },
  7: { start: "14:30", end: "15:15" },
};

const DEFAULT_TIMINGS = [
  "9:00 - 9:45",
  "9:45 - 10:30",
  "10:30 - 11:15",
  "11:30 - 12:15",
  "12:15 - 1:00",
  "1:45 - 2:30",
  "2:30 - 3:15",
];

type RgbColor = readonly [number, number, number];

interface CellRun {
  text: string;
  bold?: boolean;
  fontSize?: number;
  color?: RgbColor;
}

interface PdfCell {
  runs: CellRun[];
  align?: "left" | "center";
  fill?: RgbColor;
}

interface PdfTableSpec {
  title: string;
  subtitle: string;
  metaItems: Array<{ label: string; value: string }>;
  columns: Array<{ header: string[]; width: number; align?: "left" | "center" }>;
  rows: PdfCell[][];
}

const COLOR_HEADING: RgbColor = [0.09, 0.145, 0.329];
const COLOR_MUTED: RgbColor = [0.392, 0.455, 0.545];
const COLOR_TEXT: RgbColor = [0.118, 0.161, 0.231];
const COLOR_INDIGO_DARK: RgbColor = [0.192, 0.18, 0.506];
const COLOR_INDIGO_LIGHT: RgbColor = [0.933, 0.949, 1];
const COLOR_INDIGO_ACCENT: RgbColor = [0.31, 0.275, 0.898];
const COLOR_ROW_ALT: RgbColor = [0.973, 0.98, 0.988];
const COLOR_WHITE: RgbColor = [1, 1, 1];
const COLOR_BORDER: RgbColor = [0.82, 0.855, 0.902];
const COLOR_LIGHT_GRAY: RgbColor = [0.58, 0.639, 0.722];

function formatTime12(hhmm: string | undefined): string {
  if (!hhmm || !hhmm.includes(":")) return hhmm || "";
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

function sanitizeFileSegment(value: string): string {
  return value.trim().replace(/[^a-zA-Z0-9_-]+/g, "_").replace(/^_+|_+$/g, "") || "Timetable";
}

function toAscii(value: string): string {
  return value
    .replace(/[\u2013\u2014\u2212]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2022/g, "|")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function escapePdfText(value: string): string {
  return toAscii(value)
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function estimateCharWidth(ch: string, fontSize: number, bold: boolean): number {
  const scale = bold ? 1.05 : 1;
  if (ch === " ") return 0.28 * fontSize * scale;
  if ("iIljft1.,:;|!'\"`".includes(ch)) return 0.3 * fontSize * scale;
  if ("r()-/\\[]".includes(ch)) return 0.36 * fontSize * scale;
  if ("mwMW@%".includes(ch)) return 0.82 * fontSize * scale;
  if (ch >= "A" && ch <= "Z") return 0.66 * fontSize * scale;
  return 0.54 * fontSize * scale;
}

function measureTextWidth(text: string, fontSize: number, bold: boolean): number {
  const clean = toAscii(text);
  let width = 0;
  for (let i = 0; i < clean.length; i++) {
    width += estimateCharWidth(clean[i], fontSize, bold);
  }
  return width;
}

function wrapText(text: string, maxWidth: number, fontSize: number, bold: boolean): string[] {
  const clean = toAscii(text);
  if (!clean) return [];
  const words = clean.split(" ");
  const lines: string[] = [];
  let current = "";

  const pushLongWord = (word: string) => {
    let chunk = "";
    for (let i = 0; i < word.length; i++) {
      const next = chunk + word[i];
      if (chunk && measureTextWidth(next, fontSize, bold) > maxWidth) {
        lines.push(chunk);
        chunk = word[i];
      } else {
        chunk = next;
      }
    }
    if (chunk) current = chunk;
  };

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (measureTextWidth(candidate, fontSize, bold) <= maxWidth) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
        current = "";
      }
      if (measureTextWidth(word, fontSize, bold) > maxWidth) {
        pushLongWord(word);
      } else {
        current = word;
      }
    }
  }
  if (current) lines.push(current);
  return lines;
}

function fmtNum(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(2);
}

function fmtColor(rgb: RgbColor): string {
  return `${fmtNum(rgb[0])} ${fmtNum(rgb[1])} ${fmtNum(rgb[2])}`;
}

/**
 * Renders a PdfTableSpec to a valid multi-page Landscape A4 PDF binary using built-in Helvetica fonts.
 */
function buildPdfDocument(spec: PdfTableSpec): Uint8Array {
  const pageWidth = 841.89;
  const pageHeight = 595.28;
  const margin = 32;
  const contentWidth = pageWidth - margin * 2;
  const padX = 5;
  const padY = 5;

  const pages: string[][] = [];
  let cmds: string[] = [];
  let cursorY = pageHeight - margin;

  const startNewPage = () => {
    if (cmds.length > 0) {
      pages.push(cmds);
    }
    cmds = [];
    cursorY = pageHeight - margin;
  };

  const drawText = (
    text: string,
    x: number,
    y: number,
    fontSize: number,
    bold: boolean,
    color: RgbColor
  ) => {
    const fontRef = bold ? "/F2" : "/F1";
    cmds.push(
      `BT ${fontRef} ${fmtNum(fontSize)} Tf ${fmtColor(color)} rg 1 0 0 1 ${fmtNum(x)} ${fmtNum(y)} Tm (${escapePdfText(text)}) Tj ET`
    );
  };

  const drawFilledRect = (x: number, y: number, w: number, h: number, fill: RgbColor) => {
    cmds.push(`${fmtColor(fill)} rg ${fmtNum(x)} ${fmtNum(y)} ${fmtNum(w)} ${fmtNum(h)} re f`);
  };

  const drawRectBorder = (x: number, y: number, w: number, h: number, stroke: RgbColor) => {
    cmds.push(`0.6 w ${fmtColor(stroke)} RG ${fmtNum(x)} ${fmtNum(y)} ${fmtNum(w)} ${fmtNum(h)} re S`);
  };

  // Title & Subtitle on page 1
  startNewPage();
  drawText(spec.title, margin, cursorY - 14, 15, true, COLOR_HEADING);
  cursorY -= 22;
  drawText(spec.subtitle, margin, cursorY - 9, 9.5, false, COLOR_MUTED);
  cursorY -= 18;

  // Meta bar
  if (spec.metaItems.length > 0) {
    const barHeight = 28;
    const barBottom = cursorY - barHeight;
    drawFilledRect(margin, barBottom, contentWidth, barHeight, COLOR_ROW_ALT);
    drawRectBorder(margin, barBottom, contentWidth, barHeight, COLOR_BORDER);
    drawFilledRect(margin, barBottom, 3, barHeight, COLOR_INDIGO_ACCENT);

    const colW = (contentWidth - 16) / spec.metaItems.length;
    spec.metaItems.forEach((item, idx) => {
      const ix = margin + 10 + idx * colW;
      drawText(`${item.label}:`, ix, barBottom + 16, 7.5, false, COLOR_MUTED);
      drawText(item.value || "-", ix, barBottom + 6, 8.5, true, COLOR_INDIGO_DARK);
    });
    cursorY = barBottom - 12;
  }

  // Compute wrapped header lines and height
  const headerFontSize = 8;
  const headerLineHeight = 10.5;
  const wrappedHeaders = spec.columns.map((col) => {
    const maxW = Math.max(20, col.width - padX * 2);
    const lines: string[] = [];
    col.header.forEach((hLine) => {
      lines.push(...wrapText(hLine, maxW, headerFontSize, true));
    });
    return lines;
  });
  const maxHeaderLines = Math.max(1, ...wrappedHeaders.map((l) => l.length));
  const headerHeight = maxHeaderLines * headerLineHeight + padY * 2;

  const drawTableHeader = () => {
    const rowBottom = cursorY - headerHeight;
    let colX = margin;
    spec.columns.forEach((col, colIdx) => {
      drawFilledRect(colX, rowBottom, col.width, headerHeight, COLOR_INDIGO_DARK);
      drawRectBorder(colX, rowBottom, col.width, headerHeight, COLOR_INDIGO_DARK);
      const lines = wrappedHeaders[colIdx];
      let textY = cursorY - padY - headerFontSize;
      lines.forEach((line) => {
        const align = col.align ?? "center";
        const lw = measureTextWidth(line, headerFontSize, true);
        const tx =
          align === "left"
            ? colX + padX
            : colX + Math.max(padX, (col.width - lw) / 2);
        drawText(line, tx, textY, headerFontSize, true, COLOR_WHITE);
        textY -= headerLineHeight;
      });
      colX += col.width;
    });
    cursorY = rowBottom;
  };

  drawTableHeader();

  // Render rows
  spec.rows.forEach((row, rowIdx) => {
    const preparedCells = row.map((cell, colIdx) => {
      const col = spec.columns[colIdx];
      const maxW = Math.max(20, col.width - padX * 2);
      const lines: Array<{ text: string; bold: boolean; fontSize: number; color: RgbColor }> = [];
      cell.runs.forEach((run) => {
        const fSize = run.fontSize ?? 7.8;
        const isBold = Boolean(run.bold);
        const color = run.color ?? COLOR_TEXT;
        const wrapped = wrapText(run.text, maxW, fSize, isBold);
        wrapped.forEach((wLine) => {
          lines.push({ text: wLine, bold: isBold, fontSize: fSize, color });
        });
      });
      return lines;
    });

    const cellHeights = preparedCells.map((lines) => {
      const contentH = lines.reduce((sum, l) => sum + l.fontSize + 2.5, 0);
      return Math.max(24, contentH + padY * 2);
    });
    const rowHeight = Math.max(...cellHeights);

    if (cursorY - rowHeight < margin) {
      startNewPage();
      drawTableHeader();
    }

    const rowBottom = cursorY - rowHeight;
    let colX = margin;
    const defaultFill = rowIdx % 2 === 1 ? COLOR_ROW_ALT : COLOR_WHITE;

    row.forEach((cell, colIdx) => {
      const col = spec.columns[colIdx];
      const fill = cell.fill ?? defaultFill;
      drawFilledRect(colX, rowBottom, col.width, rowHeight, fill);
      drawRectBorder(colX, rowBottom, col.width, rowHeight, COLOR_BORDER);

      const lines = preparedCells[colIdx];
      const align = cell.align ?? col.align ?? "center";
      let textY = cursorY - padY - (lines[0]?.fontSize ?? 7.8);
      lines.forEach((line, idx) => {
        if (idx > 0) {
          textY -= line.fontSize + 2.5;
        }
        const lw = measureTextWidth(line.text, line.fontSize, line.bold);
        const tx =
          align === "left"
            ? colX + padX
            : colX + Math.max(padX, (col.width - lw) / 2);
        drawText(line.text, tx, textY, line.fontSize, line.bold, line.color);
      });

      colX += col.width;
    });

    cursorY = rowBottom;
  });

  if (cmds.length > 0) {
    pages.push(cmds);
  }

  // Assemble PDF objects with exact ASCII byte offsets
  const objects: string[] = [];
  const addObject = (body: string): number => {
    objects.push(body);
    return objects.length;
  };

  const catalogObj = addObject(""); // 1
  const pagesObj = addObject(""); // 2
  const fontRegularObj = addObject("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"); // 3
  const fontBoldObj = addObject("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>"); // 4

  const pageObjNums: number[] = [];
  pages.forEach((pageCmds) => {
    const stream = pageCmds.join("\n");
    const contentObj = addObject(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
    const pageObj = addObject(
      `<< /Type /Page /Parent ${pagesObj} 0 R /MediaBox [0 0 ${fmtNum(pageWidth)} ${fmtNum(pageHeight)}] /Resources << /Font << /F1 ${fontRegularObj} 0 R /F2 ${fontBoldObj} 0 R >> >> /Contents ${contentObj} 0 R >>`
    );
    pageObjNums.push(pageObj);
  });

  objects[catalogObj - 1] = `<< /Type /Catalog /Pages ${pagesObj} 0 R >>`;
  objects[pagesObj - 1] = `<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(" ")}] /Count ${pageObjNums.length} >>`;

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  objects.forEach((objBody, idx) => {
    offsets.push(pdf.length);
    pdf += `${idx + 1} 0 obj\n${objBody}\nendobj\n`;
  });

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogObj} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  const bytes = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i++) {
    bytes[i] = pdf.charCodeAt(i) & 0xff;
  }
  return bytes;
}

function triggerPdfDownload(filename: string, pdfBytes: Uint8Array): void {
  const buffer = new ArrayBuffer(pdfBytes.byteLength);
  new Uint8Array(buffer).set(pdfBytes);
  const blob = new Blob([buffer], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function getPeriodTimeRange(
  periodNumber: number,
  startTime?: string,
  endTime?: string,
  fallbackTiming?: string
): { start: string; end: string; label: string } {
  const def = DEFAULT_PERIOD_TIMES[periodNumber];
  const start = formatTime12(startTime || def?.start);
  const end = formatTime12(endTime || def?.end);
  const label = start && end ? `${start} - ${end}` : fallbackTiming || "";
  return { start, end, label };
}

/**
 * Downloads a class timetable (Student or Admin class view) as a formatted PDF file.
 */
export function downloadClassTimetablePdf(
  timetable: ClassTimetableResponse,
  options?: {
    viewMode?: "weekly" | "daily";
    selectedDay?: string;
    periodTimings?: PeriodTiming[];
  }
): void {
  const viewMode = options?.viewMode ?? "weekly";
  const days = timetable.days || [];
  const timings = timetable.timings?.length ? timetable.timings : DEFAULT_TIMINGS;
  const periodTimings = options?.periodTimings;
  const totalWidth = 777.89;

  const metaItems = [
    { label: "Class", value: `Class ${timetable.className}` },
    { label: "Academic Year", value: timetable.academicYear || "-" },
    { label: "Short Break", value: timetable.shortBreak || "-" },
    { label: "Lunch Break", value: timetable.lunchBreak || "-" },
  ];

  if (viewMode === "daily" && options?.selectedDay) {
    const matched = days.find(
      (d) => d.day.toLowerCase() === options.selectedDay!.toLowerCase()
    );
    const periods = matched?.periods || [];
    const dayName = matched?.day || options.selectedDay;

    const spec: PdfTableSpec = {
      title: `Class ${timetable.className} - ${dayName} Timetable`,
      subtitle: `Daily Schedule | Academic Year ${timetable.academicYear || "-"}`,
      metaItems,
      columns: [
        { header: ["Day"], width: 100, align: "left" },
        { header: ["Period"], width: 90, align: "center" },
        { header: ["Start Time"], width: 100, align: "center" },
        { header: ["End Time"], width: 100, align: "center" },
        { header: ["Subject"], width: 195, align: "center" },
        { header: ["Teacher"], width: 192.89, align: "center" },
      ],
      rows: periods.map((period) => {
        const range = getPeriodTimeRange(
          period.periodNumber,
          period.startTime,
          period.endTime,
          period.timing
        );
        const subject = period.subject || "Free Period";
        const teacher =
          subject === "Free Period"
            ? "No Teacher"
            : period.effectiveTeacherName || "Unassigned";
        return [
          {
            runs: [{ text: dayName, bold: true, color: COLOR_INDIGO_DARK }],
            align: "left",
            fill: COLOR_INDIGO_LIGHT,
          },
          { runs: [{ text: `Period ${period.periodNumber}` }] },
          { runs: [{ text: range.start || "-" }] },
          { runs: [{ text: range.end || "-" }] },
          {
            runs: [
              {
                text: subject,
                bold: Boolean(period.subject),
                color: period.subject ? COLOR_TEXT : COLOR_LIGHT_GRAY,
              },
            ],
          },
          { runs: [{ text: teacher, color: COLOR_MUTED }] },
        ];
      }),
    };

    const filename = `Class_${sanitizeFileSegment(timetable.className)}_${sanitizeFileSegment(dayName)}_Timetable.pdf`;
    triggerPdfDownload(filename, buildPdfDocument(spec));
    return;
  }

  const periodColumns =
    periodTimings && periodTimings.length > 0
      ? periodTimings.map((pt) => [`Period ${pt.periodNumber}`, pt.timing])
      : timings.map((t, idx) => {
          const pNum = idx + 1;
          const range = getPeriodTimeRange(pNum, undefined, undefined, t);
          return [`Period ${pNum}`, range.label];
        });

  const dayColWidth = 72;
  const periodColWidth = (totalWidth - dayColWidth) / Math.max(1, periodColumns.length);

  const spec: PdfTableSpec = {
    title: `Class ${timetable.className} - Weekly Timetable`,
    subtitle: `Monday to Saturday | Academic Year ${timetable.academicYear || "-"}`,
    metaItems,
    columns: [
      { header: ["Day"], width: dayColWidth, align: "left" },
      ...periodColumns.map((hdr) => ({ header: hdr, width: periodColWidth, align: "center" as const })),
    ],
    rows: days.map((row) => [
      {
        runs: [{ text: row.day, bold: true, color: COLOR_INDIGO_DARK }],
        align: "left",
        fill: COLOR_INDIGO_LIGHT,
      },
      ...row.periods.map((period): PdfCell => {
        if (!period.subject) {
          return {
            runs: [{ text: "Free Period", fontSize: 7.5, color: COLOR_LIGHT_GRAY }],
          };
        }
        const teacher =
          period.subject === "Free Period"
            ? "No Teacher"
            : period.effectiveTeacherName || "Unassigned";
        const runs: CellRun[] = [
          { text: period.subject, bold: true, fontSize: 8, color: COLOR_TEXT },
          { text: teacher, fontSize: 7.2, color: COLOR_MUTED },
        ];
        if (period.startTime || period.endTime) {
          const range = getPeriodTimeRange(
            period.periodNumber,
            period.startTime,
            period.endTime,
            period.timing
          );
          if (range.label) {
            runs.push({ text: range.label, fontSize: 6.8, color: COLOR_MUTED });
          }
        }
        return { runs };
      }),
    ]),
  };

  const filename = `Class_${sanitizeFileSegment(timetable.className)}_Weekly_Timetable.pdf`;
  triggerPdfDownload(filename, buildPdfDocument(spec));
}

/**
 * Downloads a teacher timetable (Teacher view or Admin teacher inspector) as a formatted PDF file.
 */
export function downloadTeacherTimetablePdf(
  schedule: TeacherScheduleResponse,
  options?: {
    viewMode?: "weekly" | "daily" | "list";
    selectedDay?: string;
  }
): void {
  const viewMode = options?.viewMode ?? "weekly";
  const periods = schedule.periods || [];
  const timings = schedule.timings?.length ? schedule.timings : DEFAULT_TIMINGS;
  const teacherName = schedule.teacherName || "Teacher";
  const totalWidth = 777.89;

  const metaItems = [
    { label: "Teacher", value: teacherName },
    { label: "Academic Year", value: schedule.academicYear || "-" },
    { label: "Short Break", value: schedule.shortBreak || "-" },
    { label: "Lunch Break", value: schedule.lunchBreak || "-" },
  ];

  const buildTeacherPeriodRow = (item: TeacherPeriod): PdfCell[] => {
    const range = getPeriodTimeRange(
      item.periodNumber,
      item.startTime,
      item.endTime,
      item.timing
    );
    return [
      {
        runs: [{ text: item.dayOfWeek, bold: true, color: COLOR_INDIGO_DARK }],
        align: "left",
        fill: COLOR_INDIGO_LIGHT,
      },
      { runs: [{ text: `Period ${item.periodNumber}` }] },
      { runs: [{ text: range.start || item.timing || "-" }] },
      { runs: [{ text: range.end || "-" }] },
      { runs: [{ text: `Class ${item.className}`, bold: true }] },
      { runs: [{ text: item.subject, bold: true }] },
    ];
  };

  if (viewMode === "list" || (viewMode === "daily" && options?.selectedDay)) {
    const isDaily = viewMode === "daily" && Boolean(options?.selectedDay);
    const filtered = isDaily
      ? periods.filter(
          (item) => item.dayOfWeek.toLowerCase() === options!.selectedDay!.toLowerCase()
        )
      : periods;

    const spec: PdfTableSpec = {
      title: isDaily
        ? `${teacherName} - ${options!.selectedDay} Timetable`
        : `${teacherName} - Teaching Schedule`,
      subtitle: `Personal Teaching Schedule | Academic Year ${schedule.academicYear || "-"}`,
      metaItems,
      columns: [
        { header: ["Day"], width: 110, align: "left" },
        { header: ["Period"], width: 90, align: "center" },
        { header: ["Start Time"], width: 105, align: "center" },
        { header: ["End Time"], width: 105, align: "center" },
        { header: ["Class"], width: 110, align: "center" },
        { header: ["Subject"], width: 257.89, align: "center" },
      ],
      rows: filtered.map(buildTeacherPeriodRow),
    };

    const filename = isDaily
      ? `${sanitizeFileSegment(teacherName)}_${sanitizeFileSegment(options!.selectedDay!)}_Timetable.pdf`
      : `${sanitizeFileSegment(teacherName)}_Timetable.pdf`;
    triggerPdfDownload(filename, buildPdfDocument(spec));
    return;
  }

  const periodColWidth = 105;
  const dayColWidth = (totalWidth - periodColWidth) / DAYS.length;

  const spec: PdfTableSpec = {
    title: `${teacherName} - Weekly Timetable`,
    subtitle: `Personal Teaching Schedule | Monday to Saturday | Academic Year ${schedule.academicYear || "-"}`,
    metaItems,
    columns: [
      { header: ["Period / Time"], width: periodColWidth, align: "left" },
      ...DAYS.map((d) => ({ header: [d], width: dayColWidth, align: "center" as const })),
    ],
    rows: timings.map((time, idx) => {
      const periodNum = idx + 1;
      const range = getPeriodTimeRange(periodNum, undefined, undefined, time);
      return [
        {
          runs: [
            { text: `Period ${periodNum}`, bold: true, fontSize: 8, color: COLOR_INDIGO_DARK },
            ...(range.label ? [{ text: range.label, fontSize: 7, color: COLOR_INDIGO_DARK }] : []),
          ],
          align: "left",
          fill: COLOR_INDIGO_LIGHT,
        },
        ...DAYS.map((dayName): PdfCell => {
          const matching = periods.filter(
            (item) =>
              item.dayOfWeek.toLowerCase() === dayName.toLowerCase() &&
              item.periodNumber === periodNum
          );
          if (matching.length === 0) {
            return {
              runs: [{ text: "Free Period", fontSize: 7.5, color: COLOR_LIGHT_GRAY }],
            };
          }
          const runs: CellRun[] = [];
          matching.forEach((item) => {
            const slotRange = getPeriodTimeRange(
              item.periodNumber,
              item.startTime,
              item.endTime,
              item.timing
            );
            runs.push({ text: item.subject, bold: true, fontSize: 8, color: COLOR_INDIGO_DARK });
            runs.push({ text: `Class ${item.className}`, fontSize: 7.2, color: COLOR_TEXT });
            if (slotRange.label) {
              runs.push({ text: slotRange.label, fontSize: 6.8, color: COLOR_MUTED });
            }
          });
          return { runs, fill: COLOR_INDIGO_LIGHT };
        }),
      ];
    }),
  };

  const filename = `${sanitizeFileSegment(teacherName)}_Weekly_Timetable.pdf`;
  triggerPdfDownload(filename, buildPdfDocument(spec));
}
