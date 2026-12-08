"use client";

import styles from "./Input.module.css";

export default function Input({
  label,
  error,
  helperText,
  iconLeft,
  iconRight,
  type = "text",
  as = "input", // input | select | textarea
  className = "",
  containerClassName = "",
  id,
  children,
  ...props
}) {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);

  return (
    <div className={`${styles.container} ${containerClassName}`}>
      {label && (
        <label htmlFor={inputId} className={styles.label}>
          {label}
        </label>
      )}

      <div className={styles.inputWrapper}>
        {iconLeft && <span className={styles.iconLeft}>{iconLeft}</span>}

        {as === "select" ? (
          <select
            id={inputId}
            className={`${styles.input} ${styles.select} ${iconLeft ? styles.hasIconLeft : ""} ${iconRight ? styles.hasIconRight : ""} ${error ? styles.hasError : ""} ${className}`}
            {...props}
          >
            {children}
          </select>
        ) : as === "textarea" ? (
          <textarea
            id={inputId}
            className={`${styles.input} ${styles.textarea} ${iconLeft ? styles.hasIconLeft : ""} ${iconRight ? styles.hasIconRight : ""} ${error ? styles.hasError : ""} ${className}`}
            {...props}
          />
        ) : (
          <input
            id={inputId}
            type={type}
            className={`${styles.input} ${iconLeft ? styles.hasIconLeft : ""} ${iconRight ? styles.hasIconRight : ""} ${error ? styles.hasError : ""} ${className}`}
            {...props}
          />
        )}

        {iconRight && <span className={styles.iconRight}>{iconRight}</span>}
      </div>

      {error && <p className={styles.errorText}>{error}</p>}
      {!error && helperText && <p className={styles.helperText}>{helperText}</p>}
    </div>
  );
}
