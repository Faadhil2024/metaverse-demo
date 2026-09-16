"use client";

import React, { useEffect, useMemo, useState } from "react";
import styles from "./credit-card-form.module.css";

type CardState = {
  number: string; // raw digits (no spaces)
  holder: string; // uppercase
  month: string; // "01".."12" or ""
  year: string; // "2025".."2034" or ""
  cvv: string; // up to 4
};

type CardValidity = {
  number: boolean; // passes Luhn & length >= 13
  holder: boolean; // >= 2 chars
  month: boolean; // 01..12
  year: boolean; // >= current year (and not in the past this year)
  cvv: boolean; // 3-4 digits
  allValid: boolean;
};

type CardBrand = "visa" | "mastercard";

type Props = {
  defaultNumber?: string;
  defaultHolder?: string;
  defaultMonth?: string;
  defaultYear?: string;
  defaultCVV?: string;
  /** Mask digits 5..12 with * on the card front */
  maskMiddle?: boolean;
  /** Gradient accent rings on the card */
  ring1?: string;
  ring2?: string;
  /** Logo shown on the card */
  brand?: CardBrand;
  /** Title printed on the card */
  cardTitle?: string;
  /** Put the visual card on the right of the form (default: left) */
  cardOnRight?: boolean;
  showSubmit?: boolean;
  submitLabel?: string;
  submitting?: boolean;
  onChange?: (state: CardState, validity: CardValidity) => void;
  onSubmit?: (state: CardState, validity: CardValidity) => void;
  className?: string;
};

function formatNumberSpaces(num: string) {
  return num.replace(/\s+/g, "").replace(/(\d{4})(?=\d)/g, "$1 ");
}
function clampDigits(value: string, maxLen: number) {
  return value.replace(/\D/g, "").slice(0, maxLen);
}
function luhn(digits: string) {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let n = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
  }
  return digits.length > 0 && sum % 10 === 0;
}

function BrandLogo({ brand }: { brand: CardBrand }) {
  if (brand === "visa") {
    return (
      <svg xmlns="http://www.w3.org/2000/svg" height="24" width="60" viewBox="0 0 120 40" aria-label="Visa">
        <text x="0" y="32" fontFamily="Arial Black, Arial, sans-serif" fontWeight="900" fontStyle="italic" fontSize="38" fill="#fff" letterSpacing="-1">
          VISA
        </text>
      </svg>
    );
  }
  return (
    <svg xmlns="http://www.w3.org/2000/svg" height="40" width="60" viewBox="-96 -98.908 832 593.448" aria-label="Mastercard">
      <path fill="#ff5f00" d="M224.833 42.298h190.416v311.005H224.833z" />
      <path d="M244.446 197.828a197.448 197.448 0 0175.54-155.475 197.777 197.777 0 100 311.004 197.448 197.448 0 01-75.54-155.53z" fill="#eb001b" />
      <path d="M640 197.828a197.777 197.777 0 01-320.015 155.474 197.777 197.777 0 000-311.004A197.777 197.777 0 01640 197.773z" fill="#f79e1b" />
    </svg>
  );
}

