import React, { useEffect, useState, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Search,
  Filter,
  CheckCircle,
  XCircle,
  AlertTriangle,
  FileText,
  Eye,
  CheckCircle2,
  RotateCcw,
  Check,
  X,
} from "lucide-react";
import studentService from "../../services/studentService";
import type {
  AdmissionApplication,
  ApplicationStatus,
  DocumentVerificationStatus,
} from "../../types/admission";
import StatusBadge from "../../components/common/StatusBadge";
import Button from "../../components/common/Button";
import Modal from "../../components/common/Modal";

export const AdmissionManagement: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSearch = searchParams.get("search") || "";

  const [applications, setApplications] = useState<AdmissionApplication[]>([]);
  const [loading, setLoading] = useState(true);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [selectedClass, setSelectedClass] = useState<string>("ALL");
  const [selectedWing, setSelectedWing] = useState<string>("ALL");

  // Selected Application for Details Drawer / Modal
  const [selectedApp, setSelectedApp] = useState<AdmissionApplication | null>(null);

  // Modals
  const [actionType, setActionType] = useState<"APPROVE" | "REJECT" | "CORRECTION" | null>(null);
  const [actionRemarks, setActionRemarks] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const fetchApplications = async () => {
    try {
      const data = await studentService.getAllApplications();
      setApplications(data);
    } catch (err) {
      console.error("Failed to load applications:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, []);

  // Filter options derived from dataset
  const classOptions = useMemo(() => {
    const set = new Set(
      applications.map((a) => a.courseSelection.gradeLevel || a.courseSelection.course).filter(Boolean)
    );
    return Array.from(set);
  }, [applications]);

  const wingOptions = useMemo(() => {
    const set = new Set(
      applications.map((a) => a.courseSelection.academicWing || a.courseSelection.department).filter(Boolean)
    );
    return Array.from(set);
  }, [applications]);

  // Filtered applications
  const filteredApplications = useMemo(() => {
    return applications.filter((app) => {
      const q = searchQuery.toLowerCase().trim();
      const childName = `${app.personalInfo.firstName} ${app.personalInfo.lastName}`.toLowerCase();
      const parentName = `${app.parentInfo.fatherName} ${app.parentInfo.motherName}`.toLowerCase();
      const appNum = app.applicationNumber.toLowerCase();
      const email = app.personalInfo.email.toLowerCase();
      const phone = app.personalInfo.mobileNumber;

      const matchesSearch =
        !q ||
        childName.includes(q) ||
        parentName.includes(q) ||
        appNum.includes(q) ||
        email.includes(q) ||
        phone.includes(q);

      const targetClass = app.courseSelection.gradeLevel || app.courseSelection.course || "";
      const targetWing = app.courseSelection.academicWing || app.courseSelection.department || "";

      const matchesStatus = selectedStatus === "ALL" || app.status === selectedStatus;
      const matchesClass = selectedClass === "ALL" || targetClass === selectedClass;
      const matchesWing = selectedWing === "ALL" || targetWing === selectedWing;

      return matchesSearch && matchesStatus && matchesClass && matchesWing;
    });
  }, [applications, searchQuery, selectedStatus, selectedClass, selectedWing]);

  // Handle Document Verification Toggle
  const handleVerifyDocument = async (
    docId: string,
    newStatus: DocumentVerificationStatus,
    remarks?: string
  ) => {
    if (!selectedApp) return;
    try {
      const updated = await studentService.updateDocumentStatus(
        selectedApp.id,
        docId,
        newStatus,
        remarks
      );
      setSelectedApp(updated);
      setApplications((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      showToast(`Document marked as: ${newStatus}`);
    } catch (err) {
      console.error(err);
      showToast("Error updating document status");
    }
  };

  // Handle Application Action (Approve / Reject / Correction)
  const handleConfirmAction = async () => {
    if (!selectedApp || !actionType) return;
    setIsProcessing(true);

    try {
      let targetStatus: ApplicationStatus = "Pending";
      if (actionType === "APPROVE") targetStatus = "Approved";
      else if (actionType === "REJECT") targetStatus = "Rejected";
      else if (actionType === "CORRECTION") targetStatus = "Correction Required";

      const updated = await studentService.updateApplicationStatus(
        selectedApp.id,
        targetStatus,
        actionRemarks
      );

      setSelectedApp(updated);
      setApplications((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      showToast(`Application ${updated.applicationNumber} status changed to ${targetStatus}`);
      setActionType(null);
      setActionRemarks("");
    } catch (err) {
      console.error(err);
      showToast("Error processing action");
    } finally {
      setIsProcessing(false);
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleClearFilters = () => {
    setSearchQuery("");
    setSelectedStatus("ALL");
    setSelectedClass("ALL");
    setSelectedWing("ALL");
    setSearchParams({});
  };

  return (
    <div className="admission-management-page">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          style={{
            position: "fixed",
            bottom: "24px",
            right: "24px",
            background: "#0f172a",
            color: "#ffffff",
            padding: "12px 20px",
            borderRadius: "8px",
            boxShadow: "0 10px 25px rgba(0,0,0,0.2)",
            zIndex: 100,
            display: "flex",
            alignItems: "center",
            gap: "10px",
            fontSize: "13.5px",
          }}
        >
          <CheckCircle2 size={18} className="text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="page-heading" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "16px" }}>
        <div>
          <h1>School Admission Management</h1>
          <p>Review candidate applications, verify birth certificates & progress reports, grant admissions (Nursery to Class 10)</p>
        </div>
        <div style={{ display: "flex", gap: "10px" }}>
          <Button
            variant="secondary"
            size="sm"
            onClick={fetchApplications}
            leftIcon={<RotateCcw size={15} />}
          >
            Refresh List
          </Button>
        </div>
      </div>

      {/* Filters & Search Toolbar */}
      <div className="card mb-6" style={{ padding: "18px 22px" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "14px", alignItems: "center", justifyContent: "space-between" }}>
          {/* Search Box */}
          <div style={{ display: "flex", alignItems: "center", gap: "10px", background: "#f1f5f9", padding: "8px 14px", borderRadius: "8px", width: "100%", maxWidth: "340px" }}>
            <Search size={18} style={{ color: "#64748b" }} />
            <input
              type="text"
              placeholder="Search child name, parent, app #..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ border: "none", background: "transparent", outline: "none", width: "100%", fontSize: "13px" }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#94a3b8" }}
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Filter Dropdowns */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <Filter size={15} style={{ color: "#64748b" }} />
              <span style={{ fontSize: "12px", fontWeight: "600", color: "#64748b" }}>Status:</span>
              <select
                className="table-filter-select"
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
              >
                <option value="ALL">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Under Review">Under Review</option>
                <option value="Documents Verified">Documents Verified</option>
                <option value="Correction Required">Correction Required</option>
                <option value="Approved">Approved</option>
                <option value="Rejected">Rejected</option>
                <option value="Draft">Draft</option>
              </select>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <span style={{ fontSize: "12px", fontWeight: "600", color: "#64748b" }}>Class / Grade:</span>
              <select
                className="table-filter-select"
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
              >
                <option value="ALL">All Classes (Nursery - 10)</option>
                {classOptions.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <span style={{ fontSize: "12px", fontWeight: "600", color: "#64748b" }}>School Wing:</span>
              <select
                className="table-filter-select"
                value={selectedWing}
                onChange={(e) => setSelectedWing(e.target.value)}
              >
                <option value="ALL">All Wings</option>
                {wingOptions.map((w) => (
                  <option key={w} value={w}>{w}</option>
                ))}
              </select>
            </div>

            {(searchQuery || selectedStatus !== "ALL" || selectedClass !== "ALL" || selectedWing !== "ALL") && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClearFilters}
                style={{ fontSize: "12px", color: "#dc2626" }}
              >
                Clear Filters
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Applications Table */}
      <div className="table-card">
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>App Number</th>
                <th>Student (Child)</th>
                <th>Target Class & Wing</th>
                <th>Applied Date</th>
                <th>Category</th>
                <th>Documents</th>
                <th>Status</th>
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredApplications.map((app) => {
                const verifiedCount = app.documents.filter((d) => d.status === "Verified").length;
                const totalDocs = app.documents.length;
                const targetGrade = app.courseSelection.gradeLevel || app.courseSelection.course || "-";
                const targetWing = app.courseSelection.academicWing || app.courseSelection.department || "";

                return (
                  <tr key={app.id}>
                    <td style={{ fontWeight: "700", color: "#1e3a8a" }}>
                      {app.applicationNumber}
                    </td>
                    <td>
                      <div>
                        <strong>
                          {app.personalInfo.firstName} {app.personalInfo.lastName}
                        </strong>
                        <div style={{ fontSize: "11.5px", color: "#64748b", marginTop: "2px" }}>
                          DOB: {app.personalInfo.dateOfBirth} • Parent: {app.parentInfo.fatherName || app.parentInfo.motherName}
                        </div>
                      </div>
                    </td>
                    <td>
                      <div>
                        <span style={{ fontWeight: "700", color: "#0f172a" }}>{targetGrade}</span>
                        <div style={{ fontSize: "11.5px", color: "#64748b" }}>
                          {targetWing}
                        </div>
                      </div>
                    </td>
                    <td>{app.appliedDate}</td>
                    <td>
                      <span style={{ fontSize: "12px", background: "#f1f5f9", padding: "2px 8px", borderRadius: "4px" }}>
                        {app.courseSelection.admissionCategory || "General"}
                      </span>
                    </td>
                    <td>
                      <span style={{ fontSize: "12px", color: verifiedCount === totalDocs && totalDocs > 0 ? "#059669" : "#64748b", fontWeight: "600" }}>
                        {verifiedCount}/{totalDocs} Verified
                      </span>
                    </td>
                    <td>
                      <StatusBadge status={app.status} size="sm" />
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedApp(app)}
                        leftIcon={<Eye size={14} />}
                      >
                        View & Manage
                      </Button>
                    </td>
                  </tr>
                );
              })}

              {filteredApplications.length === 0 && !loading && (
                <tr>
                  <td colSpan={8} className="table-empty">
                    <p style={{ fontSize: "14px", fontWeight: "600", color: "#475569" }}>
                      No school applications match the specified criteria.
                    </p>
                    <p style={{ fontSize: "12.5px", color: "#94a3b8", marginTop: "4px" }}>
                      Try adjusting the search query or class filter.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="table-pagination">
          <span>Showing <strong>{filteredApplications.length}</strong> applications</span>
          <span style={{ color: "#94a3b8" }}>School Admission Management (K-10)</span>
        </div>
      </div>

      {/* Detail & Verification Modal */}
      {selectedApp && (
        <Modal
          isOpen={!!selectedApp}
          onClose={() => setSelectedApp(null)}
          title={`School Application Details - ${selectedApp.applicationNumber}`}
          maxWidth="xl"
          footer={
            <div style={{ display: "flex", justifyContent: "space-between", width: "100%", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span style={{ fontSize: "12px", color: "#64748b" }}>Current Status:</span>
                <StatusBadge status={selectedApp.status} size="sm" />
              </div>

              <div style={{ display: "flex", gap: "10px" }}>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setActionType("CORRECTION");
                    setActionRemarks(selectedApp.statusRemarks || "");
                  }}
                  leftIcon={<AlertTriangle size={15} />}
                  style={{ color: "#c2410c", borderColor: "#fed7aa" }}
                >
                  Request Correction
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    setActionType("REJECT");
                    setActionRemarks("");
                  }}
                  leftIcon={<XCircle size={15} />}
                >
                  Reject
                </Button>
                <Button
                  variant="success"
                  size="sm"
                  onClick={() => {
                    setActionType("APPROVE");
                    setActionRemarks("");
                  }}
                  leftIcon={<CheckCircle size={15} />}
                >
                  Approve School Admission
                </Button>
              </div>
            </div>
          }
        >
          <div style={{ maxHeight: "68vh", overflowY: "auto", paddingRight: "6px" }}>
            {/* Candidate Identity Header */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "18px",
                padding: "16px",
                background: "#f8fafc",
                borderRadius: "8px",
                border: "1px solid #e2e8f0",
                marginBottom: "20px",
              }}
            >
              {selectedApp.personalInfo.profilePhoto ? (
                <img
                  src={selectedApp.personalInfo.profilePhoto}
                  alt={selectedApp.personalInfo.firstName}
                  style={{ width: "64px", height: "64px", borderRadius: "50%", objectFit: "cover" }}
                />
              ) : (
                <div
                  style={{
                    width: "64px",
                    height: "64px",
                    borderRadius: "50%",
                    background: "#eff6ff",
                    color: "#1e3a8a",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: "700",
                    fontSize: "22px",
                  }}
                >
                  {selectedApp.personalInfo.firstName[0]}
                </div>
              )}
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <h3 style={{ fontSize: "18px", fontWeight: "700", color: "#0f172a" }}>
                    {selectedApp.personalInfo.firstName} {selectedApp.personalInfo.middleName} {selectedApp.personalInfo.lastName}
                  </h3>
                  <StatusBadge status={selectedApp.status} size="sm" />
                </div>
                <p style={{ fontSize: "13px", color: "#64748b", marginTop: "3px" }}>
                  Applying for <strong>{selectedApp.courseSelection.gradeLevel || selectedApp.courseSelection.course}</strong> • {selectedApp.courseSelection.academicWing || selectedApp.courseSelection.department} ({selectedApp.courseSelection.admissionYear})
                </p>
              </div>
            </div>

            {selectedApp.statusRemarks && (
              <div
                style={{
                  padding: "12px 16px",
                  background: "#fffbeb",
                  border: "1px solid #fde68a",
                  borderRadius: "6px",
                  marginBottom: "20px",
                  fontSize: "13px",
                  color: "#92400e",
                }}
              >
                <strong>Admin Remarks:</strong> {selectedApp.statusRemarks}
              </div>
            )}

            {/* Child & Parent Details */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "18px", marginBottom: "22px" }}>
              <div style={{ background: "#ffffff", padding: "16px", border: "1px solid #e2e8f0", borderRadius: "8px" }}>
                <h4 style={{ fontSize: "14px", fontWeight: "700", color: "#1e3a8a", marginBottom: "12px", borderBottom: "1px solid #f1f5f9", paddingBottom: "6px" }}>
                  Child's Personal & Contact Records
                </h4>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", fontSize: "12.5px" }}>
                  <div>
                    <span style={{ color: "#64748b" }}>Date of Birth:</span>
                    <p style={{ fontWeight: "600" }}>{selectedApp.personalInfo.dateOfBirth}</p>
                  </div>
                  <div>
                    <span style={{ color: "#64748b" }}>Gender & Blood Group:</span>
                    <p style={{ fontWeight: "600" }}>{selectedApp.personalInfo.gender || "-"} ({selectedApp.personalInfo.bloodGroup})</p>
                  </div>
                  <div>
                    <span style={{ color: "#64748b" }}>Parent Mobile:</span>
                    <p style={{ fontWeight: "600" }}>{selectedApp.personalInfo.mobileNumber}</p>
                  </div>
                  <div>
                    <span style={{ color: "#64748b" }}>Communication Email:</span>
                    <p style={{ fontWeight: "600" }}>{selectedApp.personalInfo.email || "N/A"}</p>
                  </div>
                  <div style={{ gridColumn: "span 2" }}>
                    <span style={{ color: "#64748b" }}>Residential Address:</span>
                    <p style={{ fontWeight: "600" }}>
                      {selectedApp.personalInfo.address}, {selectedApp.personalInfo.district}, {selectedApp.personalInfo.state} - {selectedApp.personalInfo.pinCode}
                    </p>
                  </div>
                </div>
              </div>

              <div style={{ background: "#ffffff", padding: "16px", border: "1px solid #e2e8f0", borderRadius: "8px" }}>
                <h4 style={{ fontSize: "14px", fontWeight: "700", color: "#1e3a8a", marginBottom: "12px", borderBottom: "1px solid #f1f5f9", paddingBottom: "6px" }}>
                  Parent & Guardian Details
                </h4>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", fontSize: "12.5px" }}>
                  <div>
                    <span style={{ color: "#64748b" }}>Father's Name:</span>
                    <p style={{ fontWeight: "600" }}>{selectedApp.parentInfo.fatherName}</p>
                  </div>
                  <div>
                    <span style={{ color: "#64748b" }}>Mother's Name:</span>
                    <p style={{ fontWeight: "600" }}>{selectedApp.parentInfo.motherName}</p>
                  </div>
                  <div>
                    <span style={{ color: "#64748b" }}>Parent Occupation:</span>
                    <p style={{ fontWeight: "600" }}>{selectedApp.parentInfo.occupation}</p>
                  </div>
                  <div>
                    <span style={{ color: "#64748b" }}>Emergency Phone:</span>
                    <p style={{ fontWeight: "600" }}>{selectedApp.parentInfo.parentPhone}</p>
                  </div>
                  <div style={{ gridColumn: "span 2" }}>
                    <span style={{ color: "#64748b" }}>Permanent Address:</span>
                    <p style={{ fontWeight: "600" }}>{selectedApp.parentInfo.parentAddress}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* School History */}
            <div style={{ background: "#ffffff", padding: "16px", border: "1px solid #e2e8f0", borderRadius: "8px", marginBottom: "22px" }}>
              <h4 style={{ fontSize: "14px", fontWeight: "700", color: "#1e3a8a", marginBottom: "12px", borderBottom: "1px solid #f1f5f9", paddingBottom: "6px" }}>
                Previous Schooling & Transfer Records
              </h4>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "12px", fontSize: "12.5px" }}>
                <div>
                  <span style={{ color: "#64748b" }}>Previous School:</span>
                  <p style={{ fontWeight: "600" }}>{selectedApp.previousEducation.previousSchool || selectedApp.previousEducation.previousInstitution || "Fresh Admission"}</p>
                </div>
                <div>
                  <span style={{ color: "#64748b" }}>Previous Class:</span>
                  <p style={{ fontWeight: "600" }}>{selectedApp.previousEducation.previousClass || selectedApp.previousEducation.previousQualification || "N/A"}</p>
                </div>
                <div>
                  <span style={{ color: "#64748b" }}>Curriculum / Board:</span>
                  <p style={{ fontWeight: "600" }}>{selectedApp.previousEducation.boardOrCurriculum || selectedApp.previousEducation.boardOrUniversity || "CBSE"}</p>
                </div>
                <div>
                  <span style={{ color: "#64748b" }}>TC No. / Student PEN:</span>
                  <p style={{ fontWeight: "600" }}>{selectedApp.previousEducation.transferCertificateNumber || selectedApp.previousEducation.hallTicketNumber || "N/A"}</p>
                </div>
                <div>
                  <span style={{ color: "#64748b" }}>Previous Grade / Marks:</span>
                  <p style={{ fontWeight: "700", color: "#059669", fontSize: "13.5px" }}>
                    {selectedApp.previousEducation.percentageOrGrade || selectedApp.previousEducation.percentageOrCgpa || "N/A"}
                  </p>
                </div>
                <div>
                  <span style={{ color: "#64748b" }}>Second Language:</span>
                  <p style={{ fontWeight: "600" }}>{selectedApp.courseSelection.secondLanguageOrElective || "General"}</p>
                </div>
              </div>
            </div>

            {/* Document Verification Section */}
            <div style={{ background: "#ffffff", padding: "16px", border: "1px solid #e2e8f0", borderRadius: "8px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px", borderBottom: "1px solid #f1f5f9", paddingBottom: "8px" }}>
                <h4 style={{ fontSize: "14px", fontWeight: "700", color: "#1e3a8a" }}>
                  School Certificates & Birth Record Verification
                </h4>
                <span style={{ fontSize: "12px", color: "#64748b" }}>
                  Verify Municipal Birth Certificate & School Leaving TC
                </span>
              </div>

              {selectedApp.documents.length === 0 ? (
                <p style={{ fontSize: "13px", color: "#94a3b8", textAlign: "center", padding: "20px" }}>
                  No documents uploaded for this application.
                </p>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  {selectedApp.documents.map((doc) => (
                    <div
                      key={doc.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "12px 14px",
                        background: "#f8fafc",
                        border: "1px solid #e2e8f0",
                        borderRadius: "6px",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                        <FileText size={20} style={{ color: "#1e3a8a" }} />
                        <div>
                          <p style={{ fontSize: "13px", fontWeight: "600", color: "#0f172a" }}>
                            {doc.title}
                          </p>
                          <span style={{ fontSize: "11px", color: "#64748b" }}>
                            {doc.fileName} • {doc.fileSize} • Uploaded on {doc.uploadedAt}
                          </span>
                          {doc.remarks && (
                            <p style={{ fontSize: "11px", color: "#b91c1c", marginTop: "2px" }}>
                              Remark: {doc.remarks}
                            </p>
                          )}
                        </div>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <StatusBadge status={doc.status} size="sm" />

                        <div style={{ display: "flex", gap: "6px" }}>
                          <button
                            type="button"
                            title="Mark as Verified"
                            onClick={() => handleVerifyDocument(doc.id, "Verified")}
                            style={{
                              background: doc.status === "Verified" ? "#059669" : "#ffffff",
                              color: doc.status === "Verified" ? "#ffffff" : "#059669",
                              border: "1px solid #059669",
                              borderRadius: "4px",
                              padding: "4px 8px",
                              cursor: "pointer",
                              display: "flex",
                              alignItems: "center",
                              gap: "4px",
                              fontSize: "11.5px",
                              fontWeight: "600",
                            }}
                          >
                            <Check size={13} />
                            Verified
                          </button>
                          <button
                            type="button"
                            title="Require Correction"
                            onClick={() => {
                              const reason = window.prompt("Enter issue remark for applicant:");
                              if (reason) {
                                handleVerifyDocument(doc.id, "Correction Required", reason);
                              }
                            }}
                            style={{
                              background: doc.status === "Correction Required" ? "#dc2626" : "#ffffff",
                              color: doc.status === "Correction Required" ? "#ffffff" : "#dc2626",
                              border: "1px solid #dc2626",
                              borderRadius: "4px",
                              padding: "4px 8px",
                              cursor: "pointer",
                              display: "flex",
                              alignItems: "center",
                              gap: "4px",
                              fontSize: "11.5px",
                              fontWeight: "600",
                            }}
                          >
                            <X size={13} />
                            Correction
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </Modal>
      )}

      {/* Action Dialog Confirmation (Approve / Reject / Correction) */}
      <Modal
        isOpen={!!actionType}
        onClose={() => setActionType(null)}
        title={
          actionType === "APPROVE"
            ? "Approve School Admission"
            : actionType === "REJECT"
            ? "Reject School Application"
            : "Request Document Correction"
        }
        maxWidth="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setActionType(null)}>
              Cancel
            </Button>
            <Button
              variant={actionType === "APPROVE" ? "success" : actionType === "REJECT" ? "danger" : "primary"}
              onClick={handleConfirmAction}
              isLoading={isProcessing}
            >
              {actionType === "APPROVE"
                ? "Confirm & Enroll in School"
                : actionType === "REJECT"
                ? "Confirm Rejection"
                : "Send Correction Notice"}
            </Button>
          </>
        }
      >
        <div>
          <p style={{ marginBottom: "14px", color: "#334155" }}>
            {actionType === "APPROVE" &&
              "Approving this application will generate an official School Admission Number and enroll the student into the active School Directory."}
            {actionType === "REJECT" &&
              "Please specify the official justification for rejecting this application."}
            {actionType === "CORRECTION" &&
              "Specify the missing certificates (e.g. birth certificate, TC, immunization) that the parent must re-upload."}
          </p>

          <div className="form-group">
            <label className="form-label">
              Official Remarks {actionType !== "APPROVE" && <span className="required-star">*</span>}
            </label>
            <textarea
              rows={3}
              className="form-textarea"
              placeholder={
                actionType === "APPROVE"
                  ? "Optional approval remarks or section assignment..."
                  : "State reason..."
              }
              value={actionRemarks}
              onChange={(e) => setActionRemarks(e.target.value)}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default AdmissionManagement;
