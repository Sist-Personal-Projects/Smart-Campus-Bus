"use client";

import { useState, useEffect } from "react";
import Table from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";

export default function AdminFeedbackPage() {
  const [items, setItems] = useState([]);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const fetchFeedback = async () => {
    try {
      const res = await fetch("/api/feedback");
      if (res.ok) {
        const data = await res.json();
        setItems(data.feedback || []);
      }
    } catch (err) {
      console.error("Failed to fetch feedback:", err);
    }
  };

  useEffect(() => {
    fetchFeedback();
  }, []);

  const handleResolve = async (id) => {
    try {
      const res = await fetch("/api/feedback", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: "Resolved" }),
      });
      if (res.ok) {
        await fetchFeedback();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handlePromptDelete = (item) => {
    setItemToDelete(item);
    setDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!itemToDelete) return;
    setIsSaving(true);
    try {
      const res = await fetch(`/api/feedback?id=${itemToDelete.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete feedback");

      setDeleteModalOpen(false);
      setItemToDelete(null);
      await fetchFeedback();
    } catch (err) {
      alert(err.message || "Failed to delete feedback");
    } finally {
      setIsSaving(false);
    }
  };

  const columns = [
    {
      key: "category",
      header: "Issue Category",
      render: (val, row) => (
        <div>
          <strong style={{ fontSize: "13px" }}>{val}</strong>
          <div style={{ fontSize: "11px", color: "var(--color-outline)" }}>By: {row.submittedBy}</div>
        </div>
      ),
    },
    {
      key: "description",
      header: "Description / Report Details",
      render: (val) => <span style={{ fontSize: "13px" }}>{val}</span>,
    },
    {
      key: "rating",
      header: "Rating",
      render: (val) => <span style={{ color: "var(--color-orange-accent)", fontWeight: "700" }}>{"★".repeat(val || 5)}</span>,
    },
    {
      key: "status",
      header: "Triage Status",
      render: (val) => (
        <Badge
          variant={val === "Resolved" ? "available" : val === "In Review" ? "delayed" : "primary"}
          size="sm"
        >
          {val}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (_, row) => (
        <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end", alignItems: "center" }}>
          {row.status !== "Resolved" ? (
            <Button variant="outline" size="sm" onClick={() => handleResolve(row.id)}>
              Mark Resolved
            </Button>
          ) : (
            <span style={{ fontSize: "12px", color: "var(--color-status-available)", fontWeight: "600" }}>✓ Closed</span>
          )}
          <Button variant="danger" size="sm" onClick={() => handlePromptDelete(row)}>
            Delete
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Student & Staff Feedback Triage</h1>
          <p className="admin-page-subtitle">
            Review telemetry bug reports, sensor discrepancies, and user satisfaction ratings
          </p>
        </div>
      </div>

      <Table columns={columns} data={items} keyField="id" />

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Confirm Feedback Deletion"
        subtitle="Are you sure you want to delete this feedback entry?"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleConfirmDelete} isLoading={isSaving}>
              Permanently Delete
            </Button>
          </>
        }
      >
        <p style={{ fontSize: "14px", color: "var(--color-on-surface-variant)", lineHeight: "1.5" }}>
          This will permanently delete feedback from <strong>{itemToDelete?.submittedBy}</strong> ({itemToDelete?.category}).
        </p>
      </Modal>
    </div>
  );
}
