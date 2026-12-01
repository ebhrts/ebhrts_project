
import {
  CalendarDays,
  BookOpen,
  Users,
  Clock,
  MapPin,
} from "lucide-react";

import "./MySchedule.css";

interface Lesson {
  subject: string;
  className: string;
  room: string;
}

type Day = "Monday" | "Tuesday" | "Wednesday" | "Thursday" | "Friday" | "Saturday";

const days: Day[] = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const periods = [
  "09:00 - 09:45",
  "10:00 - 10:45",
  "11:00 - 11:45",
  "12:00 - 12:45",
  "01:00 - 01:45",
  "02:00 - 02:45",
];

const timetable: Record<Day, (Lesson | null)[]> = {
  Monday: [
    { subject: "Mathematics", className: "7th A", room: "Room 101" },
    { subject: "Mathematics", className: "8th A", room: "Room 102" },
    { subject: "Mathematics", className: "6th A", room: "Room 103" },
    null,
    { subject: "Mathematics", className: "7th A", room: "Room 101" },
    { subject: "Mathematics", className: "8th A", room: "Room 102" },
  ],

  Tuesday: [
    { subject: "Mathematics", className: "6th A", room: "Room 103" },
    { subject: "Mathematics", className: "7th A", room: "Room 101" },
    null,
    { subject: "Mathematics", className: "8th A", room: "Room 102" },
    { subject: "Mathematics", className: "6th A", room: "Room 103" },
    null,
  ],

  Wednesday: [
    { subject: "Mathematics", className: "8th A", room: "Room 102" },
    null,
    { subject: "Mathematics", className: "7th A", room: "Room 101" },
    { subject: "Mathematics", className: "6th A", room: "Room 103" },
    null,
    { subject: "Mathematics", className: "8th A", room: "Room 102" },
  ],

  Thursday: [
    { subject: "Mathematics", className: "7th A", room: "Room 101" },
    { subject: "Mathematics", className: "6th A", room: "Room 103" },
    { subject: "Mathematics", className: "8th A", room: "Room 102" },
    null,
    { subject: "Mathematics", className: "7th A", room: "Room 101" },
    null,
  ],

  Friday: [
    { subject: "Mathematics", className: "6th A", room: "Room 103" },
    { subject: "Mathematics", className: "8th A", room: "Room 102" },
    null,
    { subject: "Mathematics", className: "7th A", room: "Room 101" },
    { subject: "Mathematics", className: "6th A", room: "Room 103" },
    { subject: "Mathematics", className: "8th A", room: "Room 102" },
  ],

  Saturday: [
    { subject: "Mathematics", className: "7th A", room: "Room 101" },
    null,
    { subject: "Mathematics", className: "6th A", room: "Room 103" },
    { subject: "Mathematics", className: "8th A", room: "Room 102" },
    null,
    { subject: "Mathematics", className: "7th A", room: "Room 101" },
  ],
};

const totalPeriods = days.reduce(
  (total, day) =>
    total + timetable[day].filter((lesson) => lesson !== null).length,
  0
);

const assignedClasses = new Set(
  days.flatMap((day) =>
    timetable[day]
      .filter((lesson): lesson is Lesson => lesson !== null)
      .map((lesson) => lesson.className)
  )
);

export default function MySchedule() {
  return (
    <div className="my-schedule-page">
      <header className="schedule-page-header">
        <div>
          <h1>My Schedule</h1>
          <p>View your weekly teaching timetable</p>
        </div>
      </header>

      <section className="schedule-welcome">
        <div>
          <span className="schedule-eyebrow">WEEKLY SCHEDULE</span>
          <h2>Your Teaching Timetable</h2>
          <p>
            Check your classes, periods and classroom details
            from Monday to Saturday.
          </p>
        </div>

        <div className="schedule-welcome-icon">
          <CalendarDays size={43} />
        </div>
      </section>

      <section className="schedule-summary">
        <div className="schedule-summary-card">
          <div className="schedule-summary-icon purple">
            <CalendarDays size={22} />
          </div>
          <div>
            <span>Working Days</span>
            <strong>6 Days</strong>
          </div>
        </div>

        <div className="schedule-summary-card">
          <div className="schedule-summary-icon blue">
            <BookOpen size={22} />
          </div>
          <div>
            <span>Scheduled Periods</span>
            <strong>{totalPeriods}</strong>
          </div>
        </div>

        <div className="schedule-summary-card">
          <div className="schedule-summary-icon green">
            <Users size={22} />
          </div>
          <div>
            <span>Assigned Classes</span>
            <strong>{assignedClasses.size} Classes</strong>
          </div>
        </div>
      </section>

      <section className="schedule-table-panel">
        <div className="schedule-panel-heading">
          <div>
            <h2>Monday - Saturday</h2>
            <p>Your complete weekly teaching schedule</p>
          </div>

          <span className="schedule-sample-label">Sample timetable</span>
        </div>

        <div className="schedule-table-scroll">
          <table className="weekly-schedule-table">
            <thead>
              <tr>
                <th className="schedule-period-heading">Period</th>
                {days.map((day) => (
                  <th key={day}>{day}</th>
                ))}
              </tr>
            </thead>

            <tbody>
              {periods.map((period, periodIndex) => (
                <tr key={period}>
                  <td className="schedule-period-cell">
                    <strong>Period {periodIndex + 1}</strong>
                    <span>
                      <Clock size={12} />
                      {period}
                    </span>
                  </td>

                  {days.map((day) => {
                    const lesson = timetable[day][periodIndex];

                    return (
                      <td key={day}>
                        {lesson ? (
                          <div className="schedule-lesson">
                            <strong>{lesson.subject}</strong>
                            <span>{lesson.className}</span>
                            <small>
                              <MapPin size={12} />
                              {lesson.room}
                            </small>
                          </div>
                        ) : (
                          <div className="schedule-free">
                            <span>Free Period</span>
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="schedule-legend">
          <span>
            <i className="schedule-legend-class" />
            Scheduled Class
          </span>

          <span>
            <i className="schedule-legend-free" />
            Free Period
          </span>
        </div>
      </section>

      <div className="schedule-information">
        <Clock size={17} />
        <p>
          This is sample timetable data. The actual weekly schedule
          will be connected to the school's timetable data later.
        </p>
      </div>
    </div>
  );
}
