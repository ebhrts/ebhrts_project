import { jsPDF } from "jspdf";
import type { ReportCardData } from "../services/examService";

export function downloadReportCardPdf(
  data: ReportCardData,
  documentType: "Report Card" | "Digital Marksheet" = "Report Card"
): void {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  // Outer A4 border
  doc.setDrawColor(49, 87, 200);
  doc.setLineWidth(0.7);
  doc.rect(margin - 3, margin - 3, contentWidth + 6, pageHeight - (margin - 3) * 2);

  // Header Banner
  doc.setFillColor(23, 43, 77);
  doc.rect(margin, margin, contentWidth, 28, "F");

  // School emblem circle
  doc.setFillColor(49, 87, 200);
  doc.circle(margin + 14, margin + 14, 8, "F");
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(0.5);
  doc.circle(margin + 14, margin + 14, 7, "S");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("ES", margin + 14, margin + 15.5, { align: "center" });

  // School Name & Title
  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.text(data.schoolName || "EduSchool", margin + 28, margin + 12);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(219, 234, 254);
  doc.text(
    `Academic Session ${data.academicYear || "2026-2027"}  |  Official ${documentType}`,
    margin + 28,
    margin + 19
  );

  // Document badge on right
  doc.setFillColor(49, 87, 200);
  doc.roundedRect(pageWidth - margin - 42, margin + 8, 38, 11, 2, 2, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text(documentType.toUpperCase(), pageWidth - margin - 23, margin + 15, {
    align: "center",
  });

  // Student & Exam Info Grid
  let y = margin + 35;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.roundedRect(margin, y, contentWidth, 30, 2, 2, "FD");

  const col1X = margin + 5;
  const col2X = margin + contentWidth / 2 + 4;

  const drawField = (label: string, value: string, x: number, fy: number) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(label, x, fy);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text(value || "—", x + 34, fy);
  };

  drawField("Student Name:", data.studentName, col1X, y + 8);
  drawField("Roll Number:", data.rollNumber, col1X, y + 16);
  drawField("Class & Section:", `Class ${data.className} - ${data.section}`, col1X, y + 24);

  drawField("Examination:", data.examName, col2X, y + 8);
  drawField("Exam Date:", data.examDate || "—", col2X, y + 16);
  drawField(
    "Class Rank:",
    data.rank !== null && data.rank !== undefined ? `#${data.rank}` : "N/A",
    col2X,
    y + 24
  );

  // Subject-wise Marks Table
  y += 38;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(23, 43, 77);
  doc.text("Subject-Wise Academic Performance", margin, y);
  y += 4;

  const colWidths = [56, 26, 30, 28, 20, 22]; // sum = 182mm = contentWidth
  const headers = ["Subject", "Max Marks", "Obtained", "Percentage", "Grade", "Status"];

  // Table header
  doc.setFillColor(49, 87, 200);
  doc.rect(margin, y, contentWidth, 9, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);

  let cx = margin;
  headers.forEach((h, idx) => {
    const align = idx === 0 ? "left" : "center";
    const textX = idx === 0 ? cx + 3 : cx + colWidths[idx] / 2;
    doc.text(h, textX, y + 6, { align });
    cx += colWidths[idx];
  });
  y += 9;

  // Table rows
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  data.subjects.forEach((sub, index) => {
    if (index % 2 === 0) {
      doc.setFillColor(255, 255, 255);
    } else {
      doc.setFillColor(248, 250, 252);
    }
    doc.setDrawColor(226, 232, 240);
    doc.rect(margin, y, contentWidth, 8.5, "FD");

    cx = margin;
    const obtainedStr =
      sub.marksObtained !== null && sub.marksObtained !== undefined
        ? String(sub.marksObtained)
        : sub.status === "ABSENT"
        ? "AB"
        : "—";
    const pctStr =
      sub.percentage !== null && sub.percentage !== undefined
        ? `${Number(sub.percentage).toFixed(1)}%`
        : "—";

    const rowValues = [
      sub.subject,
      String(sub.maxMarks ?? "—"),
      obtainedStr,
      pctStr,
      sub.grade || "—",
      sub.status || "—",
    ];

    rowValues.forEach((val, idx) => {
      if (idx === 5) {
        if (val === "PASS") doc.setTextColor(21, 128, 61);
        else if (val === "FAIL" || val === "ABSENT") doc.setTextColor(185, 28, 28);
        else doc.setTextColor(100, 116, 139);
        doc.setFont("helvetica", "bold");
      } else {
        doc.setTextColor(30, 41, 59);
        doc.setFont("helvetica", idx === 0 || idx === 2 ? "bold" : "normal");
      }

      const align = idx === 0 ? "left" : "center";
      const textX = idx === 0 ? cx + 3 : cx + colWidths[idx] / 2;
      doc.text(val, textX, y + 5.8, { align });
      cx += colWidths[idx];
    });

    y += 8.5;
  });

  // Table Total Row
  doc.setFillColor(239, 246, 255);
  doc.setDrawColor(191, 219, 254);
  doc.rect(margin, y, contentWidth, 9.5, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(23, 43, 77);

  cx = margin;
  const totalValues = [
    "GRAND TOTAL",
    String(data.totalMaxMarks ?? 0),
    String(data.totalMarksObtained ?? 0),
    `${Number(data.overallPercentage ?? 0).toFixed(2)}%`,
    data.overallGrade || "—",
    data.resultStatus || "—",
  ];
  totalValues.forEach((val, idx) => {
    const align = idx === 0 ? "left" : "center";
    const textX = idx === 0 ? cx + 3 : cx + colWidths[idx] / 2;
    doc.text(val, textX, y + 6.3, { align });
    cx += colWidths[idx];
  });

  // Summary Cards Row
  y += 16;
  const cardWidth = (contentWidth - 9) / 4;
  const summaryItems = [
    {
      label: "TOTAL MARKS",
      value: `${data.totalMarksObtained ?? 0} / ${data.totalMaxMarks ?? 0}`,
    },
    {
      label: "PERCENTAGE",
      value: `${Number(data.overallPercentage ?? 0).toFixed(2)}%`,
    },
    { label: "OVERALL GRADE", value: data.overallGrade || "—" },
    {
      label: "RESULT STATUS",
      value: data.resultStatus || "—",
    },
  ];

  summaryItems.forEach((item, idx) => {
    const sx = margin + idx * (cardWidth + 3);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(sx, y, cardWidth, 18, 2, 2, "FD");

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(item.label, sx + cardWidth / 2, y + 6, { align: "center" });

    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    if (idx === 3) {
      if (item.value === "PASS") doc.setTextColor(21, 128, 61);
      else if (item.value === "FAIL" || item.value === "ABSENT") doc.setTextColor(185, 28, 28);
      else doc.setTextColor(23, 43, 77);
    } else {
      doc.setTextColor(23, 43, 77);
    }
    doc.text(item.value, sx + cardWidth / 2, y + 13.5, { align: "center" });
  });

  // Teacher Remarks
  y += 26;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, y, contentWidth, 20, 2, 2, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(23, 43, 77);
  doc.text("Teacher Remarks:", margin + 4, y + 6.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  const remarksText =
    data.teacherRemarks && data.teacherRemarks.trim()
      ? data.teacherRemarks
      : data.resultStatus === "PASS"
      ? "Consistent performance. Keep up the good work."
      : data.resultStatus === "ABSENT"
      ? "Student was absent during the examination."
      : "Needs focused improvement in weak subjects.";
  const splitRemarks = doc.splitTextToSize(remarksText, contentWidth - 8);
  doc.text(splitRemarks, margin + 4, y + 12.5);

  // Signatures & Footer
  const sigY = pageHeight - 36;
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.3);
  doc.line(margin + 6, sigY, margin + 56, sigY);
  doc.line(pageWidth - margin - 56, sigY, pageWidth - margin - 6, sigY);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text("Class Teacher Signature", margin + 31, sigY + 5, { align: "center" });
  doc.text("Principal Signature", pageWidth - margin - 31, sigY + 5, {
    align: "center",
  });

  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `Generated on ${new Date().toLocaleDateString()} | ${data.schoolName || "EduSchool"} Academic Portal`,
    pageWidth / 2,
    pageHeight - 18,
    { align: "center" }
  );

  const safeExam = (data.examName || "Exam").replace(/[^a-z0-9]+/gi, "_");
  const safeRoll = (data.rollNumber || String(data.studentId)).replace(/[^a-z0-9]+/gi, "_");
  const prefix = documentType === "Digital Marksheet" ? "Marksheet" : "Report_Card";
  doc.save(`${prefix}_${safeExam}_${safeRoll}.pdf`);
}
