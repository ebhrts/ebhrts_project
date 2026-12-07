export interface AdmissionFormData {
  firstName: string;
  lastName: string;
  fatherName: string;
  motherName: string;
  dateOfBirth: string;
  gender: "Male" | "Female" | "Other" | "";
  idCardNumber: number;
  password: string;
  phoneNumber: number;
  address: string;
  studentClass: string;
}
