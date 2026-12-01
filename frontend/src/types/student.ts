import type {
  PersonalInfo,
  ParentInfo,
  PreviousEducation,
  CourseSelection,
  UploadedDocument,
} from "./admission";

export type StudentStatus = "Active" | "Inactive" | "Graduated" | "Suspended";

export interface StudentProfileData {
  id: string;
  admissionNumber: string;
  applicationNumber: string;
  admissionDate: string;
  status: StudentStatus;
  rollNumber?: string;
  
  personalInfo: PersonalInfo;
  parentInfo: ParentInfo;
  previousEducation: PreviousEducation;
  courseSelection: CourseSelection;
  documents: UploadedDocument[];
}

export interface Student {
  id?: number | string;
  admissionNumber?: string;
  rollNumber?: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: string;
  email: string;
  phone: string;
  address: string;

  fatherName: string;
  motherName: string;
  parentPhone: string;

  previousSchool?: string;
  previousClass?: string;
  percentageOrGrade?: string;

  classGrade?: string;
  section?: string;
  admissionYear: number | string;

  applicationNumber?: string;
  applicationStatus?: string;
  status?: StudentStatus;
  documents?: File[] | UploadedDocument[];
}
