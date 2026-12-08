import styles from "./Spinner.module.css";

export default function Spinner({
  size = "md", // sm | md | lg
  color = "primary", // primary | white | accent
  label = "Loading...",
  className = "",
}) {
  return (
    <div className={`${styles.wrapper} ${className}`} role="status" aria-label={label}>
      <span className={`${styles.spinner} ${styles[size]} ${styles[color]}`} />
      {label && <span className={styles.label}>{label}</span>}
    </div>
  );
}
