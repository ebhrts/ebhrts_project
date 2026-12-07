import React, { useState } from "react";
import Input from "../../components/common/Input";
import Button from "../../components/common/Button";
import type { AdmissionFormData } from "../../types/admission";
import { submitAdmission } from "../../services/admin";

export const AdmissionForm: React.FC = () => {
  const [form, setForm] = useState<AdmissionFormData>({
    firstName: "",
    lastName: "",
    fatherName: "",
    motherName: "",
    dateOfBirth: "",
    gender: "",
    idCardNumber: 0,
    password: "",
    phoneNumber: 0,
    address: "",
    studentClass: "",
  });
  const [errors, setErrors] = useState<Partial<Record<keyof AdmissionFormData, string>>>({});

  const validate = () => {
    const errs: Partial<Record<keyof AdmissionFormData, string>> = {};
    if (!form.firstName.trim()) errs.firstName = "First name is required";
    if (!form.lastName.trim()) errs.lastName = "Last name is required";
    if (!form.fatherName.trim()) errs.fatherName = "Father name is required";
    if (!form.motherName.trim()) errs.motherName = "Mother name is required";
    if (!form.dateOfBirth) errs.dateOfBirth = "Date of birth is required";
    if (!form.gender) errs.gender = "Gender is required";
    if (!form.idCardNumber || form.idCardNumber <= 0) errs.idCardNumber = "ID card is required";


    else if (!/^\d{6}$/.test(String(form.idCardNumber)))
      errs.idCardNumber = "Enter a valid 6-digit ID card";
    if (!form.password) errs.password = "Password is required";
    if (!form.phoneNumber) errs.phoneNumber = "Phone number is required";
    else if (!/^\d{10}$/.test(String(form.phoneNumber)))
      errs.phoneNumber = "Enter a valid 10‑digit phone number";
    if (!form.address.trim()) errs.address = "Address is required";
    if (!form.studentClass.trim()) errs.studentClass = "Class is required";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleChange =
    (field: keyof AdmissionFormData) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      setForm({ ...form, [field]: e.target.value });
    };

  const handleNumberChange =
    (field: "idCardNumber" | "phoneNumber") =>
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = e.target.value;
      setForm({ ...form, [field]: val === "" ? 0 : Number(val) });
    };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      await submitAdmission({
        ...form,
        idCardNumber: String(form.idCardNumber),
        phoneNumber: String(form.phoneNumber),
      });
      alert("Application submitted successfully!");
      setForm({
        firstName: "",
        lastName: "",
        fatherName: "",
        motherName: "",
        dateOfBirth: "",
        gender: "",
        idCardNumber: 0,
        password: "",
        phoneNumber: 0,
        address: "",
        studentClass: "",
      });
      setErrors({});
    } catch (error) {
      alert(error instanceof Error ? error.message : "Failed to submit admission");
    }
  };

  return (
    <div style={{ maxWidth: "860px", margin: "0 auto" }}>
      <div className="page-heading" style={{ textAlign: "center", marginBottom: "24px" }}>
        <h1>Student Admission</h1>
        <p style={{ color: "#64748b", fontSize: "14px", marginTop: "6px" }}>
          Enter the required details to create a new admission record.
        </p>
      </div>
      <form
        onSubmit={handleSubmit}
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: "12px",
          padding: "28px",
          boxShadow: "0 1px 2px rgba(15, 23, 42, 0.04)",
        }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            gap: "24px 32px",
          }}
        >
          <Input label="First Name" required value={form.firstName} onChange={handleChange("firstName")} error={errors.firstName} />
          <Input label="Last Name" required value={form.lastName} onChange={handleChange("lastName")} error={errors.lastName} />
          <Input label="Father Name" required value={form.fatherName} onChange={handleChange("fatherName")} error={errors.fatherName} />
          <Input label="Mother Name" required value={form.motherName} onChange={handleChange("motherName")} error={errors.motherName} />
          <Input label="Date of Birth" type="date" required value={form.dateOfBirth} onChange={handleChange("dateOfBirth")} error={errors.dateOfBirth} />
          <div className="form-group">
            <label className="form-label">
              Gender <span style={{ color: "#ef4444" }}>*</span>
            </label>
            <select
              className="form-input"
              value={form.gender}
              onChange={handleChange("gender")}
              required
            >
              <option value="">Select Gender</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
            {errors.gender && <span className="form-error">{errors.gender}</span>}
          </div>
          <Input label="ID Card" type="number" required value={form.idCardNumber || ""} onChange={handleNumberChange("idCardNumber")} error={errors.idCardNumber} />
          <Input label="Password" type="password" required value={form.password} onChange={handleChange("password")} error={errors.password} />
          <Input label="Phone Number" type="number" required value={form.phoneNumber || ""} onChange={handleNumberChange("phoneNumber")} error={errors.phoneNumber} />
          <Input label="Address" required value={form.address} onChange={handleChange("address")} error={errors.address} />
          <div className="form-group">
            <label className="form-label">
              Class <span style={{ color: "#ef4444" }}>*</span>
            </label>
            <select
              className="form-input"
              value={form.studentClass}
              onChange={handleChange("studentClass")}
              required
            >
              <option value="">Select Class</option>
              <option value="6th">6th</option>
              <option value="7th">7th</option>
              <option value="8th">8th</option>
              <option value="9th">9th</option>
              <option value="10th">10th</option>
            </select>
            {errors.studentClass && <span className="form-error">{errors.studentClass}</span>}
          </div>
        </div>
        <div style={{ marginTop: "20px", display: "flex", justifyContent: "center" }}>
          <Button type="submit" variant="primary">Submit Application</Button>
        </div>
      </form>
    </div>
  );
};
