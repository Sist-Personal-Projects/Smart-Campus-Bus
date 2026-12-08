import Badge from "@/components/ui/Badge";
import styles from "./AlertCard.module.css";

export default function AlertCard({ alert, className = "" }) {
  if (!alert) return null;

  const getPriorityVariant = (priority) => {
    switch (priority) {
      case "critical":
        return "danger";
      case "warning":
        return "moderate";
      default:
        return "primary";
    }
  };

  const formattedDate = new Date(alert.createdAt).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className={`${styles.card} ${styles[alert.priority] || styles.informational} ${className}`}>
      <div className={styles.header}>
        <div className={styles.metaRow}>
          <Badge variant={getPriorityVariant(alert.priority)} size="sm">
            {alert.priority}
          </Badge>
          <span className={styles.date}>{formattedDate}</span>
        </div>
        <h3 className={styles.title}>{alert.title}</h3>
      </div>

      <p className={styles.message}>{alert.message}</p>

      {(alert.busId || alert.routeId) && (
        <div className={styles.tags}>
          {alert.busId && <span className={styles.tag}>🚌 Bus: {alert.busId}</span>}
          {alert.routeId && <span className={styles.tag}>🛣️ Route: {alert.routeId}</span>}
        </div>
      )}
    </div>
  );
}
