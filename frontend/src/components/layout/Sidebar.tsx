import React from "react";
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  CreditCard,
  CalendarCheck,
  Clock,
  BarChart2,
  Megaphone,
  X,
  ShieldCheck,
  School,
} from "lucide-react";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const navLinks = [
  {
    name: "Dashboard",
    path: "/",
    icon: LayoutDashboard,
    badge: null,
  },
  {
    name: "New admission-",
    path: "/admission-form",
    icon: Users,
    badge: null,
  },
  {
    name: "Teachers",
    path: "/teachers",
    icon: Users,
    badge: null,
  },
  {
    name: "Student Profiles",
    path: "/students",
    icon: GraduationCap,
    badge: null,
  },
  {
    name: "fees management",
    path: "/fees",
    icon: CreditCard,
    badge: null,
  },
  {
    name: "attedance",
    path: "/attendance",
    icon: CalendarCheck,
    badge: null,
  },
  {
    name: "time table",
    path: "/timetable",
    icon: Clock,
    badge: null,
  },
  {
    name: "exam result",
    path: "/exam-result",
    icon: BarChart2,
    badge: null,
  },
  {
    name: "notice board",
    path: "/notice-board",
    icon: Megaphone,
    badge: null,
  },
];

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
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
            <p>School Admission Portal (K-10)</p>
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
          <p className="sidebar-heading">SCHOOL ADMISSION</p>
          <nav className="sidebar-nav">
            {navLinks.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === "/"}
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
                  {item.badge && (
                    <span className="nav-badge-pill">{item.badge}</span>
                  )}
                </NavLink>
              );
            })}
          </nav>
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
          <div className="footer-version">v2.0.0 • School Admissions</div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
