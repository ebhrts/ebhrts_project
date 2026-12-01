
import { useState } from "react";
import { Wallet, IndianRupee, CheckCircle, Clock, Search } from "lucide-react";
import "./TeacherModulePages.css";

const feeRecords = [
  { id: 1, rollNo: "701", name: "Aarav Kumar", total: 25000, paid: 25000 },
  { id: 2, rollNo: "702", name: "Sravya Reddy", total: 25000, paid: 18000 },
  { id: 3, rollNo: "703", name: "Rahul Sharma", total: 25000, paid: 15000 },
  { id: 4, rollNo: "704", name: "Ananya Rao", total: 25000, paid: 25000 },
  { id: 5, rollNo: "705", name: "Kiran Kumar", total: 25000, paid: 10000 },
  { id: 6, rollNo: "706", name: "Pooja Lakshmi", total: 25000, paid: 25000 },
  { id: 7, rollNo: "707", name: "Vamsi Krishna", total: 25000, paid: 12000 },
  { id: 8, rollNo: "708", name: "Divya Sri", total: 25000, paid: 20000 },
  { id: 9, rollNo: "709", name: "Sai Teja", total: 25000, paid: 25000 },
  { id: 10, rollNo: "710", name: "Harika Reddy", total: 25000, paid: 16000 },
];

const formatAmount = (amount: number) =>
  `₹${amount.toLocaleString("en-IN")}`;

export default function FeeManagement() {
  const [search, setSearch] = useState("");

  const totalFees = feeRecords.reduce((sum, item) => sum + item.total, 0);
  const totalPaid = feeRecords.reduce((sum, item) => sum + item.paid, 0);
  const totalPending = totalFees - totalPaid;

  const filteredRecords = feeRecords.filter((item) =>
    `${item.name} ${item.rollNo}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div className="teacher-module-page">
      <div className="module-header">
        <div>
          <h1>Fee Management</h1>
          <p>View student fee details and payment summaries</p>
        </div>
        <span className="module-sample-badge">Sample data</span>
      </div>

      <section className="module-banner">
        <div>
          <span>STUDENT FEE OVERVIEW</span>
          <h2>Class 7th A - Fee Records</h2>
          <p>Illustrative fee information for the selected class.</p>
        </div>
        <Wallet size={45} />
      </section>

      <section className="module-stats">
        <div className="module-stat-card">
          <IndianRupee />
          <div>
            <span>Total Fees</span>
            <strong>{formatAmount(totalFees)}</strong>
          </div>
        </div>

        <div className="module-stat-card">
          <CheckCircle />
          <div>
            <span>Total Collected</span>
            <strong>{formatAmount(totalPaid)}</strong>
          </div>
        </div>

        <div className="module-stat-card">
          <Clock />
          <div>
            <span>Pending Amount</span>
            <strong>{formatAmount(totalPending)}</strong>
          </div>
        </div>
      </section>

      <section className="module-panel">
        <div className="module-panel-heading">
          <div>
            <h2>Student Fee Records</h2>
            <p>Sample fee status for each student</p>
          </div>

          <div className="module-search">
            <Search size={17} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name or roll number"
            />
          </div>
        </div>

        <div className="module-table-scroll">
          <table className="module-table">
            <thead>
              <tr>
                <th>Roll No.</th>
                <th>Student Name</th>
                <th>Total Fee</th>
                <th>Paid</th>
                <th>Pending</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {filteredRecords.map((item) => {
                const pending = item.total - item.paid;
                const paidInFull = pending === 0;

                return (
                  <tr key={item.id}>
                    <td>{item.rollNo}</td>
                    <td className="module-student-name">{item.name}</td>
                    <td>{formatAmount(item.total)}</td>
                    <td>{formatAmount(item.paid)}</td>
                    <td>{formatAmount(pending)}</td>
                    <td>
                      <span
                        className={`module-status ${
                          paidInFull ? "status-success" : "status-warning"
                        }`}
                      >
                        {paidInFull ? "Paid" : "Pending"}
                      </span>
                    </td>
                  </tr>
                );
              })}

              {filteredRecords.length === 0 && (
                <tr>
                  <td colSpan={6} className="module-empty">
                    No students found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <p className="module-note">
          Fee amounts and payment statuses are illustrative only. Actual fee
          records and payment operations belong to the assigned team member.
        </p>
      </section>
    </div>
  );
}
