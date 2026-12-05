import React from "react";

export interface Option {
  label: string;
  value: string | number;
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  options: (Option | string)[];
  error?: string;
  helperText?: string;
  required?: boolean;
  placeholder?: string;
}

export const Select: React.FC<SelectProps> = ({
  label,
  options,
  error,
  helperText,
  required = false,
  placeholder = "Select an option",
  className = "",
  id,
  value,
  ...props
}) => {
  const selectId = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);

  return (
    <div className={`form-group ${error ? "has-error" : ""}`}>
      {label && (
        <label htmlFor={selectId} className="form-label">
          {label} {required && <span className="required-star">*</span>}
        </label>
      )}

      <div className="select-wrapper">
        <select
          id={selectId}
          value={value}
          className={`form-select ${className}`}
          {...props}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((opt, index) => {
            const optVal = typeof opt === "string" ? opt : opt.value;
            const optLabel = typeof opt === "string" ? opt : opt.label;
            return (
              <option key={index} value={optVal}>
                {optLabel}
              </option>
            );
          })}
        </select>
      </div>

      {error ? (
        <p className="form-error-msg">{error}</p>
      ) : helperText ? (
        <p className="form-helper-msg">{helperText}</p>
      ) : null}
    </div>
  );
};

export default Select;
