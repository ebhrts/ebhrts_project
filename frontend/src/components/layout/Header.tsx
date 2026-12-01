import React from "react";
import {
  Menu,
  Bell,
  Search,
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
      case "/":
        return {
          title: "School Dashboard Overview",
          subtitle: "School Student Admission & Profile Management (Nursery to Class 10)",
        };
      case "/admission-form":
        return {
          title: "School Admission Form",
          subtitle: "Enroll new students for Nursery, Kindergarten & Classes 1 to 10",
        };
      case "/admissions":
        return {
          title: "School Admission Management",
          subtitle: "Review applications, verify birth certificates & progress reports, grant admissions",
        };
      case "/students":
        return {
          title: "School Student Directory",
          subtitle: "Official student register across Pre-Primary, Primary, Middle & High School wings",
        };
      default:
        if (pathname.startsWith("/students/")) {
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
        {/* Quick Search */}
        <div className="header-search">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            placeholder="Search students, apps..."
            aria-label="Quick search"
          />
        </div>

        {/* Notifications */}
        <button
          type="button"
          className="icon-button notification-btn"
          aria-label="Notifications"
          title="Recent notifications"
        >
          <Bell size={20} />
          <span className="notification-dot" />
        </button>

        {/* Admin Profile */}
        <div className="admin-profile">
          <div className="avatar-wrapper">
            <User size={20} className="avatar-icon" />
          </div>
          <div className="admin-info">
            <div className="admin-name">
              <strong>Admissions Desk</strong>
              <Shield size={13} className="admin-badge-icon" />
            </div>
            <span>Principal & Admissions Office</span>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
