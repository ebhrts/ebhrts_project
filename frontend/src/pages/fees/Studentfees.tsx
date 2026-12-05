
import { useEffect, useState } from "react";
import { getAuthHeaders } from "../../services/authService";
import "./fees.css";

interface Payment {
  id: number;
  amount: number;
  date: string;
  method: string;
}

interface Term {
  term: number;
  amount: number;
  paid: number;
  payments: Payment[];
}

export default function StudentFees() {
  const [studentInfo, setStudentInfo] = useState({
    name: "",
    studentId: "",
    className: "",
  });
  const [tuitionFee, setTuitionFee] = useState(0);
  const [transportFee, setTransportFee] = useState(0);
  const totalFee = tuitionFee + transportFee;

  const [terms, setTerms] = useState<Term[]>([]);

  useEffect(() => {
    fetch("http://localhost:8080/api/fees/student", {
      headers: getAuthHeaders(),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;
        if (data.student) setStudentInfo(data.student);
        if (typeof data.tuitionFee === "number") setTuitionFee(data.tuitionFee);
        if (typeof data.transportFee === "number") setTransportFee(data.transportFee);
        if (Array.isArray(data.terms)) setTerms(data.terms);
      })
      .catch(() => {
        // Backend not connected yet
      });
  }, []);

  const [selectedTerm, setSelectedTerm] = useState<number | null>(null);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [showPaymentOptions, setShowPaymentOptions] = useState(false);

  const totalPaid = terms.reduce((sum, term) => sum + term.paid, 0);
  const totalDue = totalFee - totalPaid;

  const formatMoney = (amount: number) =>
    amount.toLocaleString("en-IN");

  const selectedTermData = terms.find(
    (term) => term.term === selectedTerm
  );

  const remainingDue = selectedTermData
    ? selectedTermData.amount - selectedTermData.paid
    : 0;

  const openPayment = (termNumber: number) => {
    setSelectedTerm(termNumber);
    setPaymentAmount("");
    setPaymentMethod("");
    setShowPaymentOptions(false);
  };

  const closePayment = () => {
    setSelectedTerm(null);
    setPaymentAmount("");
    setPaymentMethod("");
    setShowPaymentOptions(false);
  };

  const handleAmountChange = (value: string) => {
    setPaymentAmount(value);
    setPaymentMethod("");
    setShowPaymentOptions(false);
  };

  const handleProceed = () => {
    const amount = Number(paymentAmount);

    if (!amount || amount <= 0) {
      alert("Please enter a valid amount.");
      return;
    }

    if (amount > remainingDue) {
      alert("Amount cannot exceed the remaining term fee.");
      return;
    }

    setShowPaymentOptions(true);
  };

  const handlePayment = () => {
    if (!selectedTerm || !selectedTermData || !paymentMethod) {
      alert("Please select a payment method.");
      return;
    }

    const amount = Number(paymentAmount);

    if (!amount || amount <= 0 || amount > remainingDue) {
      alert("Please enter a valid payment amount.");
      return;
    }

    const newPayment: Payment = {
      id: Date.now(),
      amount,
      date: new Date().toLocaleDateString("en-IN"),
      method: paymentMethod,
    };

    setTerms((previousTerms) =>
      previousTerms.map((term) =>
        term.term === selectedTerm
          ? {
              ...term,
              paid: term.paid + amount,
              payments: [...term.payments, newPayment],
            }
          : term
      )
    );

    alert("Payment Successful!");

    closePayment();
  };

  return (
    <div className="fee-module">

      {/* HEADER */}

      <div className="fee-module-header">
        <div>
          <h1>Fees Management</h1>
          <p>Student fee details and payment information</p>
        </div>

        <div className="fee-profile">
          <div className="fee-avatar">
            {studentInfo.name ? studentInfo.name.charAt(0).toUpperCase() : "S"}
          </div>

          <div>
            <h3>{studentInfo.name || "Student"}</h3>
            <p>Student ID: {studentInfo.studentId || "—"}</p>
            <p>Class: {studentInfo.className || "—"}</p>
          </div>
        </div>
      </div>

      {/* FEE STRUCTURE */}

      <section className="fee-structure">
        <h2>Fee Structure</h2>

        <p>Academic Year 2025 - 2026 | {studentInfo.className || "—"}</p>

        <div className="fee-types">
          <div className="fee-type">
            <span>Tuition Fee</span>
            <strong>₹{formatMoney(tuitionFee)}</strong>
          </div>

          <div className="fee-type">
            <span>Transport Fee</span>
            <strong>₹{formatMoney(transportFee)}</strong>
          </div>

          <div className="fee-type">
            <span>Total Annual Fee</span>
            <strong>₹{formatMoney(totalFee)}</strong>
          </div>
        </div>
      </section>

      {/* SUMMARY */}

      <section className="fee-summary">

        <div className="fee-summary-card total">
          <span>Total Fee</span>
          <h2>₹{formatMoney(totalFee)}</h2>
        </div>

        <div className="fee-summary-card paid">
          <span>Total Paid</span>
          <h2>₹{formatMoney(totalPaid)}</h2>
        </div>

        <div className="fee-summary-card due">
          <span>Total Due</span>
          <h2>₹{formatMoney(totalDue)}</h2>
        </div>

      </section>

      {/* TERM BREAKDOWN */}

      <section className="terms-section">
        <h2>4-Term Fee Breakdown</h2>

        <div className="terms-grid">

          {terms.map((term) => {
            const due = term.amount - term.paid;

            const status =
              due === 0
                ? "Paid"
                : term.paid > 0
                  ? "Partially Paid"
                  : "Pending";

            return (
              <div
                className={`term-card ${
                  due === 0 ? "completed" : ""
                }`}
                key={term.term}
              >

                <div className="term-title">
                  <h3>Term {term.term} Fee</h3>

                  <span
                    className={
                      due === 0
                        ? "paid-badge"
                        : term.paid > 0
                          ? "partial-badge"
                          : "pending-badge"
                    }
                  >
                    {status}
                  </span>
                </div>

                <h2 className="term-amount">
                  ₹{formatMoney(term.amount)}
                </h2>

                <div className="term-payment-info">
                  <div>
                    <span>Paid</span>
                    <strong>₹{formatMoney(term.paid)}</strong>
                  </div>

                  <div>
                    <span>Remaining</span>
                    <strong>₹{formatMoney(due)}</strong>
                  </div>
                </div>

                <div className="term-progress">
                  <div
                    className="term-progress-fill"
                    style={{
                      width: `${(term.paid / term.amount) * 100}%`,
                    }}
                  />
                </div>

                {due > 0 && (
                  <button
                    className="pay-button"
                    onClick={() => openPayment(term.term)}
                  >
                    Pay Term {term.term}
                  </button>
                )}

                {due === 0 && (
                  <div className="paid-message">
                    Payment Completed
                  </div>
                )}

                <div className="term-history">
                  <h4>Payment Details</h4>

                  {term.payments.length === 0 ? (
                    <p>No payment received yet</p>
                  ) : (
                    term.payments.map((payment) => (
                      <div
                        className="term-payment-row"
                        key={payment.id}
                      >
                        <span>{payment.date}</span>
                        <strong>
                          ₹{formatMoney(payment.amount)}
                        </strong>
                        <span>{payment.method}</span>
                      </div>
                    ))
                  )}
                </div>

              </div>
            );
          })}

        </div>
      </section>

      {/* OUTSTANDING */}

      <section className="fee-outstanding">
        <h3>Total Outstanding Balance</h3>

        <h2>₹{formatMoney(totalDue)}</h2>

        <p>
          {totalDue === 0
            ? "All fees have been paid."
            : "Please clear your outstanding dues before the deadline."}
        </p>
      </section>

      {/* PAYMENT MODAL */}

      {selectedTerm !== null && selectedTermData && (
        <div className="fee-modal-overlay">

          <div className="fee-modal">

            <div className="fee-modal-header">
              <div>
                <h2>Make Payment</h2>
                <p>Term {selectedTerm} Fee</p>
              </div>

              <button
                className="fee-modal-close"
                onClick={closePayment}
              >
                ×
              </button>
            </div>

            <div className="fee-modal-details">

              <div>
                <span>Total Term Fee</span>
                <strong>
                  ₹{formatMoney(selectedTermData.amount)}
                </strong>
              </div>

              <div>
                <span>Already Paid</span>
                <strong className="green">
                  ₹{formatMoney(selectedTermData.paid)}
                </strong>
              </div>

              <div>
                <span>Remaining Due</span>
                <strong className="red">
                  ₹{formatMoney(remainingDue)}
                </strong>
              </div>

            </div>

            <label className="fee-amount-label">
              Enter Payment Amount
            </label>

            <input
              type="number"
              className="fee-amount-input"
              placeholder="Enter amount in rupees"
              value={paymentAmount}
              min="1"
              max={remainingDue}
              onChange={(e) => handleAmountChange(e.target.value)}
            />

            <p className="fee-maximum">
              Maximum payable amount: ₹{formatMoney(remainingDue)}
            </p>

            {!showPaymentOptions ? (
              <button
                className="fee-confirm-button"
                onClick={handleProceed}
              >
                Proceed
              </button>
            ) : (
              <div className="upi-options">

                <h3>Select Payment Method</h3>

                <button
                  className={`upi-option ${
                    paymentMethod === "UPI" ? "selected" : ""
                  }`}
                  onClick={() => setPaymentMethod("UPI")}
                >
                  <span>UPI</span>
                  <small>Google Pay, PhonePe, Paytm</small>
                </button>

                {paymentMethod === "UPI" && (
                  <div className="upi-placeholder">
                    <p>UPI Payment Selected</p>
                    <small>
                      This is a demo payment. No real money will be transferred.
                    </small>
                  </div>
                )}

                <button
                  className="fee-confirm-button"
                  disabled={!paymentMethod}
                  onClick={handlePayment}
                >
                  Confirm Payment
                </button>

              </div>
            )}

            <button
              className="fee-cancel-button"
              onClick={closePayment}
            >
              Cancel
            </button>

          </div>
        </div>
      )}

    </div>
  );
}
