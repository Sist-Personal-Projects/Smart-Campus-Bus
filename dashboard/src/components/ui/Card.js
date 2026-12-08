import styles from "./Card.module.css";

export default function Card({
  children,
  title,
  subtitle,
  action,
  footer,
  elevated = false,
  hoverable = false,
  padding = "md", // none | sm | md | lg
  className = "",
  onClick,
  ...props
}) {
  const classNames = [
    styles.card,
    styles[`pad-${padding}`],
    elevated ? styles.elevated : "",
    hoverable ? styles.hoverable : "",
    onClick ? styles.clickable : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={classNames} onClick={onClick} {...props}>
      {(title || subtitle || action) && (
        <div className={styles.header}>
          <div className={styles.headerText}>
            {title && <h3 className={styles.title}>{title}</h3>}
            {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
          </div>
          {action && <div className={styles.action}>{action}</div>}
        </div>
      )}
      <div className={styles.body}>{children}</div>
      {footer && <div className={styles.footer}>{footer}</div>}
    </div>
  );
}
