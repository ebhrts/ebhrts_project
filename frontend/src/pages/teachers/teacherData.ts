
import type { Teacher } from "../../types/Teacher";

export const subjectCategories: Record<string, string[]> = {
  Languages: ["Telugu", "Hindi", "English"],
  Mathematics: ["Mathematics"],
  "General Science": ["Physics", "Chemistry", "Biology"],
  "Social Studies": ["History", "Geography", "Economics"],
  "Physical Education": ["Games"],
};

export const schoolClasses = [
  "6th A",
  "7th A",
  "8th A",
  "9th A",
  "10th A",
];

export const initialTeachers: Teacher[] = [
  {
    id: 1,
    employeeCode: "TCH001",
    fullName: "Ananya Sharma",
    email: "ananya@school.com",
    phone: "9876543210",
    qualification: "M.Sc Mathematics",
    subjects: ["Mathematics"],
    classTeacherFor: "7th A",
    password: "Temp@123",
  },
  {
    id: 2,
    employeeCode: "TCH002",
    fullName: "Rahul Kumar",
    email: "rahul@school.com",
    phone: "9876543211",
    qualification: "M.Sc Physics",
    subjects: ["Physics"],
    classTeacherFor: "9th A",
    password: "Temp@123",
  },
  {
    id: 3,
    employeeCode: "TCH003",
    fullName: "Priya Reddy",
    email: "priya@school.com",
    phone: "9876543212",
    qualification: "M.A English",
    subjects: ["English"],
    classTeacherFor: "8th A",
    password: "Temp@123",
  },
];
