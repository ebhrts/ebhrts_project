export interface StudentHomeData {
  id?: number;
  firstName: string;
  lastName: string;
  dob: string;
  gender: string;
  father: string;
  mother: string;
  phone: string;
  address: string;
  idNumber: string;
  studentClass: string;
  classTeacherName: string;
  representativeRole?: string;
}

export interface UpdateStudentProfilePayload {
  firstName: string;
  lastName: string;
  phone: string;
  father: string;
  mother: string;
  dob: string;
  gender: string;
  address: string;
}

export interface Student {
  id?: number | string;
  firstName: string;
  lastName: string;
  fatherName: string;
  motherName: string;
  dateOfBirth: string;
  gender: "Male" | "Female" | "Other" | "";
  idCardNumber: number;
  phoneNumber: number;
  address: string;
  studentClass?: string;
  status?: string;
}

export type StudentStatus = "Active" | "Inactive" | "Graduated" | "Suspended";

export interface StudentDocument {
  id: string | number;
  title: string;
  fileName: string;
  fileSize: string;
  uploadedAt: string;
  status: string;
}

export interface StudentProfileData {
  id: string;
  admissionNumber: string;
  rollNumber: string;
  status: StudentStatus;
  admissionDate: string;
  personalInfo: {
    firstName: string;
    middleName?: string;
    lastName: string;
    dateOfBirth: string;
    gender: string;
    bloodGroup?: string;
    email: string;
    mobileNumber: string;
    address: string;
    district?: string;
    state?: string;
    pinCode?: string;
    profilePhoto?: string;
  };
  parentInfo: {
    fatherName: string;
    motherName: string;
    guardianName?: string;
    parentPhone: string;
    parentEmail?: string;
    occupation?: string;
    parentAddress?: string;
  };
  courseSelection: {
    classGrade?: string;
    gradeLevel?: string;
    course?: string;
    academicWing?: string;
    department?: string;
    sectionPreference?: string;
    secondLanguageOrElective?: string;
    admissionYear?: string;
    admissionCategory?: string;
    academicYear?: string;
  };
  previousEducation: {
    previousSchool?: string;
    previousInstitution?: string;
    previousClass?: string;
    previousQualification?: string;
    boardOrCurriculum?: string;
    boardOrUniversity?: string;
    passingYear?: string;
    transferCertificateNumber?: string;
    hallTicketNumber?: string;
    percentageOrGrade?: string;
    percentageOrCgpa?: string;
  };
  academicHistory?: {
    previousSchool: string;
    previousClass: string;
    percentageOrGrade: string;
  };
  documents: StudentDocument[];
}
