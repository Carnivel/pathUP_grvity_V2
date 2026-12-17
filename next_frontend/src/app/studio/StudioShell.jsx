"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Bell,
  BookOpen,
  Building2,
  Calendar,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  FilePlus2,
  FolderTree,
  GraduationCap,
  History,
  Home,
  Image as ImageIcon,
  ImagePlus,
  Layers,
  ListTodo,
  Lock,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sun,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { studioApi } from "@/lib/studioApi";
import { StudioWorkspaceProvider, useStudioWorkspace } from "./components/StudioWorkspaceContext";
import { clearAllRecoverySnapshots } from "./components/editor/draftRecoveryStorage";

export const STATUS_BADGE_MAP = {
  DRAFT: "bg-slate-100 text-slate-700 border-slate-200",
  IN_REVIEW: "bg-amber-50 text-amber-900 border-amber-200",
  CHANGES_REQUESTED: "bg-rose-50 text-rose-900 border-rose-200",
  APPROVED: "bg-sky-50 text-sky-900 border-sky-200",
  CONFLICT: "bg-orange-50 text-orange-900 border-orange-200",
  SCHEDULED: "bg-violet-50 text-violet-900 border-violet-200",
  PUBLISHED: "bg-[#E8EEDC] text-[#1E2B18] border-[#C9D8B8]",
  ARCHIVED: "bg-stone-200 text-stone-700 border-stone-300",
  REJECTED: "bg-rose-50 text-rose-900 border-rose-200",
  SUPERSEDED: "bg-slate-100 text-slate-600 border-slate-200",
};

export const ROLE_LABELS = {
  super_admin: "Super Admin",
  content_manager: "Content Manager",
  content_writer: "Content Writer",
  data_editor: "Data Editor",
  data_reviewer: "Data Reviewer",
  seo_manager: "SEO Manager",
  publisher: "Publisher",
  analyst: "Data Analyst",
  // Legacy keys
  author: "Content Writer",
  fact_reviewer: "Data Reviewer",
  cms_admin: "Super Admin",
};

const ROLE_PRIORITY = [
  "super_admin",
  "cms_admin",
  "publisher",
  "data_reviewer",
  "data_editor",
  "content_manager",
  "seo_manager",
  "content_writer",
  "analyst",
  "fact_reviewer",
  "author",
];

function getPrimaryRoleLabel(user, userRoles) {
  const isAdmin = user?.is_superuser || userRoles.includes("super_admin") || userRoles.includes("cms_admin");
  if (isAdmin && userRoles.includes("data_editor")) return "Administrator · Curator";
  if (isAdmin) return "Administrator";
  const highest = ROLE_PRIORITY.find((r) => userRoles.includes(r));
  return ROLE_LABELS[highest] || "CMS Staff";
}

const ROUTE_BREADCRUMBS = {
  "/studio/dashboard": ["Dashboard"],
  "/studio/articles": ["Articles & Guides"],
  "/studio/media": ["Media Library"],
  "/studio/taxonomy": ["Taxonomy"],
  "/studio/users": ["Users & Roles"],
  "/studio/settings": ["Settings"],
  "/studio/audit-logs": ["Audit Logs"],
  "/studio/notifications": ["Notifications"],
  "/studio/profile": ["Profile"],
  "/studio/security": ["Security & MFA"],
  "/studio/colleges": ["Colleges"],
  "/studio/courses": ["Courses"],
  "/studio/seo": ["SEO Pages (Phase 4)"],
  "/studio/verification": ["Verification Queue"],
  "/studio/catalog-v2": ["Educational Data"],
  "/studio/integrations": ["Integrations (Phase 5)"],
};