const CreditCardForm = ({
  defaultNumber = "",
  defaultHolder = "",
  defaultMonth = "",
  defaultYear = "",
  defaultCVV = "",
  maskMiddle = true,
  ring1 = "#ff6be7",
  ring2 = "#7288ff",
  brand = "mastercard",
  cardTitle = "CreditCard",
  cardOnRight = false,
  showSubmit = true,
  submitLabel = "Submit",
  submitting = false,
  onChange,
  onSubmit,
  className = "",
}: Props) => {
  const [number, setNumber] = useState(clampDigits(defaultNumber, 19));
  const [holder, setHolder] = useState(defaultHolder.toUpperCase());
  const [month, setMonth] = useState(defaultMonth);
  const [year, setYear] = useState(defaultYear);
  const [cvv, setCVV] = useState(clampDigits(defaultCVV, 4));
  const [focusField, setFocusField] = useState<null | "number" | "holder" | "expire" | "cvv">(null);

  const flip = focusField === "cvv";
  const years = useMemo(() => {
    const start = new Date().getFullYear();
    return Array.from({ length: 10 }, (_, i) => String(start + i));
  }, []);

  const validity: CardValidity = useMemo(() => {
    const now = new Date();
    const numberValid = number.length >= 13 && luhn(number);
    const holderValid = holder.trim().length >= 2;
    const monthValid = !!month && +month >= 1 && +month <= 12;
    const yearValid =
      !!year && +year >= now.getFullYear() && !(+year === now.getFullYear() && monthValid && +month < now.getMonth() + 1);
    const cvvValid = /^\d{3,4}$/.test(cvv);
    return {
      number: numberValid,
      holder: holderValid,
      month: monthValid,
      year: yearValid,
      cvv: cvvValid,
      allValid: numberValid && holderValid && monthValid && yearValid && cvvValid,
    };
  }, [number, holder, month, year, cvv]);

  useEffect(() => {
    onChange?.({ number, holder, month, year, cvv }, validity);
  }, [number, holder, month, year, cvv, validity, onChange]);

  const displayDigits = useMemo(() => number.slice(0, 16).split(""), [number]);
  const displayedSlots = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => {
        const filed = i < displayDigits.length;
        const shouldMask = maskMiddle && i >= 4 && i <= 11;
        return { textTop: filed ? (shouldMask ? "*" : displayDigits[i]) : "#", filed };
      }),
    [displayDigits, maskMiddle],
  );

  const ringStyle = { "--ring1": ring1, "--ring2": ring2 } as React.CSSProperties;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit?.({ number, holder, month, year, cvv }, validity);
  };

  return (
    <section className={`${styles.ccp} ${className}`}>
      <div className={`${styles.wrap} ${cardOnRight ? styles.cardRight : ""}`}>
        {/* CARD */}
        <div className={styles.cardCol}>
          <section className={`${styles.card} ${flip ? styles.flip : ""}`} aria-hidden="true">
            <section className={styles.cardFront} style={ringStyle}>
              <div className={styles.header}>
                <div>{cardTitle}</div>
                <BrandLogo brand={brand} />
              </div>

              <div className={styles.number}>
                {displayedSlots.map((slot, idx) => (
                  <span key={idx} className={styles.slot}>
                    <span className={`${styles.digit} ${slot.filed ? styles.filed : ""}`}>
                      <span className={styles.row}>#</span>
                      <span className={styles.row}>{slot.textTop}</span>
                    </span>
                  </span>
                ))}
              </div>

              <div className={styles.footer}>
                <div className={styles.holder}>
                  <div className={styles.sectionTitle}>Card Holder</div>
                  <div>{holder || "NAME ON CARD"}</div>
                </div>
                <div>
                  <div className={styles.sectionTitle}>Expires</div>
                  <span>{month || "MM"}</span>/<span>{year ? year.slice(-2) : "YY"}</span>
                </div>
              </div>
            </section>

            <section className={styles.cardBack} style={ringStyle}>
              <div className={styles.hideLine} />
              <div className={styles.cvv}>
                <span>CVV</span>
                <div className={styles.cvvField}>{"*".repeat(cvv.length)}</div>
              </div>
            </section>
          </section>
        </div>

        {/* FORM */}
        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <div>
            <label htmlFor="cc-number">Card Number</label>
            <input
              id="cc-number"
              inputMode="numeric"
              autoComplete="cc-number"
              placeholder="1234 5678 9012 3456"
              value={formatNumberSpaces(number)}
              onChange={(e) => setNumber(clampDigits(e.target.value, 19))}
              onFocus={() => setFocusField("number")}
              onBlur={() => setFocusField(null)}
              aria-invalid={number.length > 0 && !validity.number}
            />
            {!validity.number && number.length >= 13 && <small className={styles.err}>Card number looks invalid</small>}
          </div>

          <div>
            <label htmlFor="cc-holder">Card Holder</label>
            <input
              id="cc-holder"
              type="text"
              autoComplete="cc-name"
              placeholder="JANE DOE"
              value={holder}
              onChange={(e) => setHolder(e.target.value.toUpperCase())}
              onFocus={() => setFocusField("holder")}
              onBlur={() => setFocusField(null)}
              aria-invalid={holder.length > 0 && !validity.holder}
            />
          </div>

          <div className={styles.group}>
            <div className={styles.expiry}>
              <label htmlFor="cc-month">Expiration Date</label>
              <div className={styles.date}>
                <select
                  id="cc-month"
                  value={month}
                  onChange={(e) => setMonth(e.target.value)}
                  onFocus={() => setFocusField("expire")}
                  onBlur={() => setFocusField(null)}
                  aria-invalid={month.length > 0 && !validity.month}
                >
                  <option value="" disabled>Month</option>
                  {Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0")).map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
                <select
                  id="cc-year"
                  aria-label="Expiration year"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  onFocus={() => setFocusField("expire")}
                  onBlur={() => setFocusField(null)}
                  aria-invalid={year.length > 0 && !validity.year}
                >
                  <option value="" disabled>Year</option>
                  {years.map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>
              {month && year && !validity.year && <small className={styles.err}>That card has expired</small>}
            </div>

            <div className={styles.cvvBox}>
              <label htmlFor="cc-cvv">CVV</label>
              <input
                id="cc-cvv"
                inputMode="numeric"
                autoComplete="cc-csc"
                placeholder="***"
                value={cvv}
                onChange={(e) => setCVV(clampDigits(e.target.value, 4))}
                onFocus={() => setFocusField("cvv")}
                onBlur={() => setFocusField(null)}
                aria-invalid={cvv.length > 0 && !validity.cvv}
              />
            </div>
          </div>

          {showSubmit && (
            <button className={styles.submit} type="submit" disabled={!validity.allValid || submitting} aria-disabled={!validity.allValid || submitting}>
              {submitting ? "Authorizing…" : validity.allValid ? submitLabel : "Complete all fields"}
            </button>
          )}
        </form>
      </div>
    </section>
  );
};

export { CreditCardForm };
export type { CardState, CardValidity, CardBrand };
