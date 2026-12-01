"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, FileEdit, LogOut, RefreshCw, UserCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ProfileData } from "@/data/profile";
import { AdminGardenTab, type GardenEntryItem } from "./AdminGardenTab";
import { AdminPagesTab, type PageItem, type ProjectItem } from "./AdminPagesTab";
import { AdminProfileTab } from "./AdminProfileTab";
import { AdminSyncTab, type SyncStatusSnapshot } from "./AdminSyncTab";

type AdminTab = "garden" | "pages" | "profile" | "sync";

interface AdminStudioProps {
  initialGarden: GardenEntryItem[];
  initialNow: PageItem | null;
  initialUses: PageItem | null;
  initialProjects: ProjectItem[];
  initialProfile: ProfileData;
  initialSync: SyncStatusSnapshot;
}

export function AdminStudio({
  initialGarden,
  initialNow,
  initialUses,
  initialProjects,
  initialProfile,
  initialSync,
}: AdminStudioProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>("garden");
  const [profileState, setProfileState] = useState<ProfileData>(initialProfile);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    await fetch("/api/admin/login", { method: "DELETE" });
    router.refresh();
  };

  const tabs: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: "garden", label: "Blogs / Garden", icon: <BookOpen className="w-3.5 h-3.5" /> },
    { id: "pages", label: "Pages & Projects", icon: <FileEdit className="w-3.5 h-3.5" /> },
    { id: "profile", label: "Profile & LinkedIn", icon: <UserCheck className="w-3.5 h-3.5" /> },
    { id: "sync", label: "Live Sync", icon: <RefreshCw className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="space-y-6">
      {/* Top Tab Bar + Sign Out */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div
          className="inline-flex flex-wrap items-center p-1 rounded-lg border border-hairline bg-surface self-start"
          role="tablist"
          aria-label="Admin Studio Sections"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "inline-flex items-center gap-2 px-3 py-1.5 rounded-md font-mono text-xs transition-colors",
                  active
                    ? "bg-surface-elevated text-ink font-medium border border-hairline-hover/80"
                    : "text-ink-muted hover:text-ink border border-transparent"
                )}
              >
                <span className={active ? "text-accent" : ""}>{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => void handleLogout()}
          disabled={loggingOut}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-hairline bg-surface hover:border-hairline-hover font-mono text-xs text-ink-muted hover:text-ink transition-colors self-start md:self-auto"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>{loggingOut ? "Signing out..." : "Sign Out"}</span>
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === "garden" && <AdminGardenTab initialEntries={initialGarden} />}
      {activeTab === "pages" && (
        <AdminPagesTab
          initialNow={initialNow}
          initialUses={initialUses}
          initialProjects={initialProjects}
        />
      )}
      {activeTab === "profile" && (
        <AdminProfileTab initialProfile={profileState} onProfileSaved={setProfileState} />
      )}
      {activeTab === "sync" && <AdminSyncTab initialStatus={initialSync} />}
    </div>
  );
}