function SidebarCampusIllustration() {
  return (
    <div className="pointer-events-none select-none overflow-hidden w-full pt-2" aria-hidden="true">
      <svg viewBox="0 0 248 92" className="w-full h-24 opacity-85" preserveAspectRatio="xMidYMax slice">
        <path d="M0,74 Q45,56 96,68 T200,62 L248,66 L248,92 L0,92 Z" fill="#5D744D" fillOpacity="0.55" />
        <path d="M0,80 Q65,64 132,76 T248,72 L248,92 L0,92 Z" fill="#779065" fillOpacity="0.5" />
        {/* Classical Campus Building Silhouette */}
        <g fill="#EBF0E4" fillOpacity="0.9">
          <rect x="64" y="54" width="120" height="28" rx="1" />
          <polygon points="84,54 124,38 164,54" />
          <rect x="118" y="31" width="12" height="8" rx="1" />
          <polygon points="116,31 124,23 132,31" />
          <rect x="70" y="59" width="6" height="9" fill="#536844" />
          <rect x="81" y="59" width="6" height="9" fill="#536844" />
          <rect x="94" y="56" width="5" height="22" fill="#CFD9C3" />
          <rect x="106" y="56" width="5" height="22" fill="#CFD9C3" />
          <rect x="121" y="62" width="6" height="16" rx="3" fill="#46583B" />
          <rect x="137" y="56" width="5" height="22" fill="#CFD9C3" />
          <rect x="149" y="56" width="5" height="22" fill="#CFD9C3" />
          <rect x="161" y="59" width="6" height="9" fill="#536844" />
          <rect x="172" y="59" width="6" height="9" fill="#536844" />
        </g>
        <circle cx="38" cy="70" r="10" fill="#89A276" fillOpacity="0.85" />
        <circle cx="52" cy="73" r="8" fill="#6F895E" fillOpacity="0.85" />
        <circle cx="198" cy="71" r="11" fill="#89A276" fillOpacity="0.85" />
        <circle cx="212" cy="74" r="8" fill="#6F895E" fillOpacity="0.85" />
      </svg>
    </div>
  );
}

export const StudioUserContext = React.createContext(null);

