
import { useState } from "react";
import "./Student-fees.css";

// ======================================================
// MODULE 1: PAYMENT INTERFACE
// Purpose: Defines the structure of payment information
// ======================================================

interface Payment {
  id: number;
  amount: number;
  date: string;
  method: string;
}

// ======================================================
// MODULE 2: TERM INTERFACE
// Purpose: Defines the structure of each fee term
// ======================================================

interface Term {
  term: number;
  amount: number;
  paid: number;
  payments: Payment[];
}

// ======================================================
// MAIN COMPONENT: STUDENT FEES MANAGEMENT
// ======================================================

export default function StudentFees() {

  // ====================================================
  // MODULE 3: FEE STRUCTURE AND CALCULATION
  // Purpose: Calculates annual fee and individual term fee
  // ====================================================

  const tuitionFee = 35000;
  const transportFee = 15000;

  const totalFee = tuitionFee + transportFee;
  const termAmount = totalFee / 4;


  // ====================================================
  // MODULE 4: TERM INITIALIZATION AND STATE MANAGEMENT
  // Purpose: Initializes four terms and manages their data
  // ====================================================

  const [terms, setTerms] = useState<Term[]>([
    { term: 1, amount: termAmount, paid: 0, payments: [] },
    { term: 2, amount: termAmount, paid: 0, payments: [] },
    { term: 3, amount: termAmount, paid: 0, payments: [] },
    { term: 4, amount: termAmount, paid: 0, payments: [] },
  ]);


  // ====================================================
  // MODULE 5: PAYMENT STATE MANAGEMENT
  // Purpose: Stores selected term and payment information
  // ====================================================

  const [selectedTerm, setSelectedTerm] =
    useState<number | null>(null);

  const [paymentAmount, setPaymentAmount] = useState("");

  const [paymentMethod, setPaymentMethod] = useState("");

  const [showPaymentOptions, setShowPaymentOptions] =
    useState(false);


  // ====================================================
  // MODULE 6: TOTAL PAID AND TOTAL DUE CALCULATION
  // Purpose: Calculates total paid and pending fee
  // ====================================================

  const totalPaid = terms.reduce(
    (sum, term) => sum + term.paid,
    0
  );

  const totalDue = totalFee - totalPaid;


  // ====================================================
  // MODULE 7: CURRENCY FORMATTING
  // Purpose: Formats amounts in Indian number format
  // ====================================================

  const formatMoney = (amount: number) =>
    amount.toLocaleString("en-IN");


  // ====================================================
  // MODULE 8: SELECTED TERM RETRIEVAL
  // Purpose: Finds the currently selected term details
  // ====================================================

  const selectedTermData = terms.find(
    (term) => term.term === selectedTerm
  );


  // ====================================================
  // MODULE 9: REMAINING DUE CALCULATION
  // Purpose: Calculates pending amount for selected term
  // ====================================================

  const remainingDue = selectedTermData
    ? selectedTermData.amount - selectedTermData.paid
    : 0;


  // ====================================================
  // MODULE 10: OPEN PAYMENT FUNCTION
  // Purpose: Opens payment modal for selected term
  // ====================================================

  const openPayment = (termNumber: number) => {
    setSelectedTerm(termNumber);
    setPaymentAmount("");
    setPaymentMethod("");
    setShowPaymentOptions(false);
  };


  // ====================================================
  // MODULE 11: CLOSE PAYMENT FUNCTION
  // Purpose: Closes modal and resets payment information
  // ====================================================

  const closePayment = () => {
    setSelectedTerm(null);
    setPaymentAmount("");
    setPaymentMethod("");
    setShowPaymentOptions(false);
  };


  // ====================================================
  // MODULE 12: PAYMENT AMOUNT CHANGE
  // Purpose: Updates entered amount and resets old selection
  // ====================================================

  const handleAmountChange = (value: string) => {
    setPaymentAmount(value);
    setPaymentMethod("");
    setShowPaymentOptions(false);
  };


  // ====================================================
  // MODULE 13: PAYMENT VALIDATION AND PROCEED
  // Purpose: Validates amount before showing payment options
  // ====================================================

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


  // ====================================================
  // MODULE 14: PAYMENT PROCESSING
  // Purpose: Creates payment record and updates selected term
  // ====================================================

  const handlePayment = () => {

    // Validate selected term and payment method
    if (!selectedTerm || !selectedTermData || !paymentMethod) {
      alert("Please select a payment method.");
      return;
    }

    // Validate payment amount
    const amount = Number(paymentAmount);

    if (!amount || amount <= 0 || amount > remainingDue) {
      alert("Please enter a valid payment amount.");
      return;
    }

    // Create new payment record
    const newPayment: Payment = {
      id: Date.now(),
      amount,
      date: new Date().toLocaleDateString("en-IN"),
      method: paymentMethod,
    };

    // Update only the selected term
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

    // Close modal after payment
    closePayment();
  };


  // ====================================================
  // MODULE 15: MAIN UI AND STUDENT PROFILE
  // Purpose: Displays page heading and student information
  // ====================================================

  return (
    <div className="fee-module">

      {/* MODULE 15: STUDENT PROFILE AND HEADER */}

      <div className="fee-module-header">
        <div>
          <h1>Fees Management</h1>
          <p>Student fee details and payment information</p>
        </div>

        <div className="fee-profile">
          <div className="fee-avatar">A</div>

          <div>
            <h3>Anusha Kalluru</h3>
            <p>Student ID: STU2026001</p>
            <p>Class: 10th Grade</p>
          </div>
        </div>
      </div>


      {/* =================================================
          MODULE 16: FEE STRUCTURE DISPLAY
          Purpose: Displays tuition, transport and annual fee
      ================================================= */}

      <section className="fee-structure">
        <h2>Fee Structure</h2>

        <p>Academic Year 2025 - 2026 | 10th Grade</p>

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


      {/* =================================================
          MODULE 17: FEE SUMMARY DISPLAY
          Purpose: Displays total, paid and due amounts
      ================================================= */}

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


      {/* =================================================
          MODULE 18: TERM BREAKDOWN AND PAYMENT STATUS
          Purpose: Displays four terms and their payment status
      ================================================= */}

      <section className="terms-section">
        <h2>4-Term Fee Breakdown</h2>

        <div className="terms-grid">

          {terms.map((term) => {

            // Calculate remaining amount
            const due = term.amount - term.paid;

            // Determine payment status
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

                {/* MODULE 19: TERM STATUS DISPLAY */}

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


                {/* MODULE 20: TERM PAYMENT DETAILS */}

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


                {/* MODULE 21: PAYMENT PROGRESS BAR */}

                <div className="term-progress">
                  <div
                    className="term-progress-fill"
                    style={{
                      width: `${(term.paid / term.amount) * 100}%`,
                    }}
                  />
                </div>


                {/* MODULE 22: TERM PAYMENT BUTTON */}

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


                {/* MODULE 23: PAYMENT HISTORY */}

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


      {/* =================================================
          MODULE 24: OUTSTANDING BALANCE
          Purpose: Displays overall pending fee
      ================================================= */}

      <section className="fee-outstanding">
        <h3>Total Outstanding Balance</h3>

        <h2>₹{formatMoney(totalDue)}</h2>

        <p>
          {totalDue === 0
            ? "All fees have been paid."
            : "Please clear your outstanding dues before the deadline."}
        </p>
      </section>


      {/* =================================================
          MODULE 25: PAYMENT MODAL
          Purpose: Displays payment popup for selected term
      ================================================= */}

      {selectedTerm !== null && selectedTermData && (
        <div className="fee-modal-overlay">

          <div className="fee-modal">

            {/* MODULE 26: PAYMENT MODAL HEADER */}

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


            {/* MODULE 27: PAYMENT DETAILS DISPLAY */}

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


            {/* MODULE 28: PAYMENT AMOUNT INPUT */}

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


            {/* MODULE 29: PAYMENT OPTIONS AND CONFIRMATION */}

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


            {/* MODULE 30: CANCEL PAYMENT */}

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
