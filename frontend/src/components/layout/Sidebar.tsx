import React, { useEffect, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  Clock,
  Megaphone,
  X,
  ShieldCheck,
  School,
  LogOut,
} from "lucide-react";
import { getAdmissions } from "../../services/admin";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const navLinks = [
  {
    name: "Dashboard",
    path: "/admin",
    icon: LayoutDashboard,
    badge: null,
  },
  {
    name: "New Admission",
    path: "/admin/admission-form",
    icon: Users,
    badge: null,
  },
  {
    name: "Student Profiles",
    path: "/admin/students",
    icon: GraduationCap,
    badge: null,
  },
  {
    name: "Teachers",
    path: "/admin/teachers",
    icon: Users,
    badge: null,
  },
  {
    name: "Timetable",
    path: "/admin/timetable",
    icon: Clock,
    badge: null,
  },
  {
    name: "Notice Board",
    path: "/admin/notice-board",
    icon: Megaphone,
    badge: null,
  },
];

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    getAdmissions()
      .then((data) => {
        if (Array.isArray(data)) {
          const count = data.filter(
            (item: { status?: string }) =>
              !item.status || item.status.toLowerCase() === "pending"
          ).length;
          setPendingCount(count);
        }
      })
      .catch(() => {});
  }, [location.pathname]);

  const handleLogout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    localStorage.removeItem("userRole");
    navigate("/");
  };

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar ${isOpen ? "sidebar-open" : ""}`}>
        {/* Brand / Logo */}
        <div className="sidebar-logo">
          <div className="logo-icon-wrapper">
            <School size={28} className="logo-icon" />
          </div>
          <div className="logo-text">
            <h2>EduSchool</h2>
            <p>Admin Portal </p>
          </div>
          {/* Mobile Close Button */}
          <button
            type="button"
            className="mobile-close-btn"
            onClick={onClose}
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation Menu */}
        <div className="sidebar-section">
          <p className="sidebar-heading">ADMINISTRATION</p>
          <nav className="sidebar-nav">
            {navLinks.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === "/admin"}
                  onClick={() => {
                    if (window.innerWidth <= 900) {
                      onClose();
                    }
                  }}
                  className={({ isActive }) =>
                    isActive ? "nav-link active" : "nav-link"
                  }
                >
                  <Icon size={19} className="nav-icon" />
                  <span className="nav-label">{item.name}</span>
                  {item.path === "/admin/students" && pendingCount > 0 ? (
                    <span className="nav-badge-pill">{pendingCount}</span>
                  ) : (
                    item.badge && <span className="nav-badge-pill">{item.badge}</span>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Logout Button */}
        <div style={{ padding: "0 1rem 0.9rem" }}>
          <button
            type="button"
            onClick={handleLogout}
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              padding: "11px 14px",
              borderRadius: "8px",
              border: "none",
              background: "#fee2e2",
              color: "#b91c1c",
              fontSize: "14px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>

        {/* Sidebar Footer */}
        <div className="sidebar-footer">
          <div className="system-status-indicator">
            <ShieldCheck size={16} color="#34d399" />
            <div>
              <p className="system-status-title">School Portal Online</p>
              <span className="system-status-subtitle">Grades: Nursery to Class 10</span>
            </div>
          </div>
          <div className="footer-version">v2.0.0 • Admin Portal</div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
