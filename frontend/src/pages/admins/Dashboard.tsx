import React, { useEffect, useState } from "react";
import { UserPlus, Users, GraduationCap, Shield, Mail, Phone, Briefcase } from "lucide-react";
import "./admins.css";

export const Dashboard: React.FC = () => {
  const [adminDetails, setAdminDetails] = useState({
    name: "",
    email: "",
    subject: "",
    mobile: "",
  });

  const [stats, setStats] = useState({
    totalAdmissions: 0,
    totalTeachers: 0,
    totalStudents: 0,
  });

  useEffect(() => {
    fetch("http://localhost:8080/api/dashboard/stats")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setStats(data);
      })
      .catch((err) => console.error("Failed to load dashboard stats:", err));

    fetch("http://localhost:8080/api/admin/profile")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setAdminDetails(data);
      })
      .catch((err) => console.error("Failed to load admin profile:", err));
  }, []);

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
        <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "16px" }}>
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
    </div>
  );
};

export default Dashboard;
