import React, { useEffect, useState } from "react";
import { UserPlus, Users, GraduationCap, Shield, Mail, Phone, Briefcase, Pencil, Save } from "lucide-react";
import Modal from "../../components/common/Modal";
import Input from "../../components/common/Input";
import Button from "../../components/common/Button";
import {
  getDashboardStats,
  getAdminProfile,
  updateAdminProfile,
  type AdminProfile,
  type DashboardStats,
} from "../../services/admin";
import "./admins.css";

export const Dashboard: React.FC = () => {
  const [adminDetails, setAdminDetails] = useState<AdminProfile>({
    name: "",
    email: "",
    subject: "",
    mobile: "",
  });

  const [stats, setStats] = useState<DashboardStats>({
    totalAdmissions: 0,
    totalTeachers: 0,
    totalStudents: 0,
  });

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    name: "",
    email: "",
    mobile: "",
    password: "",
  });
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState("");

  useEffect(() => {
    getDashboardStats()
      .then((data) => {
        if (data) setStats(data);
      })
      .catch((err) => console.error("Failed to load dashboard stats:", err));

    getAdminProfile()
      .then((data) => {
        if (data) setAdminDetails(data);
      })
      .catch((err) => console.error("Failed to load admin profile:", err));
  }, []);

  const openEditModal = () => {
    setEditForm({
      name: adminDetails.name || "",
      email: adminDetails.email || "",
      mobile: adminDetails.mobile || "",
      password: "",
    });
    setEditError("");
    setIsEditOpen(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditError("");
    setSaving(true);
    try {
      const updated = await updateAdminProfile({
        name: editForm.name.trim(),
        email: editForm.email.trim(),
        mobile: editForm.mobile.trim(),
        password: editForm.password ? editForm.password : undefined,
      });
      setAdminDetails(updated);
      setIsEditOpen(false);
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : "Failed to connect to backend server."
      );
    } finally {
      setSaving(false);
    }
  };

  const dashboardStats = [
    {
      title: "No. of Admissions Done",
      value: stats.totalAdmissions,
      icon: UserPlus,
      iconBg: "#eff6ff",
      iconColor: "#2563eb",
    },
    {
      title: "No. of Teaching Staff",
      value: stats.totalTeachers,
      icon: Users,
      iconBg: "#f0fdf4",
      iconColor: "#16a34a",
    },
    {
      title: "Total No. of Students",
      value: stats.totalStudents,
      icon: GraduationCap,
      iconBg: "#f5f3ff",
      iconColor: "#7c3aed",
    },
  ];

  return (
    <div className="dashboard-page">
      <div
        className="admin-details-card"
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: "12px",
          padding: "24px",
          marginBottom: "24px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", marginBottom: "16px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "10px",
                background: "#eef2ff",
                color: "#4f46e5",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Shield size={22} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: "18px", fontWeight: 700, color: "#0f172a" }}>
                Admin Details
              </h2>
              <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>
                Administrator Profile & Contact Information
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            leftIcon={<Pencil size={14} />}
            onClick={openEditModal}
          >
            Edit
          </Button>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "16px",
          }}
        >
          <div style={{ padding: "12px 14px", background: "#f8fafc", borderRadius: "8px" }}>
            <div style={{ fontSize: "12px", color: "#64748b", marginBottom: "4px" }}>Name</div>
            <div style={{ fontSize: "14px", fontWeight: 600, color: "#0f172a" }}>{adminDetails.name || "—"}</div>
          </div>

          <div style={{ padding: "12px 14px", background: "#f8fafc", borderRadius: "8px" }}>
            <div style={{ fontSize: "12px", color: "#64748b", marginBottom: "4px", display: "flex", alignItems: "center", gap: "4px" }}>
              <Mail size={12} /> Email
            </div>
            <div style={{ fontSize: "14px", fontWeight: 600, color: "#0f172a" }}>{adminDetails.email || "—"}</div>
          </div>

          <div style={{ padding: "12px 14px", background: "#f8fafc", borderRadius: "8px" }}>
            <div style={{ fontSize: "12px", color: "#64748b", marginBottom: "4px", display: "flex", alignItems: "center", gap: "4px" }}>
              <Briefcase size={12} /> Subject
            </div>
            <div style={{ fontSize: "14px", fontWeight: 600, color: "#0f172a" }}>{adminDetails.subject || "—"}</div>
          </div>

          <div style={{ padding: "12px 14px", background: "#f8fafc", borderRadius: "8px" }}>
            <div style={{ fontSize: "12px", color: "#64748b", marginBottom: "4px", display: "flex", alignItems: "center", gap: "4px" }}>
              <Phone size={12} /> Mobile
            </div>
            <div style={{ fontSize: "14px", fontWeight: 600, color: "#0f172a" }}>{adminDetails.mobile || "—"}</div>
          </div>
        </div>
      </div>

      <div className="page-heading">
        <h1>Dashboard</h1>
      </div>

      <div
        className="stats-grid"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
          gap: "24px",
        }}
      >
        {dashboardStats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.title}
              className="stat-card"
              style={{
                padding: "32px",
                minHeight: "150px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              <div className="stat-card-top">
                <span className="stat-title" style={{ fontSize: "17px", fontWeight: 600 }}>
                  {stat.title}
                </span>
                <div
                  className="stat-icon"
                  style={{
                    backgroundColor: stat.iconBg,
                    color: stat.iconColor,
                    width: "52px",
                    height: "52px",
                  }}
                >
                  <Icon size={28} />
                </div>
              </div>
              <div className="stat-value" style={{ fontSize: "36px", marginTop: "12px" }}>
                {stat.value}
              </div>
            </div>
          );
        })}
      </div>

      <Modal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        title="Edit Admin Profile"
        maxWidth="md"
        footer={
          <>
            <Button type="button" variant="secondary" onClick={() => setIsEditOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="admin-profile-edit-form"
              variant="primary"
              isLoading={saving}
              leftIcon={<Save size={15} />}
            >
              Save
            </Button>
          </>
        }
      >
        <form id="admin-profile-edit-form" onSubmit={handleSaveProfile}>
          {editError && (
            <p style={{ color: "#dc2626", fontSize: "13px", marginBottom: "12px" }}>
              {editError}
            </p>
          )}
          <Input
            label="Full Name"
            required
            value={editForm.name}
            onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
          />
          <Input
            label="Email"
            type="email"
            required
            value={editForm.email}
            onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
          />
          <Input
            label="Mobile"
            type="tel"
            value={editForm.mobile}
            onChange={(e) => setEditForm({ ...editForm, mobile: e.target.value })}
          />
          <Input
            label="New Password"
            type="password"
            placeholder="Leave blank to keep current password"
            value={editForm.password}
            onChange={(e) => setEditForm({ ...editForm, password: e.target.value })}
          />
        </form>
      </Modal>
    </div>
  );
};

export default Dashboard;
