"use client";

import React, { useState } from "react";
import Link from "next/link";
import { HeartPulse, Menu, X, Building2, UserPlus, LogIn } from "lucide-react";

export function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-800 text-white shadow-sm">
            <HeartPulse className="h-6 w-6" />
          </div>
          <div>
            <span className="block text-base font-bold tracking-tight text-slate-900">
              PulseAI Blood Bank
            </span>
            <span className="block text-[11px] font-medium text-blue-700">
              AI-Powered Donor Matching
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
          <Link href="/" className="hover:text-red-800 transition-colors">
            Home
          </Link>
          <Link href="/about" className="hover:text-red-800 transition-colors">
            About Us
          </Link>
          <Link href="/how-it-works" className="hover:text-red-800 transition-colors">
            How It Works
          </Link>
          <Link href="/contact" className="hover:text-red-800 transition-colors">
            Contact Us
          </Link>
        </nav>

        <div className="hidden md:flex items-center gap-2.5">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <LogIn className="h-4 w-4" />
            Login
          </Link>
          <Link
            href="/register/donor"
            className="inline-flex items-center gap-1.5 rounded-lg bg-red-800 px-3.5 py-2 text-sm font-semibold text-white hover:bg-red-900 transition-colors shadow-sm"
          >
            <UserPlus className="h-4 w-4" />
            Become a Donor
          </Link>
          <Link
            href="/hospital/login"
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-sm font-semibold text-white hover:bg-blue-800 transition-colors shadow-sm"
          >
            <Building2 className="h-4 w-4" />
            Hospital Portal
          </Link>
        </div>

        <button
          onClick={() => setOpen(!open)}
          className="md:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
          aria-label="Toggle Menu"
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3">
          <div className="flex flex-col space-y-2 text-sm font-medium text-slate-700">
            <Link href="/" onClick={() => setOpen(false)} className="py-1.5">Home</Link>
            <Link href="/about" onClick={() => setOpen(false)} className="py-1.5">About Us</Link>
            <Link href="/how-it-works" onClick={() => setOpen(false)} className="py-1.5">How It Works</Link>
            <Link href="/contact" onClick={() => setOpen(false)} className="py-1.5">Contact Us</Link>
          </div>
          <div className="grid grid-cols-1 gap-2 pt-2 border-t border-slate-100">
            <Link href="/login" className="rounded-lg border border-slate-300 py-2 text-center text-sm font-semibold text-slate-700">
              Donor / Patient Login
            </Link>
            <Link href="/register/donor" className="rounded-lg bg-red-800 py-2 text-center text-sm font-semibold text-white">
              Become a Donor
            </Link>
            <Link href="/register/patient" className="rounded-lg bg-red-50 border border-red-200 py-2 text-center text-sm font-semibold text-red-800">
              Request Blood
            </Link>
            <Link href="/hospital/login" className="rounded-lg bg-blue-700 py-2 text-center text-sm font-semibold text-white">
              Hospital Login
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
