import React from "react";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  required?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  helperText,
  required = false,
  leftIcon,
  rightIcon,
  className = "",
  id,
  ...props
}) => {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);

  return (
    <div className={`form-group ${error ? "has-error" : ""}`}>
      {label && (
        <label htmlFor={inputId} className="form-label">
          {label} {required && <span className="required-star">*</span>}
        </label>
      )}

      <div className="input-wrapper">
        {leftIcon && <span className="input-left-icon">{leftIcon}</span>}
        <input
          id={inputId}
          className={`form-input ${leftIcon ? "has-left-icon" : ""} ${
            rightIcon ? "has-right-icon" : ""
          } ${className}`}
          {...props}
        />
        {rightIcon && <span className="input-right-icon">{rightIcon}</span>}
      </div>

      {error ? (
        <p className="form-error-msg">{error}</p>
      ) : helperText ? (
        <p className="form-helper-msg">{helperText}</p>
      ) : null}
    </div>
  );
};

export default Input;
