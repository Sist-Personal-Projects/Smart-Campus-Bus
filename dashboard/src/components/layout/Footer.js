import Link from "next/link";
import styles from "./Footer.module.css";

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.footerInner}`}>
        <div className={styles.grid}>
          {/* Brand & Privacy Statement */}
          <div className={styles.brandCol}>
            <div className={styles.brand}>
              <div className={styles.logoIcon}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.5 2.8c-.3.5-.1 1.2.4 1.5.2.1.5.2.7.2H5v3c0 .6.4 1 1 1h2" />
                  <circle cx="7" cy="17" r="2" />
                  <path d="M9 17h6" />
                  <circle cx="17" cy="17" r="2" />
                </svg>
              </div>
              <span className={styles.brandName}>Smart Campus Bus</span>
            </div>
            <p className={styles.desc}>
              Next-generation campus transit system powered by live GPS tracking and Edge AI + FPGA verified passenger telemetry.
            </p>
            <div className={styles.privacyBadge}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              <span>Privacy-First: No facial recognition or passenger identity stored</span>
            </div>
          </div>

          {/* Quick Links */}
          <div className={styles.linksCol}>
            <h4 className={styles.colTitle}>Quick Navigation</h4>
            <ul className={styles.linkList}>
              <li><Link href="/">Home</Link></li>
              <li><Link href="/track/bus-01">Live Bus Tracking</Link></li>
              <li><Link href="/routes">Timetable & Stops</Link></li>
              <li><Link href="/alerts">Active Alerts</Link></li>
              <li><Link href="/feedback">Submit Feedback</Link></li>
            </ul>
          </div>

          {/* Campus Lines */}
          <div className={styles.linksCol}>
            <h4 className={styles.colTitle}>Active Lines</h4>
            <ul className={styles.linkList}>
              <li><Link href="/routes/route-01">Route 1: Main Campus Loop</Link></li>
              <li><Link href="/routes/route-02">Route 2: North Campus Express</Link></li>
              <li><Link href="/routes/route-03">Route 3: Hostel Shuttle</Link></li>
              <li><Link href="/admin">Transport Dispatch Portal</Link></li>
            </ul>
          </div>

          {/* Emergency Helpline */}
          <div className={styles.contactCol}>
            <h4 className={styles.colTitle}>Campus Transport Desk</h4>
            <p className={styles.contactInfo}>
              <strong>Dispatch Helpline:</strong> +91 (080) 2345-6789<br />
              <strong>Operating Hours:</strong> 06:30 AM – 10:30 PM<br />
              <strong>Control Room:</strong> Transport Office, Ground Floor, Admin Block
            </p>
            <div className={styles.systemStatus}>
              <span className={styles.statusLight} />
              <span>All Systems Operational (GPS + FPGA Sync: 99.8%)</span>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className={styles.bottomBar}>
          <p>© 2026 Smart Campus Bus System. Designed to modern corporate specifications.</p>
          <div className={styles.legalLinks}>
            <Link href="/feedback">Report Issue</Link>
            <span>•</span>
            <Link href="/admin/login">Staff Sign In</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
