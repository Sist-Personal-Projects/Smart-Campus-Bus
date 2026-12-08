import { getOccupancyStatus } from "@/lib/occupancy";
import Badge from "@/components/ui/Badge";
import styles from "./OccupancyBadge.module.css";

export default function OccupancyBadge({
  percentage = 0,
  passengerCount,
  capacity,
  showRecommendation = false,
  showCount = false,
  size = "md",
  className = "",
}) {
  const statusInfo = getOccupancyStatus(percentage);
  const categoryLabel = (statusInfo.label || "Low").toUpperCase();

  return (
    <div className={`${styles.container} ${className}`}>
      <Badge variant={statusInfo.status} size={size} dot>
        {categoryLabel}
      </Badge>

      {showRecommendation && (
        <span className={styles.recommendation}>
          {statusInfo.recommendation}
        </span>
      )}
    </div>
  );
}
