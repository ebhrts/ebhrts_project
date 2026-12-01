export type ApplicationStatus =
  | "Draft"
  | "Pending"
  | "Under Review"
  | "Documents Verified"
  | "Approved"
  | "Rejected"
  | "Correction Required";

export type DocumentType =
  | "STUDENT_PHOTO"
  | "BIRTH_CERTIFICATE"
  | "PREVIOUS_REPORT_CARD"
  | "TRANSFER_CERTIFICATE"
  | "AADHAAR_CARD"
  | "CASTE_CERTIFICATE"
  | "IMMUNIZATION_RECORD"
  | "OTHER";

export type DocumentVerificationStatus =
  | "Pending"
  | "Verified"
  | "Correction Required";

export interface UploadedDocument {
  id: string;
  type: DocumentType;
  title: string;
  fileName: string;
  fileSize: string;
  fileUrl?: string;
  uploadedAt: string;
  status: DocumentVerificationStatus;
  remarks?: string;
  file?: File;
}

export interface PersonalInfo {
  firstName: string;
  middleName?: string;
  lastName: string;
  dateOfBirth: string;
  gender: "Male" | "Female" | "Other" | "";
  bloodGroup: string;
  email: string;
  mobileNumber: string;
  address: string;
  state: string;
  district: string;
  pinCode: string;
  aadhaarNumber?: string;
  motherTongue?: string;
  profilePhoto?: string;
}

export interface ParentInfo {
  fatherName: string;
  motherName: string;
  guardianName?: string;
  parentPhone: string;
  parentEmail?: string;
  occupation: string;
  annualIncome?: string;
  parentAddress: string;
}

export interface PreviousEducation {
  previousSchool: string;
  previousClass: string;
  boardOrCurriculum: string;
  passingYear: string;
  transferCertificateNumber: string;
  percentageOrGrade: string;

  // Backwards-compatible aliases
  previousQualification?: string;
  previousInstitution?: string;
  boardOrUniversity?: string;
  hallTicketNumber?: string;
  percentageOrCgpa?: string;
}

export interface CourseSelection {
  admissionYear: string;
  gradeLevel: string; // e.g. "Nursery", "LKG", "UKG", "Class 1" to "Class 10"
  academicWing: string; // "Pre-Primary", "Primary (1-5)", "Middle School (6-8)", "Secondary (9-10)"
  secondLanguageOrElective?: string; // "Hindi", "Sanskrit", "Telugu", "French", "Computer Applications"
  sectionPreference?: string; // "Section A", "Section B", "Any"
  admissionCategory: "General" | "OBC" | "SC" | "ST" | "EWS / RTE" | "Sibling Quota" | "Staff Child" | "";

  // Backwards-compatible aliases
  course?: string;
  department?: string;
  specialization?: string;
  yearOfStudy?: string;
}

export interface AdmissionApplication {
  id: string;
  applicationNumber: string;
  appliedDate: string;
  status: ApplicationStatus;
  statusRemarks?: string;
  
  personalInfo: PersonalInfo;
  parentInfo: ParentInfo;
  previousEducation: PreviousEducation;
  courseSelection: CourseSelection;
  documents: UploadedDocument[];
}
