"use client";

import React from "react";
import {
  LayoutDashboard,
  User,
  FileHeart,
  Droplets,
  MapPin,
  CalendarCheck,
  AlertTriangle,
  Bell,
  History,
  Shield,
} from "lucide-react";
import { DashboardShell } from "./DashboardShell";

export function DonorShell({
  donorName,
  bloodGroupLabel,
  unreadNotifications = 0,
  children,
}: {
  donorName: string;
  bloodGroupLabel: string;
  unreadNotifications?: number;
  children: React.ReactNode;
}) {
  return (
    <DashboardShell
      portalTitle="PulseAI Donor"
      portalSubtitle="Volunteer Portal"
      accentColor="red"
      userName={donorName}
      userMeta={`Blood Group: ${bloodGroupLabel}`}
      unreadNotifications={unreadNotifications}
      notificationsHref="/donor/notifications"
      navItems={[
        { href: "/donor/dashboard", label: "Donor Dashboard", icon: <LayoutDashboard className="h-4 w-4" /> },
        { href: "/donor/profile", label: "My Profile", icon: <User className="h-4 w-4" /> },
        { href: "/donor/medical-history", label: "Medical History", icon: <FileHeart className="h-4 w-4" /> },
        { href: "/donor/blood-group", label: "Blood Group Details", icon: <Droplets className="h-4 w-4" /> },
        { href: "/donor/location", label: "Live Location", icon: <MapPin className="h-4 w-4" /> },
        { href: "/donor/availability", label: "Availability", icon: <CalendarCheck className="h-4 w-4" /> },
        { href: "/donor/requests", label: "Emergency Requests", icon: <AlertTriangle className="h-4 w-4" /> },
        { href: "/donor/notifications", label: "Notifications", icon: <Bell className="h-4 w-4" /> },
        { href: "/donor/history", label: "Donation History", icon: <History className="h-4 w-4" /> },
        { href: "/donor/privacy", label: "Privacy Settings", icon: <Shield className="h-4 w-4" /> },
      ]}
    >
      {children}
    </DashboardShell>
  );
}
