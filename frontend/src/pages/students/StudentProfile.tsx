import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Edit,
  Award,
  BookOpen,
  FileText,
  UserCheck,
  Save,
  CheckCircle2,
  AlertCircle,
  FileCheck,
} from "lucide-react";
import { getAdmissionById } from "../../services/admin";
import type { StudentProfileData, StudentStatus } from "../../types/student";
import StatusBadge from "../../components/common/StatusBadge";
import Button from "../../components/common/Button";
import Modal from "../../components/common/Modal";
import Input from "../../components/common/Input";
import Select from "../../components/common/Select";

export const StudentProfile: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [student, setStudent] = useState<StudentProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"ACADEMIC" | "PERSONAL" | "PARENT" | "DOCUMENTS">("ACADEMIC");

  // Edit Modal State (permitted info: email, mobile, address, parent phone, status)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editFormData, setEditFormData] = useState({
    email: "",
    mobileNumber: "",
    address: "",
    parentPhone: "",
    sectionPreference: "Section A",
    status: "Active" as StudentStatus,
  });
  const [isSaving, setIsSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const loadStudent = async () => {
      if (!id) return;
      try {
        const raw = await getAdmissionById(id);
        if (raw) {
          const mapped: StudentProfileData = {
            id: String(raw.id),
            admissionNumber: String(raw.idCardNumber || raw.id),
            rollNumber: String(raw.idCardNumber || ""),
            status: "Active",
            admissionDate: "",
            personalInfo: {
              firstName: raw.firstName || "",
              lastName: raw.lastName || "",
              dateOfBirth: raw.dateOfBirth || "",
              gender: raw.gender || "",
              email: "",
              mobileNumber: raw.phoneNumber || "",
              address: raw.address || "",
            },
            parentInfo: {
              fatherName: raw.fatherName || "",
              motherName: raw.motherName || "",
              parentPhone: raw.phoneNumber || "",
            },
            courseSelection: {
              classGrade: "",
              sectionPreference: "Section A",
              academicYear: "",
            },
            academicHistory: {
              previousSchool: "—",
              previousClass: "—",
              percentageOrGrade: "—",
            },
            documents: {},
          } as StudentProfileData;

          setStudent(mapped);
          setEditFormData({
            email: mapped.personalInfo.email,
            mobileNumber: mapped.personalInfo.mobileNumber,
            address: mapped.personalInfo.address,
            parentPhone: mapped.parentInfo.parentPhone,
            sectionPreference: mapped.courseSelection.sectionPreference || "Section A",
            status: mapped.status,
          });
        }
      } catch (err) {
        console.error("Failed to load student:", err);
      } finally {
        setLoading(false);
      }
    };

    loadStudent();
  }, [id]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleSavePermittedInfo = async () => {
    if (!student) return;
    setIsSaving(true);
    try {
      const updated: StudentProfileData = {
        ...student,
        status: editFormData.status,
        personalInfo: {
          ...student.personalInfo,
          email: editFormData.email,
          mobileNumber: editFormData.mobileNumber,
          address: editFormData.address,
        },
        parentInfo: {
          ...student.parentInfo,
          parentPhone: editFormData.parentPhone,
        },
        courseSelection: {
          ...student.courseSelection,
          sectionPreference: editFormData.sectionPreference,
        },
      };

      setStudent(updated);
      setIsEditModalOpen(false);
      showToast("Student profile updated successfully!");
    } catch (err) {
      console.error(err);
      showToast("Failed to update student profile.");
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: "center", padding: "60px 20px" }}>
        <p style={{ color: "#64748b" }}>Loading student profile details...</p>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="card" style={{ padding: "40px", textAlign: "center" }}>
        <AlertCircle size={44} style={{ color: "#dc2626", margin: "0 auto 12px" }} />
        <h2 style={{ fontSize: "18px", color: "#0f172a", marginBottom: "8px" }}>
          School Student Record Not Found
        </h2>
        <p style={{ color: "#64748b", marginBottom: "20px" }}>
          No student record was found with ID: <code>{id}</code>.
        </p>
        <Button variant="primary" onClick={() => navigate("/admin/students")}>
          Back to Student Directory
        </Button>
      </div>
    );
  }

  const currentGrade = student.courseSelection.gradeLevel || student.courseSelection.course || "-";
  const currentWing = student.courseSelection.academicWing || student.courseSelection.department || "";

  return (
    <div className="student-profile-page">
      {/* Toast */}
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

      {/* Back Button */}
      <div style={{ marginBottom: "16px" }}>
        <button
          type="button"
          onClick={() => navigate("/admin/students")}
          style={{
            background: "none",
            border: "none",
            color: "#2563eb",
            fontSize: "13px",
            fontWeight: "600",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <ArrowLeft size={16} /> Back to Student Directory
        </button>
      </div>

      {/* Profile Hero Card */}
      <div className="profile-hero">
        <div className="profile-identity-wrapper">
          {student.personalInfo.profilePhoto ? (
            <img
              src={student.personalInfo.profilePhoto}
              alt={student.personalInfo.firstName}
              className="profile-avatar-large"
            />
          ) : (
            <div className="profile-avatar-fallback">
              {student.personalInfo.firstName[0]}
            </div>
          )}

          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <h1 className="profile-name">
                {student.personalInfo.firstName} {student.personalInfo.middleName} {student.personalInfo.lastName}
              </h1>
              <StatusBadge status={student.status} size="md" />
            </div>

            <div className="profile-tags">
              <span style={{ fontWeight: "700", color: "#1e3a8a", fontSize: "14px" }}>
                Class: {currentGrade}
              </span>
              <span style={{ color: "#94a3b8" }}>•</span>
              <span style={{ fontSize: "13px", color: "#64748b" }}>
                Roll No: {student.rollNumber || "Assigned by Class Teacher"}
              </span>
              <span style={{ color: "#94a3b8" }}>•</span>
              <span style={{ fontSize: "13px", color: "#64748b" }}>
                Adm No: {student.admissionNumber}
              </span>
              <span style={{ color: "#94a3b8" }}>•</span>
              <span style={{ fontSize: "13px", color: "#64748b" }}>
                Enrolled: {student.admissionDate}
              </span>
            </div>
          </div>
        </div>

        <div>
          <Button
            variant="outline"
            size="md"
            onClick={() => setIsEditModalOpen(true)}
            leftIcon={<Edit size={16} />}
          >
            Edit Permitted Info
          </Button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="tab-nav-bar">
        <button
          type="button"
          className={`tab-nav-btn ${activeTab === "ACADEMIC" ? "active" : ""}`}
          onClick={() => setActiveTab("ACADEMIC")}
        >
          <BookOpen size={16} /> Academic Class & Wing
        </button>
        <button
          type="button"
          className={`tab-nav-btn ${activeTab === "PERSONAL" ? "active" : ""}`}
          onClick={() => setActiveTab("PERSONAL")}
        >
          <UserCheck size={16} /> Child Personal Details
        </button>
        <button
          type="button"
          className={`tab-nav-btn ${activeTab === "PARENT" ? "active" : ""}`}
          onClick={() => setActiveTab("PARENT")}
        >
          <Award size={16} /> Parent & Guardian Records
        </button>
        <button
          type="button"
          className={`tab-nav-btn ${activeTab === "DOCUMENTS" ? "active" : ""}`}
          onClick={() => setActiveTab("DOCUMENTS")}
        >
          <FileText size={16} /> Birth Certificate & Documents ({student.documents.length})
        </button>
      </div>

      {/* TAB CONTENT: Academic */}
      {activeTab === "ACADEMIC" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "20px" }}>
          <div className="card" style={{ padding: "24px" }}>
            <h3 style={{ fontSize: "15px", fontWeight: "700", color: "#1e3a8a", marginBottom: "16px" }}>
              Current School Class & Section
            </h3>
            <div className="detail-grid">
              <div className="detail-item">
                <span className="detail-label">Admission Number</span>
                <span className="detail-value" style={{ fontWeight: "700", color: "#1e3a8a" }}>
                  {student.admissionNumber}
                </span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Enrolled Class / Grade</span>
                <span className="detail-value" style={{ fontWeight: "700" }}>{currentGrade}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">School Wing</span>
                <span className="detail-value">{currentWing}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Class Section</span>
                <span className="detail-value">{student.courseSelection.sectionPreference || "Section A"}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Second Language / Elective</span>
                <span className="detail-value">{student.courseSelection.secondLanguageOrElective || "General / Hindi"}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Academic Session</span>
                <span className="detail-value">{student.courseSelection.admissionYear}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Admission Category</span>
                <span className="detail-value">{student.courseSelection.admissionCategory || "General"}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Student Status</span>
                <span className="detail-value">
                  <StatusBadge status={student.status} size="sm" />
                </span>
              </div>
            </div>
          </div>

          <div className="card" style={{ padding: "24px" }}>
            <h3 style={{ fontSize: "15px", fontWeight: "700", color: "#1e3a8a", marginBottom: "16px" }}>
              Prior Schooling & Transfer Records
            </h3>
            <div className="detail-grid">
              <div className="detail-item">
                <span className="detail-label">Previous School Attended</span>
                <span className="detail-value">{student.previousEducation.previousSchool || student.previousEducation.previousInstitution || "First Time School Entry"}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Previous Class Completed</span>
                <span className="detail-value">{student.previousEducation.previousClass || student.previousEducation.previousQualification || "N/A"}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Curriculum / Board</span>
                <span className="detail-value">{student.previousEducation.boardOrCurriculum || student.previousEducation.boardOrUniversity || "CBSE"}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Passing Year</span>
                <span className="detail-value">{student.previousEducation.passingYear || "2024"}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Transfer Certificate (TC) No.</span>
                <span className="detail-value">{student.previousEducation.transferCertificateNumber || student.previousEducation.hallTicketNumber || "N/A"}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Performance Grade / Marks</span>
                <span className="detail-value" style={{ fontWeight: "700", color: "#059669" }}>
                  {student.previousEducation.percentageOrGrade || student.previousEducation.percentageOrCgpa || "A Grade"}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT: Personal */}
      {activeTab === "PERSONAL" && (
        <div className="card" style={{ padding: "24px" }}>
          <h3 style={{ fontSize: "15px", fontWeight: "700", color: "#1e3a8a", marginBottom: "16px" }}>
            Child's Personal Identification & Family Contact
          </h3>
          <div className="detail-grid">
            <div className="detail-item">
              <span className="detail-label">Full Name</span>
              <span className="detail-value">
                {student.personalInfo.firstName} {student.personalInfo.middleName} {student.personalInfo.lastName}
              </span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Date of Birth</span>
              <span className="detail-value">{student.personalInfo.dateOfBirth}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Gender</span>
              <span className="detail-value">{student.personalInfo.gender}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Blood Group</span>
              <span className="detail-value">{student.personalInfo.bloodGroup}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Parent Communication Email</span>
              <span className="detail-value">{student.personalInfo.email || "N/A"}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Primary Mobile Number</span>
              <span className="detail-value">{student.personalInfo.mobileNumber}</span>
            </div>
            <div className="detail-item" style={{ gridColumn: "span 2" }}>
              <span className="detail-label">Residential Home Address</span>
              <span className="detail-value">
                {student.personalInfo.address}, {student.personalInfo.district},{" "}
                {student.personalInfo.state} - {student.personalInfo.pinCode}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT: Parent */}
      {activeTab === "PARENT" && (
        <div className="card" style={{ padding: "24px" }}>
          <h3 style={{ fontSize: "15px", fontWeight: "700", color: "#1e3a8a", marginBottom: "16px" }}>
            Parent & Guardian Information
          </h3>
          <div className="detail-grid">
            <div className="detail-item">
              <span className="detail-label">Father's Full Name</span>
              <span className="detail-value">{student.parentInfo.fatherName}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Mother's Full Name</span>
              <span className="detail-value">{student.parentInfo.motherName}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Guardian Name</span>
              <span className="detail-value">{student.parentInfo.guardianName || "N/A"}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Parent Contact Number</span>
              <span className="detail-value">{student.parentInfo.parentPhone}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Parent Email Address</span>
              <span className="detail-value">{student.parentInfo.parentEmail || "N/A"}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Parent Occupation</span>
              <span className="detail-value">{student.parentInfo.occupation}</span>
            </div>
            <div className="detail-item" style={{ gridColumn: "span 2" }}>
              <span className="detail-label">Permanent Address</span>
              <span className="detail-value">{student.parentInfo.parentAddress}</span>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT: Documents */}
      {activeTab === "DOCUMENTS" && (
        <div className="card" style={{ padding: "24px" }}>
          <h3 style={{ fontSize: "15px", fontWeight: "700", color: "#1e3a8a", marginBottom: "16px" }}>
            School Verification Documents & Birth Certificate
          </h3>
          {student.documents.length === 0 ? (
            <p style={{ color: "#94a3b8", textAlign: "center", padding: "24px" }}>
              No document scans uploaded for this student record.
            </p>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "16px" }}>
              {student.documents.map((doc) => (
                <div
                  key={doc.id}
                  style={{
                    border: "1px solid #e2e8f0",
                    borderRadius: "8px",
                    padding: "16px",
                    background: "#f8fafc",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "flex-start", gap: "12px", marginBottom: "12px" }}>
                    <div
                      style={{
                        padding: "8px",
                        background: "#eff6ff",
                        borderRadius: "6px",
                        color: "#1e3a8a",
                      }}
                    >
                      <FileCheck size={20} />
                    </div>
                    <div>
                      <h4 style={{ fontSize: "13.5px", fontWeight: "600", color: "#0f172a" }}>
                        {doc.title}
                      </h4>
                      <p style={{ fontSize: "11.5px", color: "#64748b" }}>
                        {doc.fileName} ({doc.fileSize})
                      </p>
                      <p style={{ fontSize: "11px", color: "#94a3b8", marginTop: "2px" }}>
                        Uploaded: {doc.uploadedAt}
                      </p>
                    </div>
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid #e2e8f0", paddingTop: "10px" }}>
                    <StatusBadge status={doc.status} size="sm" />
                    <button
                      type="button"
                      style={{
                        background: "none",
                        border: "none",
                        color: "#2563eb",
                        fontSize: "12px",
                        fontWeight: "600",
                        cursor: "pointer",
                      }}
                      onClick={() => alert(`Previewing document: ${doc.fileName}`)}
                    >
                      Preview Document
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Edit Permitted Info Modal */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title="Edit Permitted Student Information"
        maxWidth="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setIsEditModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleSavePermittedInfo}
              isLoading={isSaving}
              leftIcon={<Save size={15} />}
            >
              Save Changes
            </Button>
          </>
        }
      >
        <div>
          <p style={{ fontSize: "12.5px", color: "#64748b", marginBottom: "16px" }}>
            School policy allows updating child/parent contact details, home address, assigned section,
            and enrollment status. Class promotions are executed via the school registrar.
          </p>

          <Input
            label="Parent Contact Email"
            type="email"
            required
            value={editFormData.email}
            onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
          />

          <Input
            label="Parent Mobile Number"
            type="tel"
            required
            value={editFormData.mobileNumber}
            onChange={(e) => setEditFormData({ ...editFormData, mobileNumber: e.target.value })}
          />

          <Input
            label="Residential Address"
            required
            value={editFormData.address}
            onChange={(e) => setEditFormData({ ...editFormData, address: e.target.value })}
          />

          <Input
            label="Emergency Contact Phone"
            type="tel"
            required
            value={editFormData.parentPhone}
            onChange={(e) => setEditFormData({ ...editFormData, parentPhone: e.target.value })}
          />

          <Select
            label="Class Section"
            value={editFormData.sectionPreference}
            onChange={(e) => setEditFormData({ ...editFormData, sectionPreference: e.target.value })}
            options={["Section A", "Section B", "Section C", "Section D"]}
          />

          <Select
            label="School Enrollment Status"
            required
            value={editFormData.status}
            onChange={(e) =>
              setEditFormData({ ...editFormData, status: e.target.value as StudentStatus })
            }
            options={["Active", "Inactive", "Graduated", "Suspended"]}
          />
        </div>
      </Modal>
    </div>
  );
};

export default StudentProfile;
