import React, { useState } from "react";
import { getStudentMarksheet } from "../../services/examService";
import { downloadReportCardPdf } from "../../utils/reportCardPdf";

interface MarksheetDownloadProps {
  examName: string;
}

const MarksheetDownload: React.FC<MarksheetDownloadProps> = ({ examName }) => {
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");

  const handleDownload = async () => {
    if (!examName) return;
    try {
      setDownloading(true);
      setError("");
      const data = await getStudentMarksheet(examName);
      downloadReportCardPdf(data, "Digital Marksheet");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to download marksheet PDF"
      );
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "6px" }}>
      <button
        type="button"
        className="exam-add-btn"
        onClick={handleDownload}
        disabled={downloading || !examName}
      >
        {downloading ? "Generating PDF..." : "Download Marksheet PDF"}
      </button>
      {error && (
        <span style={{ color: "#d14343", fontSize: "12px", fontWeight: 500 }}>
          {error}
        </span>
      )}
    </div>
  );
};

export default MarksheetDownload;
