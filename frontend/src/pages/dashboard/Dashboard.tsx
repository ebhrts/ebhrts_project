import React, { useEffect, useState } from "react";
import { UserPlus, Users, GraduationCap } from "lucide-react";

export const Dashboard: React.FC = () => {
  const [stats, setStats] = useState({
    totalAdmissions: 0,
    totalTeachers: 0,
    totalStudents: 0,
  });

  useEffect(() => {
    fetch("http://localhost:8080/api/dashboard/stats")
      .then((res) => res.json())
      .then((data) => setStats(data))
      .catch((err) => console.error("Failed to load dashboard stats:", err));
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
