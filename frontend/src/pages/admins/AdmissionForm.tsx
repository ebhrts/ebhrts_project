import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import Input from "../../components/common/Input";
import Button from "../../components/common/Button";

// Simple admission form with required fields only
interface SimpleFormData {
  firstName: string;
  lastName: string;
  fatherName: string;
  motherName: string;
  dateOfBirth: string;
  gender: string;
  idCardNumber: string;
  password: string;
  phoneNumber: string;
  address: string;
}

export const AdmissionForm: React.FC = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState<SimpleFormData>({
    firstName: "",
    lastName: "",
    fatherName: "",
    motherName: "",
    dateOfBirth: "",
    gender: "",
    idCardNumber: "",
    password: "",
    phoneNumber: "",
    address: "",
  });
  const [errors, setErrors] = useState<Partial<SimpleFormData>>({});

  const validate = () => {
    const errs: Partial<SimpleFormData> = {};
    if (!form.firstName.trim()) errs.firstName = "First name is required";
    if (!form.lastName.trim()) errs.lastName = "Last name is required";
    if (!form.fatherName.trim()) errs.fatherName = "Father name is required";
    if (!form.motherName.trim()) errs.motherName = "Mother name is required";
    if (!form.dateOfBirth) errs.dateOfBirth = "Date of birth is required";
    if (!form.gender) errs.gender = "Gender is required";
    if (!form.idCardNumber.trim()) errs.idCardNumber = "ID card number is required";
    if (!form.password) errs.password = "Password is required";
    if (!form.phoneNumber.trim()) errs.phoneNumber = "Phone number is required";
    else if (!/^\d{10}$/.test(form.phoneNumber.replace(/[-+() ]/g, "")))
      errs.phoneNumber = "Enter a valid 10‑digit phone number";
    if (!form.address.trim()) errs.address = "Address is required";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleChange =
    (field: keyof SimpleFormData) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      setForm({ ...form, [field]: e.target.value });
    };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      const response = await fetch("http://localhost:8080/api/admissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(errText || "Failed to submit admission");
      }

      alert("Application submitted successfully!");
      navigate("/");
    } catch (err) {
      console.error("Error submitting admission:", err);
      alert("Failed to save admission. Check console and backend server.");
    }
  };

  return (
    <div className="page-heading">
      <h1>Student Admission</h1>
      <p>Enter the required details to create a new admission record.</p>
      <form onSubmit={handleSubmit} style={{ maxWidth: "900px", marginTop: "24px" }}>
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
          <Input label="ID Card Number" required value={form.idCardNumber} onChange={handleChange("idCardNumber")} error={errors.idCardNumber} />
          <Input label="Password" type="password" required value={form.password} onChange={handleChange("password")} error={errors.password} />
          <Input label="Phone Number" type="tel" required value={form.phoneNumber} onChange={handleChange("phoneNumber")} error={errors.phoneNumber} />
          <Input label="Address" required value={form.address} onChange={handleChange("address")} error={errors.address} />
        </div>
        <div style={{ marginTop: "20px" }}>
          <Button type="submit" variant="primary">Submit Application</Button>
        </div>
      </form>
    </div>
  );
};