function StudioShellInner({ children }) {
  const pathname = usePathname() || "";
  const router = useRouter();
  const cleanPath = pathname.replace(/\/+$/, "");
  const isIntegrationsRoute = cleanPath === "/studio/integrations";
  const isArticleEditorRoute =
    cleanPath === "/studio/articles/new" || /^\/studio\/articles\/\d+\/edit$/.test(cleanPath);

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const { sidebarCollapsed, setSidebarCollapsed, focusMode, setFocusMode } = useStudioWorkspace();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [theme, setTheme] = useState("light");
  const prevEditorRouteRef = useRef(false);

  // Search Modal (Cmd+K)
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState(null);
  const [searching, setSearching] = useState(false);

  // Header Menus & Notifications
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [catalogEditor, setCatalogEditor] = useState(false);
  useEffect(() => {
    if (!quickAddOpen || process.env.NEXT_PUBLIC_PATHUP_CORE_V2 !== "1") return;
    let active = true;
    studioApi.catalogV2("?resource=capabilities").then(
      caps => { if (active) setCatalogEditor(Boolean(caps.edit)); },
      () => { if (active) setCatalogEditor(false); }
    );
    return () => { active = false; };
  }, [quickAddOpen]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const searchInputRef = useRef(null);

  useEffect(() => {
    if (isArticleEditorRoute && !prevEditorRouteRef.current) {
      setSidebarCollapsed(true);
    } else if (!isArticleEditorRoute && prevEditorRouteRef.current) {
      setFocusMode(false);
      setSidebarCollapsed(false);
    }
    prevEditorRouteRef.current = isArticleEditorRoute;
  }, [isArticleEditorRoute, setFocusMode, setSidebarCollapsed]);

  const loadSession = useCallback(async () => {
    try {
      const res = await studioApi.me();
      if (!res?.user) {
        clearAllRecoverySnapshots();
        router.replace("/studio/login");
        return;
      }
      if (res.auth && res.auth.token_type && res.auth.token_type !== "access" && res.auth.token_type !== "session") {
        // Require finishing MFA enrollment/challenge step on /studio/login before using workspace
        router.replace("/studio/login");
        return;
      }
      setUser(res.user);
      setUnreadCount(res.unread_notifications_count || 0);
      setTheme(res.user.theme_preference || "light");
    } catch {
      clearAllRecoverySnapshots();
      router.replace("/studio/login");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  // Global Cmd+K shortcut
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setSearchOpen(false);
        setQuickAddOpen(false);
        setNotifOpen(false);
        setProfileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 40);
    }
  }, [searchOpen]);

  useEffect(() => {
    if (!searchOpen) return;
    if (!searchQuery.trim()) {
      setSearchResults(null);
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await studioApi.globalSearch(searchQuery.trim());
        setSearchResults(res);
      } catch {
        setSearchResults(null);
      } finally {
        setSearching(false);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [searchOpen, searchQuery]);

  const handleToggleNotif = async () => {
    const nextState = !notifOpen;
    setNotifOpen(nextState);
    setQuickAddOpen(false);
    setProfileMenuOpen(false);
    if (nextState) {
      try {
        const res = await studioApi.listNotifications(false);
        setNotifications(res?.results || []);
        setUnreadCount(res?.unread_count || 0);
      } catch {
        // keep drawer graceful
      }
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await studioApi.markNotificationsRead({ all: true });
      setUnreadCount(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch {
      // ignore
    }
  };

  const handleToggleTheme = async () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    try {
      await studioApi.updateProfile({ theme_preference: nextTheme });
    } catch {
      // ignore persistence error
    }
  };

  const handleLogout = async () => {
    clearAllRecoverySnapshots();
    await studioApi.logout().catch(() => {});
    router.replace("/studio/login");
  };

  if (loading) {
    return (
      <div className="cms-studio-root flex items-center justify-center p-6">
        <div className="cms-card px-8 py-6 text-center max-w-xs w-full">
          <div className="w-8 h-8 border-4 border-[#5B7349] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm font-semibold">Loading PathUp CMS...</p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  const userRoles = user.roles || [];
  const isAdmin = user.is_superuser || userRoles.includes("super_admin") || userRoles.includes("cms_admin");
  const primaryRoleLabel = getPrimaryRoleLabel(user, userRoles);
  const assignedRoleLabels = [...new Set(userRoles.map((r) => ROLE_LABELS[r] || r))];
  const initials = (user.full_name || user.username || "A")
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const navItems = [
    { href: "/studio/dashboard", label: "Dashboard", icon: Home },
    { href: "/studio/colleges", label: "Colleges", icon: Building2 },
    { href: "/studio/courses", label: "Courses", icon: Layers },
    { href: "/studio/articles", label: "Articles", icon: BookOpen },
    { href: "/studio/seo", label: "SEO Pages", icon: Search },
    { href: "/studio/verification", label: "Verification", icon: ShieldCheck },
    ...(process.env.NEXT_PUBLIC_PATHUP_CORE_V2 === "1"
      ? [{ href: "/studio/catalog-v2", label: "Educational Data", icon: ShieldCheck }] : []),
    { href: "/studio/media", label: "Media", icon: ImageIcon },
    { href: "/studio/taxonomy", label: "Taxonomy", icon: FolderTree },
    ...(isAdmin ? [{ href: "/studio/users", label: "Users", icon: Users }] : []),
    { href: "/studio/integrations", label: "Integrations", icon: Activity },
    { href: "/studio/audit-logs", label: "Audit Logs", icon: History },
    { href: "/studio/settings", label: "Settings", icon: Settings },
  ];

  const breadcrumbs =
    ROUTE_BREADCRUMBS[cleanPath] ||
    (cleanPath.startsWith("/studio/catalog-v2/new/") ? ["Educational Data", "New Proposal"] : null) ||
    (cleanPath.startsWith("/studio/catalog-v2/publication") ? ["Educational Data", "Publication"] : null) ||
    (cleanPath.startsWith("/studio/catalog-v2/sources") ? ["Educational Data", "Sources & Evidence"] : null) ||
    (cleanPath.startsWith("/studio/catalog-v2/advanced") ? ["Educational Data", "Advanced Operations"] : null) ||
    (cleanPath.startsWith("/studio/catalog-v2/records/") ? ["Educational Data", "Record Details"] : null) ||
    (cleanPath.startsWith("/studio/catalog-v2/") ? ["Educational Data", "Proposal Details"] : null) ||
    (cleanPath.startsWith("/studio/colleges/") ? ["Colleges", "College Editor"] : null) ||
    (cleanPath.startsWith("/studio/courses/") ? ["Courses", "Course Workbench"] : null) ||
    (cleanPath.startsWith("/studio/articles/") ? ["Articles", "Article Editor"] : ["Studio"]);

  const sidebarContent = (
    <div className="flex flex-col justify-between h-full">
      <div>
        {/* Brand Header */}
        <div className="h-[64px] px-4 flex items-center justify-between border-b border-white/10">
          <Link href="/studio/dashboard" className="flex items-center gap-2.5 text-white no-underline min-w-0">
            <div className="cms-sidebar-brand-icon w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center flex-shrink-0">
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            {!sidebarCollapsed && (
              <div className="truncate">
                <div className="font-bold text-[15px] tracking-tight leading-tight">PathUp CMS</div>
                <div className="text-[10px] text-[#DCE6D0]/80 leading-tight">Education Data Management</div>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="hidden lg:inline-flex p-1.5 rounded-md text-white/70 hover:text-white hover:bg-white/10 cursor-pointer"
            title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {sidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="p-2.5 space-y-0.5" aria-label="CMS Studio Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href ||
              pathname === `${item.href}/` ||
              (item.href !== "/studio/dashboard" && pathname.startsWith(`${item.href}/`));
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                title={sidebarCollapsed ? item.label : undefined}
                aria-current={active ? "page" : undefined}
                className={`flex items-center justify-between px-3 py-2 rounded-lg text-[13px] font-medium transition no-underline ${
                  active
                    ? "bg-[#E8EEDC] text-[#1E2B18] font-semibold shadow-sm"
                    : "text-[#EEF3E6]/85 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                </span>
                {!sidebarCollapsed && (
                  <span className="flex items-center gap-1">
                    {item.phase && (
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                          active ? "bg-[#5B7349]/15 text-[#3D5233]" : "bg-white/10 text-[#DCE6D0]"
                        }`}
                      >
                        {item.phase}
                      </span>
                    )}
                    {item.hasSub && <ChevronRight className="w-3.5 h-3.5 opacity-60" />}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Campus Footer Silhouette */}
      {!sidebarCollapsed && (
        <div className="mt-auto">
          <div className="px-4 pb-1">
            <Link
              href="/guides"
              target="_blank"
              className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs text-white/90 transition no-underline"
            >
              <span className="flex items-center gap-2">
                <BookOpen className="w-3.5 h-3.5" /> Public Site
              </span>
              <ExternalLink className="w-3 h-3 opacity-80" />
            </Link>
          </div>
          {!isIntegrationsRoute && <SidebarCampusIllustration />}
        </div>
      )}
    </div>
  );

  return (
    <div className="cms-studio-root flex" data-cms-theme={theme} data-integrations={isIntegrationsRoute || undefined}>
      {/* Desktop Sidebar (hidden in Focus Mode) */}
      {!focusMode && (
        <aside
          className={`hidden lg:flex flex-col flex-shrink-0 cms-sidebar ${
            sidebarCollapsed ? "cms-sidebar-collapsed" : ""
          }`}
        >
          {sidebarContent}
        </aside>
      )}

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/40" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative z-10 flex flex-col w-64 max-w-[82vw] cms-sidebar h-full">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header Bar (hidden in Focus Mode; non-sticky on Article Editor so sticky editorial bar docks at top-0) */}
        {!focusMode && (
          <header
            className={`cms-topbar px-4 lg:px-6 flex items-center justify-between gap-3 ${
              isArticleEditorRoute ? "relative z-20" : "sticky top-0 z-30"
            }`}
          >
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg hover:bg-[var(--cms-surface-subtle)] cursor-pointer"
              aria-label="Open Studio Navigation"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Cmd+K Search Bar Trigger */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex items-center justify-between w-full max-w-md px-3.5 py-2 rounded-lg border border-[var(--cms-border-strong)] bg-[var(--cms-bg)] text-sm text-[var(--cms-text-muted)] hover:border-[var(--cms-primary-sage)] transition cursor-pointer"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="w-4 h-4 flex-shrink-0" />
                <span className="truncate">Search colleges, courses, articles, SEO pages...</span>
              </span>
              <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[11px] font-medium rounded border border-[var(--cms-border-strong)] bg-[var(--cms-surface)] text-[var(--cms-text-secondary)]">
                ⌘ K
              </kbd>
            </button>

            {/* Subtle Regional Scope Pill when scoped */}
            {!user.scope?.all_states && (
              <span className="hidden xl:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-[var(--cms-active-surface)] text-[var(--cms-active-text)] border border-[var(--cms-border-strong)]">
                Scope: {user.scope?.label}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5 relative">
            {/* + Quick Add Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setQuickAddOpen((v) => !v);
                  setNotifOpen(false);
                  setProfileMenuOpen(false);
                }}
                className="cms-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Quick Add</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-80" />
              </button>

              {quickAddOpen && (
                <div className="absolute right-0 mt-2 w-60 cms-card py-1.5 z-40 shadow-lg">
                  {catalogEditor && [
                    ["college", "Add college", Building2],
                    ["course", "Add course", GraduationCap],
                    ["offering", "Add course to campus", Layers],
                    ["fees", "Add fee schedule", FilePlus2],
                  ].map(([workflow, caption, Icon]) => (
                    <Link key={workflow} href={"/studio/catalog-v2/new/" + workflow}
                      onClick={() => setQuickAddOpen(false)}
                      className="flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium hover:bg-[var(--cms-surface-subtle)] no-underline text-inherit">
                      <Icon className="w-4 h-4 text-[#5B7349]" /> {caption}
                    </Link>
                  ))}
                  <Link
                    href={user?.editor_v2?.can_use_v2 !== false ? "/studio/articles/new" : "/studio/articles?new=1"}
                    onClick={() => setQuickAddOpen(false)}
                    className="flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium hover:bg-[var(--cms-surface-subtle)] no-underline text-inherit"
                  >
                    <FilePlus2 className="w-4 h-4 text-[#5B7349]" /> Create Editorial Article
                  </Link>
                  <Link
                    href="/studio/media"
                    onClick={() => setQuickAddOpen(false)}
                    className="flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium hover:bg-[var(--cms-surface-subtle)] no-underline text-inherit"
                  >
                    <ImagePlus className="w-4 h-4 text-[#5B7349]" /> Upload Media Asset
                  </Link>
                  <Link
                    href="/studio/dashboard?newTask=1"
                    onClick={() => setQuickAddOpen(false)}
                    className="flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium hover:bg-[var(--cms-surface-subtle)] no-underline text-inherit"
                  >
                    <ListTodo className="w-4 h-4 text-[#5B7349]" /> Assign Editorial Task
                  </Link>
                  {isAdmin && (
                    <Link
                      href="/studio/users?invite=1"
                      onClick={() => setQuickAddOpen(false)}
                      className="flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium hover:bg-[var(--cms-surface-subtle)] no-underline text-inherit"
                    >
                      <UserCheck className="w-4 h-4 text-[#5B7349]" /> Invite CMS Staff Member
                    </Link>
                  )}

                </div>
              )}
            </div>

            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={handleToggleNotif}
                aria-label="Notifications"
                className="relative p-2 rounded-lg border border-[var(--cms-border)] bg-[var(--cms-surface)] hover:bg-[var(--cms-surface-subtle)] cursor-pointer"
              >
                <Bell className="w-4 h-4 text-[var(--cms-text-secondary)]" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-600 ring-2 ring-[var(--cms-surface)]" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 cms-card z-40 shadow-xl overflow-hidden">
                  <div className="px-4 py-3 border-b border-[var(--cms-border)] flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider">
                      Notifications ({unreadCount} unread)
                    </span>
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      className="text-xs font-semibold text-[#5B7349] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCheck className="w-3.5 h-3.5" /> Mark all read
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-[var(--cms-border)]">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-[var(--cms-text-muted)]">
                        No notifications yet.
                      </div>
                    ) : (
                      notifications.slice(0, 8).map((n) => (
                        <Link
                          key={n.id}
                          href={n.link_path || "/studio/notifications"}
                          onClick={() => setNotifOpen(false)}
                          className={`block px-4 py-3 text-xs hover:bg-[var(--cms-surface-subtle)] no-underline text-inherit ${
                            !n.is_read ? "bg-[var(--cms-active-surface)]/45" : ""
                          }`}
                        >
                          <div className="font-semibold flex items-center justify-between gap-2">
                            <span className="truncate">{n.title}</span>
                            {n.severity === "critical" && <ShieldAlert className="w-3.5 h-3.5 text-rose-600 flex-shrink-0" />}
                          </div>
                          {n.body && <p className="text-[11px] text-[var(--cms-text-secondary)] mt-0.5 line-clamp-2">{n.body}</p>}
                        </Link>
                      ))
                    )}
                  </div>
                  <Link
                    href="/studio/notifications"
                    onClick={() => setNotifOpen(false)}
                    className="block text-center py-2.5 text-xs font-semibold border-t border-[var(--cms-border)] hover:bg-[var(--cms-surface-subtle)] no-underline text-[#5B7349]"
                  >
                    Open Notifications Center →
                  </Link>
                </div>
              )}
            </div>

            {/* Profile & Role Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen((v) => !v);
                  setQuickAddOpen(false);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2.5 pl-1.5 pr-2 py-1 rounded-lg hover:bg-[var(--cms-surface-subtle)] cursor-pointer"
              >
                <div className="w-8 h-8 rounded-full bg-[#46583B] text-white text-xs font-bold flex items-center justify-center">
                  {initials}
                </div>
                <div className="hidden md:block text-left leading-tight">
                  <div className="text-xs font-semibold">{user.full_name || user.username}</div>
                  <div
                    className="text-[11px] text-[var(--cms-text-muted)]"
                    title={assignedRoleLabels.length > 1 ? `Assigned roles: ${assignedRoleLabels.join(", ")}` : primaryRoleLabel}
                  >
                    {primaryRoleLabel}
                  </div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-[var(--cms-text-muted)]" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 cms-card py-1.5 z-40 shadow-lg text-xs">
                  <div className="px-3.5 py-2 border-b border-[var(--cms-border)]">
                    <div className="font-bold">@{user.username}</div>
                    <div className="text-[11px] text-[var(--cms-text-muted)] mt-0.5">
                      MFA: {user.mfa_enabled ? "Protected" : user.mfa_required ? "Required" : "Optional"}
                    </div>
                    {assignedRoleLabels.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {assignedRoleLabels.map((roleLabel) => (
                          <span
                            key={roleLabel}
                            className="inline-block rounded px-1.5 py-0.5 text-[10px] font-medium bg-[var(--cms-surface-subtle)] text-[var(--cms-text-secondary)] border border-[var(--cms-border)]"
                          >
                            {roleLabel}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <Link
                    href="/studio/profile"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center gap-2 px-3.5 py-2 hover:bg-[var(--cms-surface-subtle)] no-underline text-inherit"
                  >
                    <Users className="w-3.5 h-3.5" /> Profile Preferences
                  </Link>
                  <Link
                    href="/studio/security"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center gap-2 px-3.5 py-2 hover:bg-[var(--cms-surface-subtle)] no-underline text-inherit"
                  >
                    <Lock className="w-3.5 h-3.5" /> Security, Sessions &amp; MFA
                  </Link>
                  <button
                    type="button"
                    onClick={handleToggleTheme}
                    className="w-full flex items-center gap-2 px-3.5 py-2 hover:bg-[var(--cms-surface-subtle)] text-left cursor-pointer"
                  >
                    {theme === "dark" ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                    Switch to {theme === "dark" ? "Light" : "Dark"} Theme
                  </button>
                  <div className="my-1 border-t border-[var(--cms-border)]" />
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-3.5 py-2 text-rose-700 font-semibold hover:bg-rose-50 text-left cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" /> Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        )}

        {/* Sub-breadcrumb bar when inside non-editor sub-pages */}
        {pathname !== "/studio/dashboard" && !isArticleEditorRoute && !isIntegrationsRoute && !focusMode && (
          <div className="px-4 lg:px-6 py-2 border-b border-[var(--cms-border)] bg-[var(--cms-surface)]/70 flex items-center gap-2 text-xs text-[var(--cms-text-muted)]">
            <Link href="/studio/dashboard" className="hover:underline no-underline text-[var(--cms-text-secondary)]">
              Studio
            </Link>
            {breadcrumbs.map((crumb, i) => (
              <React.Fragment key={i}>
                <span>/</span>
                <span className={i === breadcrumbs.length - 1 ? "font-semibold text-[var(--cms-text-primary)]" : ""}>
                  {crumb}
                </span>
              </React.Fragment>
            ))}
          </div>
        )}

        {/* Workspace Main Viewport */}
        <main className="flex-1 min-w-0 overflow-x-clip">
          <StudioUserContext.Provider value={user.username}>
            {typeof children === "function" ? children({ user, refreshSession: loadSession }) : children}
          </StudioUserContext.Provider>
        </main>
      </div>

      {/* Cmd+K Global Search Modal */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-start justify-center pt-20 px-4">
          <div className="cms-card max-w-xl w-full overflow-hidden shadow-2xl">
            <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--cms-border)]">
              <Search className="w-4 h-4 text-[var(--cms-text-muted)]" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search colleges, courses, articles, assets, tasks, users..."
                className="flex-1 bg-transparent text-sm focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="p-1 rounded hover:bg-[var(--cms-surface-subtle)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-96 overflow-y-auto p-3 space-y-3 text-xs">
              {searching ? (
                <div className="p-6 text-center text-[var(--cms-text-muted)]">Searching Studio catalog...</div>
              ) : !searchQuery.trim() ? (
                <div className="space-y-1">
                  <div className="px-2 py-1 font-bold uppercase tracking-wider text-[10px] text-[var(--cms-text-muted)]">
                    Quick Destinations
                  </div>
                  {[
                    { href: "/studio/dashboard", label: "Dashboard" },
                    { href: "/studio/colleges", label: "College Database" },
                    { href: "/studio/courses", label: "Course Catalog & Fees" },
                    { href: "/studio/verification", label: "Data Verification Queue" },
                    { href: "/studio/articles", label: "Articles & Editorial Queue" },
                    { href: "/studio/media", label: "Media Library" },
                    { href: "/studio/taxonomy", label: "Categories & Tags" },
                    ...(isAdmin ? [{ href: "/studio/users", label: "Users & Role Permissions" }] : []),
                    { href: "/studio/audit-logs", label: "Audit Logs & CSV Export" },
                    { href: "/studio/security", label: "My Active Sessions & MFA" },
                  ].map((qLink) => (
                    <Link
                      key={qLink.href}
                      href={qLink.href}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-[var(--cms-active-surface)] no-underline text-inherit font-medium"
                    >
                      <span>{qLink.label}</span>
                      <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                    </Link>
                  ))}
                </div>
              ) : (
                searchResults && (
                  <>
                    {(searchResults.articles || []).length > 0 && (
                      <div>
                        <div className="px-2 py-1 font-bold uppercase text-[10px] text-[var(--cms-text-muted)]">Articles</div>
                        {searchResults.articles.map((a) => (
                          <Link
                            key={a.id}
                            href={`/studio/articles/${a.id}/edit`}
                            onClick={() => setSearchOpen(false)}
                            className="flex justify-between px-3 py-2 rounded-lg hover:bg-[var(--cms-active-surface)] no-underline text-inherit"
                          >
                            <span className="font-semibold">{a.title}</span>
                            <span className="text-[var(--cms-text-muted)]">{a.status}</span>
                          </Link>
                        ))}
                      </div>
                    )}
                    {(searchResults.colleges || []).length > 0 && (
                      <div>
                        <div className="px-2 py-1 font-bold uppercase text-[10px] text-[var(--cms-text-muted)]">Colleges</div>
                        {searchResults.colleges.map((c) => (
                          <Link
                            key={c.id}
                            href={`/studio/colleges/${c.id}/edit`}
                            onClick={() => setSearchOpen(false)}
                            className="flex justify-between px-3 py-2 rounded-lg hover:bg-[var(--cms-active-surface)] no-underline text-inherit"
                          >
                            <span className="font-semibold">{c.name}</span>
                            <span className="text-[var(--cms-text-muted)]">{[c.city, c.state].filter(Boolean).join(", ")}</span>
                          </Link>
                        ))}
                      </div>
                    )}
                    {(searchResults.courses || []).length > 0 && (
                      <div>
                        <div className="px-2 py-1 font-bold uppercase text-[10px] text-[var(--cms-text-muted)]">Courses</div>
                        {searchResults.courses.map((c) => (
                          <Link
                            key={c.id}
                            href={`/studio/courses/${c.id}/edit`}
                            onClick={() => setSearchOpen(false)}
                            className="flex justify-between px-3 py-2 rounded-lg hover:bg-[var(--cms-active-surface)] no-underline text-inherit"
                          >
                            <span className="font-semibold">{c.name}</span>
                            <span className="font-mono text-[var(--cms-text-muted)]">{c.slug}</span>
                          </Link>
                        ))}
                      </div>
                    )}
                    {(searchResults.users || []).length > 0 && (
                      <div>
                        <div className="px-2 py-1 font-bold uppercase text-[10px] text-[var(--cms-text-muted)]">Users</div>
                        {searchResults.users.map((u) => (
                          <Link
                            key={u.id}
                            href="/studio/users"
                            onClick={() => setSearchOpen(false)}
                            className="flex justify-between px-3 py-2 rounded-lg hover:bg-[var(--cms-active-surface)] no-underline text-inherit"
                          >
                            <span className="font-semibold">{u.full_name} (@{u.username})</span>
                            <span className="text-[var(--cms-text-muted)]">{u.email}</span>
                          </Link>
                        ))}
                      </div>
                    )}
                    {!searchResults.articles?.length &&
                      !searchResults.colleges?.length &&
                      !searchResults.courses?.length &&
                      !searchResults.users?.length && (
                        <div className="p-6 text-center text-[var(--cms-text-muted)]">No matching Studio records found.</div>
                      )}
                  </>
                )
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function StudioShell({ children }) {
  return (
    <StudioWorkspaceProvider>
      <StudioShellInner>{children}</StudioShellInner>
    </StudioWorkspaceProvider>
  );
}
