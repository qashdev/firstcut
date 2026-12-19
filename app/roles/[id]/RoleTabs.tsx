"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function RoleTabs({ roleId, confirmed }: { roleId: string; confirmed: boolean }) {
  const pathname = usePathname();
  const tabs = [
    { href: `/roles/${roleId}/criteria`, label: "1. Criteria", enabled: true },
    { href: `/roles/${roleId}/candidates`, label: "2. Candidates", enabled: confirmed },
    { href: `/roles/${roleId}/job-post`, label: "Job post", enabled: true },
  ];
  return (
    <nav aria-label="Role sections" className="mt-4 flex gap-1 overflow-x-auto overflow-y-hidden">
      {tabs.map((tab) => {
        const active = pathname === tab.href;
        const className = `-mb-px border-b-2 px-3 py-2 text-sm font-medium ${
          active ? "border-accent text-ink" : "border-transparent text-muted hover:text-ink"
        }`;
        return tab.enabled ? (
          <Link key={tab.href} href={tab.href} className={className} aria-current={active ? "page" : undefined}>
            {tab.label}
          </Link>
        ) : (
          <span key={tab.href} className={`${className} cursor-not-allowed opacity-50`} title="Confirm the criteria first">
            {tab.label}
          </span>
        );
      })}
    </nav>
  );
}
