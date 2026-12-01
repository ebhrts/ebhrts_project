import React, { useState } from "react";
import Input from "../../components/common/Input";
import Button from "../../components/common/Button";

// Admin details (read‑only display using the same layout as the Teacher form)
interface AdminData {
  name: string;
  email: string;
  subject: string;
  mobile: string;
}

export const AdminDetails: React.FC = () => {
  const [admin] = useState<AdminData>({
    name: "John Doe",
    email: "admin@example.com",
    subject: "School Administration",
    mobile: "+1 555‑123‑4567",
  });

  return (
    <div className="page-heading" style={{ padding: "20px" }}>
      <h1 className="text-2xl font-bold mb-6">Admin Details</h1>
      <form style={{ maxWidth: "600px", marginTop: "24px" }}>
        <Input label="Name" required value={admin.name} disabled />
        <Input label="Email" type="email" required value={admin.email} disabled />
        <Input label="Subject" required value={admin.subject} disabled />
        <Input label="Mobile" type="tel" required value={admin.mobile} disabled />
        <div style={{ marginTop: "20px" }}>
          <Button type="button" variant="primary" onClick={() => alert('Admin details displayed')}>OK</Button>
        </div>
      </form>
    </div>
  );
};

export default AdminDetails;
