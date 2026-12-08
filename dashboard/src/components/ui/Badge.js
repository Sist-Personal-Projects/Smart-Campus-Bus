import styles from "./Badge.module.css";

export default function Badge({
  children,
  variant = "neutral", // available | moderate | crowded | full | active | delayed | out_of_service | primary | neutral
  size = "md", // sm | md
  dot = false,
  className = "",
  ...props
}) {
  return (
    <span
      className={`${styles.badge} ${styles[variant] || styles.neutral} ${styles[size]} ${className}`}
      {...props}
    >
      {dot && <span className={styles.dot} aria-hidden="true" />}
      {children}
    </span>
  );
}
