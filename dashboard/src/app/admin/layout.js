"use client";

import { useState } from "react";
import { AuthProvider } from "@/context/AuthContext";
import AdminSidebar from "@/components/layout/AdminSidebar";
import AdminTopbar from "@/components/layout/AdminTopbar";
import "@/styles/admin.css";

function AdminLayoutInner({ children }) {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const handleToggle = () => {
    if (typeof window !== "undefined" && window.innerWidth <= 768) {
      setMobileSidebarOpen(!mobileSidebarOpen);
    } else {
      setIsSidebarCollapsed(!isSidebarCollapsed);
    }
  };

  return (
    <div className="admin-layout">
      <AdminSidebar
        isCollapsed={isSidebarCollapsed}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />
      <div className={`admin-main ${isSidebarCollapsed ? "admin-main--collapsed" : ""}`}>
        <AdminTopbar
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={handleToggle}
        />
        <div className="admin-content">{children}</div>
      </div>
    </div>
  );
}

export default function AdminLayout({ children }) {
  return (
    <AuthProvider>
      <AdminLayoutInner>{children}</AdminLayoutInner>
    </AuthProvider>
  );
}
