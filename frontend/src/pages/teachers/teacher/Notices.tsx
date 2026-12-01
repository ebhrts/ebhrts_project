
import { useState } from "react";
import { Megaphone, Clock, Search, Bell } from "lucide-react";

import "./Notices.css";

interface Notice {
  id: number;
  title: string;
  category: string;
  message: string;
  date: string;
  time: string;
}

const sampleNotices: Notice[] = [
  {
    id: 1,
    title: "Staff Meeting",
    category: "Meeting",
    message:
      "All teachers are requested to attend the staff meeting in the conference hall. Attendance is mandatory.",
    date: "30 November 2026",
    time: "10:00 AM",
  },
  {
    id: 2,
    title: "Monthly Test",
    category: "Examination",
    message:
      "Monthly tests will begin next Monday. All subject teachers are requested to complete the syllabus and prepare question papers.",
    date: "29 November 2026",
    time: "09:00 AM",
  },
  {
    id: 3,
    title: "School Annual Day",
    category: "School Event",
    message:
      "Preparations for the Annual Day celebrations will begin this week. Teachers are requested to coordinate with their assigned teams.",
    date: "27 November 2026",
    time: "02:00 PM",
  },
];

export default function Notices() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const categories = [
    "All",
    ...new Set(sampleNotices.map((notice) => notice.category)),
  ];

  const filteredNotices = sampleNotices.filter((notice) => {
    const matchesSearch =
      notice.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      notice.message.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory =
      selectedCategory === "All" ||
      notice.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  return (
    <div className="notices-page">
      <header className="notices-page-header">
        <div>
          <h1>Notices</h1>
          <p>School announcements and important updates</p>
        </div>

        <div className="notices-header-icon">
          <Bell size={23} />
        </div>
      </header>

      <section className="notices-welcome">
        <div>
          <span className="notices-eyebrow">SCHOOL ANNOUNCEMENTS</span>
          <h2>Stay Updated!</h2>
          <p>
            Stay informed about school events, meetings,
            examinations and other important announcements.
          </p>
        </div>

        <div className="notices-welcome-icon">
          <Megaphone size={43} />
        </div>
      </section>

      <section className="notices-list">
        <div className="notices-list-heading">
          <div>
            <h2>All Notices</h2>
            <p>
              {filteredNotices.length} of {sampleNotices.length} notices available
            </p>
          </div>

          <span className="notices-sample-label">Sample data</span>
        </div>

        <div className="notices-filters">
          <div className="notices-search">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search notices..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </div>

          <select
            value={selectedCategory}
            onChange={(event) => setSelectedCategory(event.target.value)}
            aria-label="Filter notices by category"
          >
            {categories.map((category) => (
              <option key={category} value={category}>
                {category === "All" ? "All Categories" : category}
              </option>
            ))}
          </select>
        </div>

        <div className="notices-results">
          {filteredNotices.length > 0 ? (
            filteredNotices.map((notice) => (
              <article className="notice-card" key={notice.id}>
                <div className="notice-card-icon">
                  <Megaphone size={22} />
                </div>

                <div className="notice-card-content">
                  <div className="notice-card-heading">
                    <h3>{notice.title}</h3>
                    <span className="notice-category">
                      {notice.category}
                    </span>
                  </div>

                  <p>{notice.message}</p>

                  <div className="notice-card-date">
                    <Clock size={14} />
                    <span>{notice.date}</span>
                    <span className="notice-date-separator">·</span>
                    <span>{notice.time}</span>
                  </div>
                </div>
              </article>
            ))
          ) : (
            <div className="notices-empty">
              <Megaphone size={35} />
              <h3>No notices found</h3>
              <p>Try another search term or category.</p>
            </div>
          )}
        </div>
      </section>

      <div className="notices-information">
        <Bell size={17} />
        <p>
          These are sample school announcements. Actual notices
          will be loaded from the school system later.
        </p>
      </div>

      <footer className="notices-footer">
        SchoolHub Teacher Portal
      </footer>
    </div>
  );
}
