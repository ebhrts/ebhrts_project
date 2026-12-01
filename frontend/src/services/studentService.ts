import type {
  AdmissionApplication,
  ApplicationStatus,
  DocumentVerificationStatus,
} from "../types/admission";
import type { StudentProfileData, StudentStatus } from "../types/student";
import { initialMockApplications } from "../data/mockApplications";
import { initialMockStudents } from "../data/mockStudents";

const APPS_STORAGE_KEY = "eduschool_admission_applications_v2";
const STUDENTS_STORAGE_KEY = "eduschool_admitted_students_v2";

class StudentService {
  private getStoredApplications(): AdmissionApplication[] {
    const raw = localStorage.getItem(APPS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(APPS_STORAGE_KEY, JSON.stringify(initialMockApplications));
      return initialMockApplications;
    }
    try {
      return JSON.parse(raw);
    } catch {
      return initialMockApplications;
    }
  }

  private saveApplications(apps: AdmissionApplication[]): void {
    localStorage.setItem(APPS_STORAGE_KEY, JSON.stringify(apps));
  }

  private getStoredStudents(): StudentProfileData[] {
    const raw = localStorage.getItem(STUDENTS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STUDENTS_STORAGE_KEY, JSON.stringify(initialMockStudents));
      return initialMockStudents;
    }
    try {
      return JSON.parse(raw);
    } catch {
      return initialMockStudents;
    }
  }

  private saveStudents(students: StudentProfileData[]): void {
    localStorage.setItem(STUDENTS_STORAGE_KEY, JSON.stringify(students));
  }

  // --- ADMISSIONS API (Mocked, ready for Spring Boot REST API) ---

  // GET /api/admissions
  async getAllApplications(): Promise<AdmissionApplication[]> {
    return this.getStoredApplications();
  }

  // GET /api/admissions/{id}
  async getApplicationById(id: string): Promise<AdmissionApplication | null> {
    const apps = this.getStoredApplications();
    return apps.find((a) => a.id === id || a.applicationNumber === id) || null;
  }

  // POST /api/admissions
  async createApplication(
    appData: Omit<AdmissionApplication, "id" | "applicationNumber" | "appliedDate">
  ): Promise<AdmissionApplication> {
    const apps = this.getStoredApplications();
    const count = apps.length + 417;
    const newApp: AdmissionApplication = {
      ...appData,
      id: `app-${Date.now()}`,
      applicationNumber: `SCH-2026-${count.toString().padStart(4, "0")}`,
      appliedDate: new Date().toISOString().split("T")[0],
    };

    const updated = [newApp, ...apps];
    this.saveApplications(updated);
    return newApp;
  }

  // PATCH /api/admissions/{id}/status
  async updateApplicationStatus(
    id: string,
    status: ApplicationStatus,
    remarks?: string
  ): Promise<AdmissionApplication> {
    const apps = this.getStoredApplications();
    const index = apps.findIndex((a) => a.id === id);
    if (index === -1) {
      throw new Error(`Application with ID ${id} not found.`);
    }

    const currentApp = apps[index];
    const updatedApp: AdmissionApplication = {
      ...currentApp,
      status,
      statusRemarks: remarks !== undefined ? remarks : currentApp.statusRemarks,
    };

    apps[index] = updatedApp;
    this.saveApplications(apps);

    // If status is changed to Approved, automatically enroll into Student Directory!
    if (status === "Approved") {
      await this.convertApplicationToStudent(updatedApp);
    }

    return updatedApp;
  }

  // PATCH /api/admissions/{appId}/documents/{docId}
  async updateDocumentStatus(
    appId: string,
    docId: string,
    docStatus: DocumentVerificationStatus,
    remarks?: string
  ): Promise<AdmissionApplication> {
    const apps = this.getStoredApplications();
    const index = apps.findIndex((a) => a.id === appId);
    if (index === -1) throw new Error("Application not found.");

    const app = apps[index];
    const docIndex = app.documents.findIndex((d) => d.id === docId);
    if (docIndex !== -1) {
      app.documents[docIndex].status = docStatus;
      if (remarks) app.documents[docIndex].remarks = remarks;
    }

    // Check if all uploaded documents are verified
    const allVerified = app.documents.length > 0 && app.documents.every((d) => d.status === "Verified");
    if (allVerified && app.status !== "Approved") {
      app.status = "Documents Verified";
    }

    apps[index] = app;
    this.saveApplications(apps);
    return app;
  }

  // Helper to enroll admitted student
  private async convertApplicationToStudent(app: AdmissionApplication): Promise<StudentProfileData> {
    const students = this.getStoredStudents();
    const existing = students.find((s) => s.applicationNumber === app.applicationNumber);
    if (existing) return existing;

    const classPrefix = app.courseSelection.gradeLevel ? app.courseSelection.gradeLevel.replace(/\s+/g, "") : "SCH";
    const newAdmissionNumber = `SCH-2026-${(students.length + 1).toString().padStart(4, "0")}`;
    const newStudent: StudentProfileData = {
      id: `stu-${Date.now()}`,
      admissionNumber: newAdmissionNumber,
      applicationNumber: app.applicationNumber,
      admissionDate: new Date().toISOString().split("T")[0],
      status: "Active",
      rollNumber: `${classPrefix}-A-${(students.length + 1).toString().padStart(2, "0")}`,
      personalInfo: app.personalInfo,
      parentInfo: app.parentInfo,
      previousEducation: app.previousEducation,
      courseSelection: app.courseSelection,
      documents: app.documents,
    };

    const updated = [newStudent, ...students];
    this.saveStudents(updated);
    return newStudent;
  }

  // --- STUDENTS API (Mocked, ready for Spring Boot REST API) ---

  // GET /api/students
  async getAllStudents(): Promise<StudentProfileData[]> {
    return this.getStoredStudents();
  }

  // GET /api/students/{id}
  async getStudentById(id: string): Promise<StudentProfileData | null> {
    const students = this.getStoredStudents();
    return students.find((s) => s.id === id || s.admissionNumber === id) || null;
  }

  // PUT /api/students/{id}
  async updateStudent(
    id: string,
    updates: Partial<StudentProfileData>
  ): Promise<StudentProfileData> {
    const students = this.getStoredStudents();
    const index = students.findIndex((s) => s.id === id || s.admissionNumber === id);
    if (index === -1) {
      throw new Error(`Student with ID ${id} not found.`);
    }

    const updated: StudentProfileData = {
      ...students[index],
      ...updates,
      personalInfo: {
        ...students[index].personalInfo,
        ...(updates.personalInfo || {}),
      },
      parentInfo: {
        ...students[index].parentInfo,
        ...(updates.parentInfo || {}),
      },
      courseSelection: {
        ...students[index].courseSelection,
        ...(updates.courseSelection || {}),
      },
    };

    students[index] = updated;
    this.saveStudents(students);
    return updated;
  }

  // PATCH /api/students/{id}/status
  async updateStudentStatus(id: string, status: StudentStatus): Promise<StudentProfileData> {
    return this.updateStudent(id, { status });
  }

  // Dashboard Statistics
  async getDashboardStats() {
    const apps = await this.getAllApplications();
    const students = await this.getAllStudents();

    return {
      totalApplications: apps.length,
      pendingApplications: apps.filter((a) => a.status === "Pending").length,
      underReviewApplications: apps.filter((a) => a.status === "Under Review").length,
      approvedAdmissions: apps.filter((a) => a.status === "Approved").length,
      rejectedApplications: apps.filter((a) => a.status === "Rejected").length,
      correctionRequired: apps.filter((a) => a.status === "Correction Required").length,
      totalAdmittedStudents: students.length,
      activeStudents: students.filter((s) => s.status === "Active").length,
    };
  }
}

export const studentService = new StudentService();
export default studentService;
