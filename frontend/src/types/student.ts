export interface StudentHomeData {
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
