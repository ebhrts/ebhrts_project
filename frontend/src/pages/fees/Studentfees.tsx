
import { useEffect, useState } from "react";
import {
  addPayment,
  getCurrentStudentForFees,
  getPaymentHistory,
  getStudentFees,
  type PaymentResponse,
  type StudentFee,
} from "../../services/fees";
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

function buildTermsFromFee(
  currentFee: StudentFee,
  history: PaymentResponse[]
): Term[] {
  const totalFeeValue = Number(currentFee.totalFee || 0);
  const baseTermAmount = Math.floor((totalFeeValue * 100) / 4) / 100;
  const term4Amount = Number((totalFeeValue - baseTermAmount * 3).toFixed(2));
  const recordTermPaid = [
    Number(currentFee.term1Paid ?? 0),
    Number(currentFee.term2Paid ?? 0),
    Number(currentFee.term3Paid ?? 0),
    Number(currentFee.term4Paid ?? 0),
  ];

  return [1, 2, 3, 4].map((termNum) => {
    const termAmount = termNum === 4 ? term4Amount : baseTermAmount;
    const termPayments: Payment[] = history
      .filter((p) => p.termNumber === termNum)
      .map((p) => ({
        id: p.id,
        amount: Number(p.amount),
        date: p.paymentDate,
        method: p.paymentMethod,
      }));

    const paymentsSum = Number(
      termPayments.reduce((sum, p) => sum + p.amount, 0).toFixed(2)
    );
    const paidFromFeeRecord = Number((recordTermPaid[termNum - 1] || 0).toFixed(2));
    const paid = Math.max(paidFromFeeRecord, paymentsSum);

    const displayPayments = [...termPayments];
    const teacherRecordedDelta = Number((paid - paymentsSum).toFixed(2));
    if (teacherRecordedDelta > 0) {
      displayPayments.unshift({
        id: -termNum,
        amount: teacherRecordedDelta,
        date: "Updated by Teacher",
        method: "Recorded",
      });
    }

    return {
      term: termNum,
      amount: termAmount,
      paid,
      payments: displayPayments,
    };
  });
}

async function fetchStudentFeeSnapshot() {
  const profile = await getCurrentStudentForFees();
  if (!profile?.id) return null;

  const fees = await getStudentFees(Number(profile.id));
  if (!Array.isArray(fees) || fees.length === 0) {
    return { profile, currentFee: null, history: [] as PaymentResponse[] };
  }

  const currentFee = fees.reduce(
    (latest, item) => (item.id > latest.id ? item : latest),
    fees[0]
  );
  const history = await getPaymentHistory(currentFee.id).catch(() => []);
  return { profile, currentFee, history };
}

export default function StudentFees() {
  const [studentInfo, setStudentInfo] = useState({
    name: "",
    studentId: "",
    className: "",
  });
  const [feeId, setFeeId] = useState<number | null>(null);
  const [academicYear, setAcademicYear] = useState("");
  const [tuitionFee, setTuitionFee] = useState(0);
  const [transportFee, setTransportFee] = useState(0);
  const totalFee = tuitionFee + transportFee;

  const [terms, setTerms] = useState<Term[]>([]);

  useEffect(() => {
    let active = true;

    const loadSnapshot = () => {
      fetchStudentFeeSnapshot()
        .then((snapshot) => {
          if (!active || !snapshot) return;
          const { profile, currentFee, history } = snapshot;

          setStudentInfo({
            name: `${profile.firstName || ""} ${profile.lastName || ""}`.trim(),
            studentId: String(profile.idNumber || profile.id),
            className: profile.studentClass || "",
          });

          if (!currentFee) {
            setFeeId(null);
            setAcademicYear("");
            setTuitionFee(0);
            setTransportFee(0);
            setTerms([]);
            return;
          }

          setFeeId(currentFee.id);
          setAcademicYear(currentFee.academicYear || "");
          setTuitionFee(Number(currentFee.tuitionFee || 0));
          setTransportFee(Number(currentFee.transportFee || 0));
          setTerms(buildTermsFromFee(currentFee, history));
        })
        .catch(() => {
          // Keep empty state on error
        });
    };

    loadSnapshot();
    const handleFocus = () => loadSnapshot();
    window.addEventListener("focus", handleFocus);

    return () => {
      active = false;
      window.removeEventListener("focus", handleFocus);
    };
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

  const handlePayment = async () => {
    if (!selectedTerm || !selectedTermData || !paymentMethod) {
      alert("Please select a payment method.");
      return;
    }

    const amount = Number(paymentAmount);

    if (!amount || amount <= 0 || amount > remainingDue) {
      alert("Please enter a valid payment amount.");
      return;
    }

    try {
      if (feeId !== null) {
        await addPayment(feeId, {
          termNumber: selectedTerm,
          amount,
          paymentMethod,
        });
        const snapshot = await fetchStudentFeeSnapshot();
        if (snapshot?.currentFee) {
          setFeeId(snapshot.currentFee.id);
          setAcademicYear(snapshot.currentFee.academicYear || "");
          setTuitionFee(Number(snapshot.currentFee.tuitionFee || 0));
          setTransportFee(Number(snapshot.currentFee.transportFee || 0));
          setTerms(buildTermsFromFee(snapshot.currentFee, snapshot.history));
        }
      } else {
        const savedPayment: Payment = {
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
                  paid: term.paid + savedPayment.amount,
                  payments: [...term.payments, savedPayment],
                }
              : term
          )
        );
      }

      alert("Payment Successful!");
      closePayment();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Payment failed.");
    }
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

        <p>Academic Year {academicYear || "2025 - 2026"} | {studentInfo.className || "—"}</p>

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
            const due = Math.max(Number((term.amount - term.paid).toFixed(2)), 0);

            const status =
              term.amount === 0
                ? "Pending"
                : due === 0
                  ? "Paid"
                  : term.paid > 0
                    ? "Partially Paid"
                    : "Pending";

            return (
              <div
                className={`term-card ${
                  term.amount > 0 && due === 0 ? "completed" : ""
                }`}
                key={term.term}
              >

                <div className="term-title">
                  <h3>Term {term.term} Fee</h3>

                  <span
                    className={
                      term.amount > 0 && due === 0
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
                      width: `${term.amount > 0 ? Math.min((term.paid / term.amount) * 100, 100) : 0}%`,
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

                {term.amount > 0 && due === 0 && (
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
