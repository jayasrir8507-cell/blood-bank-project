"use client";

import React from "react";
import {
  LayoutDashboard,
  Users,
  Search,
  BrainCircuit,
  MapPin,
  ClipboardList,
  Siren,
  CalendarCheck,
  Bell,
  BarChart3,
  Building2,
  History,
  ShieldAlert,
  Fingerprint,
} from "lucide-react";
import { DashboardShell } from "./DashboardShell";

export function HospitalShell({
  staffName = "Hospital Officer",
  branchLabel = "Blood Bank Portal",
  unreadNotifications = 0,
  children,
}: {
  staffName?: string;
  branchLabel?: string;
  unreadNotifications?: number;
  children: React.ReactNode;
}) {
  return (
    <DashboardShell
      portalTitle="PulseAI Hospital"
      portalSubtitle={branchLabel}
      accentColor="blue"
      userName={staffName}
      userMeta="Authorized Blood Bank Staff"
      unreadNotifications={unreadNotifications}
      notificationsHref="/hospital/notifications"
      navItems={[
        { href: "/hospital/dashboard", label: "Hospital Dashboard", icon: <LayoutDashboard className="h-4 w-4" /> },
        { href: "/hospital/ai-matching", label: "AI Donor Matching", icon: <BrainCircuit className="h-4 w-4" /> },
        { href: "/hospital/requests", label: "Patient Requests", icon: <ClipboardList className="h-4 w-4" /> },
        { href: "/hospital/emergencies", label: "Emergency Mgmt", icon: <Siren className="h-4 w-4" /> },
        { href: "/hospital/donors", label: "Donor Database", icon: <Users className="h-4 w-4" /> },
        { href: "/hospital/search", label: "Search Donors", icon: <Search className="h-4 w-4" /> },
        { href: "/hospital/map", label: "Nearby Donor Map", icon: <MapPin className="h-4 w-4" /> },
        { href: "/hospital/availability", label: "Donor Availability", icon: <CalendarCheck className="h-4 w-4" /> },
        { href: "/hospital/analytics", label: "Reports & Analytics", icon: <BarChart3 className="h-4 w-4" /> },
        { href: "/hospital/notifications", label: "Notifications", icon: <Bell className="h-4 w-4" /> },
        { href: "/hospital/access-history", label: "Access History", icon: <History className="h-4 w-4" /> },
        { href: "/hospital/audit-logs", label: "Audit Logs", icon: <ShieldAlert className="h-4 w-4" /> },
        { href: "/hospital/biometric", label: "WebAuthn Passkeys", icon: <Fingerprint className="h-4 w-4" /> },
        { href: "/hospital/profile", label: "Hospital Profile", icon: <Building2 className="h-4 w-4" /> },
      ]}
    >
      {children}
    </DashboardShell>
  );
}
