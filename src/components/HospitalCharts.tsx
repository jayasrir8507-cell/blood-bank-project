"use client";

import React from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

const PIE_COLORS = ["#059669", "#D97706", "#DC2626", "#64748B"];

export function HospitalCharts({
  bloodGroupDistribution,
  availabilityDistribution,
}: {
  bloodGroupDistribution: Array<{ bloodGroup: string; count: number }>;
  availabilityDistribution: Array<{ status: string; count: number }>;
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
        <div className="mb-4">
          <h3 className="text-base font-bold text-slate-900">Blood Group Distribution</h3>
          <p className="text-xs text-slate-500">Registered donors by ABO/Rh type in PostgreSQL</p>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={bloodGroupDistribution}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="bloodGroup" tick={{ fontSize: 12, fill: "#334155" }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#334155" }} />
              <Tooltip />
              <Bar dataKey="count" name="Donors" fill="#991B1B" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
        <div className="mb-4">
          <h3 className="text-base font-bold text-slate-900">Donor Availability Breakdown</h3>
          <p className="text-xs text-slate-500">Live operational readiness across donor registry</p>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={availabilityDistribution}
                dataKey="count"
                nameKey="status"
                cx="50%"
                cy="50%"
                innerRadius={52}
                outerRadius={84}
                paddingAngle={3}
              >
                {availabilityDistribution.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
