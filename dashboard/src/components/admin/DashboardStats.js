import styles from "./DashboardStats.module.css";

export default function DashboardStats({
  totalBuses = 5,
  activeBuses = 4,
  passengerCount = 114,
  totalCapacity = 235,
  avgOccupancy = 52,
  onTimeRate = 94.6,
  fpgaSync = 99.8,
  activeAlerts = 3,
}) {
  const stats = [
    {
      title: "Active Fleet",
      value: `${activeBuses} / ${totalBuses}`,
      sub: "Buses in service",
      icon: "🚌",
      color: "var(--color-primary-blue)",
      trend: "+1 from morning shift",
    },
    {
      title: "Campus Passengers",
      value: passengerCount,
      sub: `Avg load: ${avgOccupancy}%`,
      icon: "👥",
      color: "var(--color-status-moderate)",
      trend: "Peak hours active",
    },
    {
      title: "On-Time Dispatch",
      value: `${onTimeRate}%`,
      sub: "Target: 90%+",
      icon: "⏱️",
      color: "var(--color-status-available)",
      trend: "+2.1% vs yesterday",
    },
    {
      title: "AI–FPGA Sync Rate",
      value: `${fpgaSync}%`,
      sub: "Hardware edge verified",
      icon: "⚡",
      color: "var(--color-orange-accent)",
      trend: "Zero optical dropouts",
    },
  ];

  return (
    <div className={styles.statsGrid}>
      {stats.map((stat, idx) => (
        <div key={idx} className={styles.statCard}>
          <div className={styles.cardHeader}>
            <span className={styles.statTitle}>{stat.title}</span>
            <span className={styles.statIcon} style={{ backgroundColor: `${stat.color}15` }}>
              {stat.icon}
            </span>
          </div>

          <div className={styles.valueRow}>
            <span className={styles.statValue}>{stat.value}</span>
          </div>

          <div className={styles.cardFooter}>
            <span className={styles.statSub}>{stat.sub}</span>
            <span className={styles.statTrend}>{stat.trend}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
