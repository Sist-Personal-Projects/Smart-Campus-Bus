"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import ThemeToggle from "./ThemeToggle";
import styles from "./AdminTopbar.module.css";

export default function AdminTopbar({ isCollapsed, onToggleCollapse, className = "" }) {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [currentTime, setCurrentTime] = useState("");
  const [profileOpen, setProfileOpen] = useState(false);

  useEffect(() => {
    function updateClock() {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
      );
    }
    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleLogout = async () => {
    await logout();
    router.push("/admin/login");
  };

  return (
    <header className={`${styles.topbar} ${isCollapsed ? styles.collapsed : ""} ${className}`}>
      <div className={styles.left}>
        <button
          className={styles.toggleBtn}
          onClick={onToggleCollapse}
          aria-label="Toggle sidebar width"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>

        <div className={styles.liveClock}>
          <span className={styles.clockDot} />
          <span>{currentTime || "08:30:00 AM"} IST</span>
        </div>

        <div className={styles.fleetBadge}>
          <span>Fleet: <strong>4 Active</strong></span>
        </div>
      </div>

      <div className={styles.right}>
        <ThemeToggle />

        {/* Admin Profile Dropdown */}
        <div className={styles.profileWrapper}>
          <button
            className={styles.profileBtn}
            onClick={() => setProfileOpen(!profileOpen)}
            aria-expanded={profileOpen}
          >
            <div className={styles.avatar}>
              <span>A</span>
            </div>
            <span className={styles.adminName}>{user?.username || "Admin"}</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>

          {profileOpen && (
            <div className={styles.profileMenu}>
              <div className={styles.menuHeader}>
                <strong>{user?.name || "Campus Fleet Admin"}</strong>
                <span className={styles.menuRole}>Dispatcher & Security</span>
              </div>
              <div className={styles.menuDivider} />
              <button className={styles.logoutItem} onClick={handleLogout}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
