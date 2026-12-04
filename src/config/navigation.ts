export interface NavItem {
  label: string;
  href: string;
  permission?: string;
  badgeKey?: string;
  phaseBadge?: string;
}

export const publicNavItems: NavItem[] = [
  { label: "Home", href: "/" },
  { label: "Services", href: "/services" },
  { label: "Projects", href: "/projects" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export const studentSidebarItems: NavItem[] = [
  { label: "Overview", href: "/intern/dashboard" },
  { label: "Explore Projects", href: "/intern/projects" },
  { label: "My Projects", href: "/intern/my-projects" },
  { label: "Learning Resources", href: "/intern/resources" },
  { label: "Submissions", href: "/intern/submissions" },
  { label: "Final Assessment", href: "/intern/assessment" },
  { label: "Completion", href: "/intern/completion" },
  { label: "Progress", href: "/intern/progress" },
  { label: "Certificates", href: "/intern/certificates" },
  { label: "Offer Letter", href: "/intern/offer-letter" },
  { label: "Notifications", href: "/dashboard/notifications", badgeKey: "notifications" },
  { label: "Support", href: "/dashboard/support" },
  { label: "Profile", href: "/dashboard/profile" },
  { label: "Settings", href: "/dashboard/settings" },
];

export const adminSidebarItems: NavItem[] = [
  { label: "Dashboard", href: "/admin/dashboard", permission: "admin.dashboard.view" },
  { label: "Recruitment", href: "/admin/recruitment", permission: "enquiries.manage" },
  { label: "Campaigns", href: "/admin/recruitment/campaigns", permission: "enquiries.manage" },
  { label: "Applications", href: "/admin/recruitment/applications", permission: "enquiries.manage" },
  { label: "Sheets & CSV Import", href: "/admin/recruitment/imports", permission: "enquiries.manage" },
  { label: "Payments", href: "/admin/payments", permission: "enquiries.manage" },
  { label: "Authorized Interns", href: "/admin/interns", permission: "students.view" },
  { label: "Authorize Intern", href: "/admin/interns/new", permission: "students.manage" },
  { label: "Domains (17)", href: "/admin/domains", permission: "domains.manage" },
  { label: "Projects", href: "/admin/projects", permission: "projects.manage" },
  { label: "Enrollments", href: "/admin/enrollments", permission: "enrollments.view" },
  { label: "Program Completion", href: "/admin/completions", permission: "enrollments.view" },
  { label: "Assessments", href: "/admin/assessments", permission: "projects.manage" },
  { label: "Completion Rules", href: "/admin/completion-settings", permission: "settings.manage" },
  { label: "Intern Activity", href: "/admin/activity", permission: "audit.view" },
  { label: "Offer Letters", href: "/admin/offer-letters", permission: "students.view" },
  { label: "Certificates", href: "/admin/certificates", permission: "certificates.view" },
  { label: "Team & Roles", href: "/admin/team", permission: "team.manage" },
  { label: "Roles & Permissions", href: "/admin/roles", permission: "roles.manage" },
  { label: "Audit Logs", href: "/admin/audit-logs", permission: "audit.view" },
  { label: "Analytics", href: "/admin/analytics", permission: "analytics.view" },
  { label: "Enquiries", href: "/admin/enquiries", permission: "enquiries.manage" },
  { label: "Project Reviews", href: "/admin/reviews", permission: "reviews.view" },
  { label: "Services", href: "/admin/services", permission: "services.manage" },
  { label: "Portfolio", href: "/admin/portfolio", permission: "portfolio.manage" },
  { label: "Announcements", href: "/admin/announcements", permission: "announcements.manage" },
  { label: "Support Tickets", href: "/admin/support", permission: "support.manage" },
  { label: "Email Logs", href: "/admin/email-logs", permission: "settings.manage" },
  { label: "Integrations", href: "/admin/settings/integrations", permission: "settings.manage" },
  { label: "System Health", href: "/admin/system-health", permission: "settings.manage" },
  { label: "Settings", href: "/admin/settings", permission: "settings.manage" },
];
