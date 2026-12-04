"use client";

import * as React from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts";

const STATUS_COLORS: Record<string, string> = {
  approved: "#34A853",
  submitted: "#4285F4",
  under_review: "#FBBC05",
  revision_required: "#EA4335",
  rejected: "#991b1b",
};

export function AdminAnalyticsCharts({
  registrationTrend,
  domainPopularity,
  submissionDistribution,
}: {
  registrationTrend: { month: string; count: number }[];
  domainPopularity: { name: string; count: number }[];
  submissionDistribution: { status: string; count: number }[];
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 lg:col-span-2">
        <h3 className="font-display text-base font-bold text-[#171717]">
          Student Registrations Trend
        </h3>
        <div className="mt-4 h-64 w-full">
          {registrationTrend.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm text-[#666666]">
              No registration data in selected range.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={registrationTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="count"
                  stroke="#4285F4"
                  fill="#4285F4"
                  fillOpacity={0.15}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
        <h3 className="font-display text-base font-bold text-[#171717]">
          Submission Status Distribution
        </h3>
        <div className="mt-4 h-64 w-full">
          {submissionDistribution.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm text-[#666666]">
              No submissions recorded yet.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={submissionDistribution}
                  dataKey="count"
                  nameKey="status"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={78}
                  paddingAngle={3}
                >
                  {submissionDistribution.map((entry) => (
                    <Cell
                      key={entry.status}
                      fill={STATUS_COLORS[entry.status] ?? "#666666"}
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 lg:col-span-3">
        <h3 className="font-display text-base font-bold text-[#171717]">
          Domain Enrollment Popularity
        </h3>
        <div className="mt-4 h-64 w-full">
          {domainPopularity.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm text-[#666666]">
              No enrollments recorded yet.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={domainPopularity}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#34A853" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}
