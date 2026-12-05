import React from "react";
import {
  Menu,
  User,
  Shield,
} from "lucide-react";
import { useLocation } from "react-router-dom";

interface HeaderProps {
  onToggleSidebar: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onToggleSidebar }) => {
  const location = useLocation();

  const getPageTitle = (pathname: string) => {
    switch (pathname) {
      case "/admin":
        return {
          title: "School Dashboard Overview",
          subtitle: "School Student Admission & Profile Management (Nursery to Class 10)",
        };
      case "/admin/admission-form":
        return {
          title: "School Admission Form",
          subtitle: "Enroll new students for Nursery, Kindergarten & Classes 1 to 10",
        };
      case "/admin/admissions":
        return {
          title: "School Admission Management",
          subtitle: "Review applications, verify birth certificates & progress reports, grant admissions",
        };
      case "/admin/students":
        return {
          title: "School Student Directory",
          subtitle: "Official student register across Pre-Primary, Primary, Middle & High School wings",
        };
      default:
        if (pathname.startsWith("/admin/students/")) {
          return {
            title: "School Student Profile",
            subtitle: "Academic grade, parent records, birth certificate, and vaccination details",
          };
        }
        return {
          title: "School Administration",
          subtitle: "Student Admission & Profile Management (Below 10th Class)",
        };
    }
  };

  const { title, subtitle } = getPageTitle(location.pathname);

  return (
    <header className="header">
      <div className="header-left">
        <button
          type="button"
          className="menu-toggle-btn"
          onClick={onToggleSidebar}
          aria-label="Toggle navigation menu"
        >
          <Menu size={22} />
        </button>

        <div className="header-title">
          <h3>{title}</h3>
          <p>{subtitle}</p>
        </div>
      </div>

      <div className="header-actions">
        {/* Admin Profile */}
        <div className="admin-profile">
          <div className="admin-avatar">
            <User size={18} />
          </div>
          <div className="admin-info">
            <div
              className="admin-name"
              style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}
            >
              <span>Admissions Desk</span>
              <Shield size={13} style={{ color: "#4f46e5" }} />
            </div>
            <span className="admin-role">Principal &amp; Admissions Office</span>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
