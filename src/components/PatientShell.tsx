"use client";

import React from "react";
import {
  LayoutDashboard,
  PlusCircle,
  Siren,
  ClipboardList,
  Building2,
  History,
  Bell,
  User,
} from "lucide-react";
import { DashboardShell } from "./DashboardShell";

export function PatientShell({
  patientName,
  city,
  unreadNotifications = 0,
  children,
}: {
  patientName: string;
  city: string;
  unreadNotifications?: number;
  children: React.ReactNode;
}) {
  return (
    <DashboardShell
      portalTitle="PulseAI Patient"
      portalSubtitle="Recipient Portal"
      accentColor="blue"
      userName={patientName}
      userMeta={city}
      unreadNotifications={unreadNotifications}
      notificationsHref="/patient/notifications"
      navItems={[
        { href: "/patient/dashboard", label: "Patient Dashboard", icon: <LayoutDashboard className="h-4 w-4" /> },
        { href: "/patient/request/new", label: "Create Blood Request", icon: <PlusCircle className="h-4 w-4" /> },
        { href: "/patient/request/emergency", label: "Emergency Request", icon: <Siren className="h-4 w-4" /> },
        { href: "/patient/requests", label: "Request Status", icon: <ClipboardList className="h-4 w-4" /> },
        { href: "/patient/hospitals", label: "Hospital Information", icon: <Building2 className="h-4 w-4" /> },
        { href: "/patient/history", label: "Request History", icon: <History className="h-4 w-4" /> },
        { href: "/patient/notifications", label: "Notifications", icon: <Bell className="h-4 w-4" /> },
        { href: "/patient/profile", label: "My Profile", icon: <User className="h-4 w-4" /> },
      ]}
    >
      {children}
    </DashboardShell>
  );
}
