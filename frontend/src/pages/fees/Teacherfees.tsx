import { useMemo, useState } from "react";
import type { Student } from "../../types/fees";
import "./fees.css";

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

const getTermFee = (student: Student) => student.totalFee / 4;

const getTermPaid = (student: Student, term: number) =>
  student.termPayments[term - 1] || 0;

const getTermDue = (student: Student, term: number) =>
  Math.max(getTermFee(student) - getTermPaid(student, term), 0);

const getStatus = (student: Student, term: number) => {
  const paid = getTermPaid(student, term);
  const due = getTermDue(student, term);

  if (due === 0 && paid > 0) return "Fully Paid";
  if (paid > 0) return "Partially Paid";
  return "Not Paid";
};

export default function TeacherFees() {
  const [students, setStudents] = useState<Student[]>([]);

  const [studentId, setStudentId] = useState("");
  const [annualFee, setAnnualFee] = useState("");
  const [amountPaid, setAmountPaid] = useState("");

  const [selectedClass, setSelectedClass] = useState("All Classes");
  const [selectedTerm, setSelectedTerm] = useState("1");
  const [selectedStatus, setSelectedStatus] = useState("All Statuses");
  const [search, setSearch] = useState("");

  const handleUpdateFee = () => {
    const id = studentId.trim().toUpperCase();
    const fee = Number(annualFee);
    const paid = Number(amountPaid);

    if (!id || annualFee === "" || amountPaid === "") {
      alert("Please enter Student ID, Total Fee and Amount Paid.");
      return;
    }

    if (fee <= 0 || paid < 0 || paid > fee) {
      alert("Please enter valid fee amounts.");
      return;
    }

    const studentExists = students.some(
      (student) => student.id.toUpperCase() === id
    );

    if (!studentExists) {
      alert(
        "Student not found. Student data must be loaded from the database first."
      );
      return;
    }

    setStudents((previousStudents) =>
      previousStudents.map((student) => {
        if (student.id.toUpperCase() !== id) return student;

        const termAmount = fee / 4;
        const updatedPayments = [0, 0, 0, 0];

        let remainingPaid = paid;

        for (let i = 0; i < 4; i++) {
          updatedPayments[i] = Math.min(remainingPaid, termAmount);
          remainingPaid -= updatedPayments[i];
        }

        return {
          ...student,
          totalFee: fee,
          termPayments: updatedPayments,
        };
      })
    );

    alert("Fee record updated successfully!");

    setStudentId("");
    setAnnualFee("");
    setAmountPaid("");
  };

  const filteredStudents = useMemo(() => {
    const term = Number(selectedTerm);
    const searchText = search.toLowerCase().trim();

    return students.filter((student) => {
      const classMatch =
        selectedClass === "All Classes" ||
        student.className === selectedClass;

      const status = getStatus(student, term);

      const statusMatch =
        selectedStatus === "All Statuses" ||
        status === selectedStatus;

      const searchMatch =
        student.id.toLowerCase().includes(searchText) ||
        student.name.toLowerCase().includes(searchText);

      return classMatch && statusMatch && searchMatch;
    });
  }, [students, selectedClass, selectedTerm, selectedStatus, search]);

  const clearFilters = () => {
    setSelectedClass("All Classes");
    setSelectedTerm("1");
    setSelectedStatus("All Statuses");
    setSearch("");
  };

  const termNumber = Number(selectedTerm);

  return (
    <div className="teacher-fees-page">
      {/* HEADER */}
      <header className="teacher-fees-header">
        <div>
          <h1>Fee Management</h1>
          <p>Teacher Portal</p>
        </div>

        <div className="teacher-fees-user">
          <span>👤</span>
          <strong>teacher</strong>
        </div>
      </header>

      {/* UPDATE STUDENT FEE */}
      <section className="teacher-fees-section">
        <h2>Update Student Fee</h2>

        <div className="teacher-fees-form">
          <div className="teacher-fees-field full">
            <label>Student ID</label>
            <input
              type="text"
              placeholder="Enter Student ID"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
            />
          </div>

          <div className="teacher-fees-field">
            <label>Total Annual Fee (₹)</label>
            <input
              type="number"
              min="0"
              placeholder="Enter total fee"
              value={annualFee}
              onChange={(e) => setAnnualFee(e.target.value)}
            />
          </div>

          <div className="teacher-fees-field">
            <label>Total Amount Paid (₹)</label>
            <input
              type="number"
              min="0"
              placeholder="Enter amount paid"
              value={amountPaid}
              onChange={(e) => setAmountPaid(e.target.value)}
            />
          </div>
        </div>

        <button
          className="teacher-fees-primary-btn"
          onClick={handleUpdateFee}
        >
          Update Fee Record
        </button>
      </section>

      {/* FILTERS */}
      <section className="teacher-fees-section">
        <h2>🔍 Global Fee Management &amp; Filtering</h2>

        <p className="teacher-fees-description">
          Filter students by Class, Term and Payment Status.
        </p>

        <div className="teacher-fees-filter-grid">
          <div className="teacher-fees-field">
            <label>Select Class</label>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
            >
              <option value="All Classes">All Classes</option>
              <option value="6">6th Class</option>
              <option value="7">7th Class</option>
              <option value="8">8th Class</option>
              <option value="9">9th Class</option>
              <option value="10">10th Class</option>
            </select>
          </div>

          <div className="teacher-fees-field">
            <label>Select Term</label>
            <select
              value={selectedTerm}
              onChange={(e) => setSelectedTerm(e.target.value)}
            >
              <option value="1">Term 1</option>
              <option value="2">Term 2</option>
              <option value="3">Term 3</option>
              <option value="4">Term 4</option>
            </select>
          </div>

          <div className="teacher-fees-field">
            <label>Select Fee Status</label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
            >
              <option value="All Statuses">All Statuses</option>
              <option value="Fully Paid">Fully Paid</option>
              <option value="Partially Paid">Partially Paid</option>
              <option value="Not Paid">Not Paid</option>
            </select>
          </div>
        </div>

        <div className="teacher-fees-filter-actions">
          <button
            className="teacher-fees-clear-filters"
            onClick={clearFilters}
          >
            ↻ Clear Filters
          </button>
        </div>
      </section>

      {/* STUDENT TABLE */}
      <section className="teacher-fees-section teacher-fees-table-section">
        <h2>
          Total All Students (Term {termNumber}): {filteredStudents.length}
        </h2>

        <p className="teacher-fees-description">
          Student Fee List for Term {termNumber}
        </p>

        <div className="teacher-fees-search-row">
          <input
            type="text"
            placeholder="🔍 Search by Student ID or Name"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <button
            className="teacher-fees-search-clear"
            onClick={() => setSearch("")}
          >
            Clear
          </button>
        </div>

        <div className="teacher-fees-table-wrapper">
          <table className="teacher-fees-table">
            <thead>
              <tr>
                <th>Student ID</th>
                <th>Student Name</th>
                <th>Term Fee</th>
                <th>Paid</th>
                <th>Due</th>
                <th>Fee Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredStudents.map((student) => {
                const termPaid = getTermPaid(student, termNumber);
                const termFee = getTermFee(student);
                const due = getTermDue(student, termNumber);
                const status = getStatus(student, termNumber);

                return (
                  <tr key={student.id}>
                    <td>{student.id}</td>
                    <td>{student.name}</td>
                    <td>{formatCurrency(termFee)}</td>

                    <td className="teacher-fees-paid">
                      {formatCurrency(termPaid)}
                    </td>

                    <td className="teacher-fees-due">
                      {formatCurrency(due)}
                    </td>

                    <td>
                      <span
                        className={`teacher-fees-status ${
                          status === "Fully Paid"
                            ? "fully-paid"
                            : status === "Partially Paid"
                              ? "partially-paid"
                              : "not-paid"
                        }`}
                      >
                        {status}
                      </span>
                    </td>

                    <td>
                      <button
                        className="teacher-fees-edit-btn"
                        onClick={() => {
                          setStudentId(student.id);
                          setAnnualFee(String(student.totalFee));
                          setAmountPaid(
                            String(
                              student.termPayments.reduce(
                                (sum, payment) => sum + payment,
                                0
                              )
                            )
                          );
                        }}
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                );
              })}

              {filteredStudents.length === 0 && (
                <tr>
                  <td colSpan={7} className="teacher-fees-empty">
                    {students.length === 0
                      ? "No student fee records available. Student data will appear here once loaded."
                      : "No students found for the selected filters."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}