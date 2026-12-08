"use client";

import { useState, useEffect } from "react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { FEEDBACK_CATEGORIES } from "@/lib/constants";
import styles from "./FeedbackPage.module.css";

export default function FeedbackPage() {
  const [buses, setBuses] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [formData, setFormData] = useState({
    category: FEEDBACK_CATEGORIES[0],
    busId: "",
    routeId: "",
    rating: 5,
    email: "",
    description: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        const [busRes, routeRes] = await Promise.all([
          fetch("/api/buses"),
          fetch("/api/routes"),
        ]);
        if (busRes.ok) {
          const bData = await busRes.json();
          setBuses(bData.buses || []);
        }
        if (routeRes.ok) {
          const rData = await routeRes.json();
          setRoutes(rData.routes || []);
        }
      } catch (err) {
        console.error("Failed to fetch buses/routes for feedback:", err);
      }
    }
    loadData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (res.ok) {
        setIsSubmitted(true);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Header />

      <main className={styles.main}>
        <div className="container">
          <div className={styles.grid}>
            {/* Form Column */}
            <div className={styles.formCol}>
              <div className={styles.header}>
                <h1 className={styles.title}>Submit Transit Feedback</h1>
                <p className={styles.subtitle}>
                  Help us improve campus bus tracking accuracy, reporting GPS lag, crowding discrepancies, or suggestions.
                </p>
              </div>

              {isSubmitted ? (
                <div className={styles.successCard}>
                  <div className={styles.successIcon}>✓</div>
                  <h2 className={styles.successTitle}>Feedback Received!</h2>
                  <p className={styles.successText}>
                    Thank you for helping keep campus transit running smoothly. Our dispatch and FPGA verification team will review this report.
                  </p>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setIsSubmitted(false);
                      setFormData({
                        category: FEEDBACK_CATEGORIES[0],
                        busId: "",
                        routeId: "",
                        rating: 5,
                        email: "",
                        description: "",
                      });
                    }}
                  >
                    Submit Another Report
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className={styles.form}>
                  <Input
                    as="select"
                    label="Issue Category"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  >
                    {FEEDBACK_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </Input>

                  <div className={styles.twoCol}>
                    <Input
                      as="select"
                      label="Campus Bus (Optional)"
                      value={formData.busId}
                      onChange={(e) => setFormData({ ...formData, busId: e.target.value })}
                    >
                      <option value="">-- Any / Not Applicable --</option>
                      {buses.map((bus) => (
                        <option key={bus.id} value={bus.id}>
                          {bus.busNumber} ({bus.vehicleNumber})
                        </option>
                      ))}
                    </Input>

                    <Input
                      as="select"
                      label="Route Line (Optional)"
                      value={formData.routeId}
                      onChange={(e) => setFormData({ ...formData, routeId: e.target.value })}
                    >
                      <option value="">-- Any / Not Applicable --</option>
                      {routes.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </Input>
                  </div>

                  <div className={styles.ratingSection}>
                    <label className={styles.ratingLabel}>Overall Experience Rating</label>
                    <div className={styles.stars}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          className={`${styles.starBtn} ${formData.rating >= star ? styles.starActive : ""}`}
                          onClick={() => setFormData({ ...formData, rating: star })}
                        >
                          ★
                        </button>
                      ))}
                    </div>
                  </div>

                  <Input
                    type="email"
                    label="Your University Email (Optional)"
                    placeholder="student@example.invalid"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    helperText="We only use this if we need to follow up regarding a safety advisory."
                  />

                  <div className={styles.textareaGroup}>
                    <label className={styles.textareaLabel}>Detailed Description</label>
                    <textarea
                      rows={4}
                      className={styles.textarea}
                      placeholder="Please describe what happened (e.g. Bus arrived 10 mins late, occupancy was higher than displayed, etc.)"
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      required
                    />
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    fullWidth
                    isLoading={isSubmitting}
                  >
                    Submit Report
                  </Button>
                </form>
              )}
            </div>

            {/* Sidebar FAQ Column */}
            <div className={styles.faqCol}>
              <Card title="Frequently Reported Topics" className={styles.faqCard}>
                <div className={styles.faqList}>
                  <div className={styles.faqItem}>
                    <h4>⏱️ Real-Time GPS Drift</h4>
                    <p>
                      Campus bus location updates every 1-2 seconds over 4G telemetry. Slight lag may occur around dense concrete campus zones.
                    </p>
                  </div>

                  <div className={styles.faqItem}>
                    <h4>👥 FPGA Occupancy Verification</h4>
                    <p>
                      Crowd levels are calculated using dual-beam IR sensors verified by our FPGA pipeline to filter noise.
                    </p>
                  </div>

                  <div className={styles.faqItem}>
                    <h4>🚨 Lost & Found Items</h4>
                    <p>
                      For items left on buses, please contact the central transport office directly at +91 (080) 2345-6789.
                    </p>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}
