
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navigation = [
  { label: "Overview", href: "/", icon: "overview" },
  { label: "New Analysis", href: "/workspace/new", icon: "analysis" },
];

export default function WorkspaceShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const pageTitle = pathname.startsWith("/workspace/new")
    ? "New Analysis"
    : "Overview";

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] md:flex">
      <aside className="z-20 w-full border-b border-slate-200 bg-white md:fixed md:inset-y-0 md:left-0 md:flex md:w-64 md:flex-col md:border-b-0 md:border-r">
        <div className="flex items-center gap-3 px-5 py-5 md:px-6 md:py-7">
          <Link href="/" className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-lg font-bold text-white shadow-sm shadow-indigo-200">
              T
            </span>
            <span className="min-w-0">
              <span className="block text-lg font-bold tracking-tight text-slate-900">
                TokenWise
              </span>
              <span className="block text-[11px] font-medium tracking-wide text-slate-500">
                AI COST INTELLIGENCE
              </span>
            </span>
          </Link>
        </div>

        <div className="hidden px-6 pb-3 pt-7 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 md:block">
          Workspace
        </div>

        <nav aria-label="Workspace navigation" className="flex gap-2 overflow-x-auto px-3 pb-3 md:flex-col md:px-4">
          {navigation.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-11 shrink-0 items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition-colors md:px-4 ${
                  active
                    ? "border-indigo-100 bg-indigo-50 text-indigo-700"
                    : "border-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <NavigationIcon name={item.icon} active={active} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto hidden p-4 md:block">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-semibold text-slate-800">
              Make every token count
            </p>
            <p className="mt-1.5 text-xs leading-5 text-slate-500">
              Explore workload costs and evidence-backed optimization opportunities.
            </p>
            <Link
              href="/workspace/new"
              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Start an analysis <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </aside>

      <main className="min-w-0 flex-1 md:ml-64">
        <header className="flex min-h-[72px] items-center justify-between border-b border-slate-200 bg-white px-5 py-4 sm:px-8 lg:px-10">
          <div className="min-w-0">
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-500">
              <span>Workspace</span>
              <span aria-hidden="true" className="text-slate-300">/</span>
              <span className="truncate font-medium text-slate-700">{pageTitle}</span>
            </nav>
            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              AI cost intelligence for your workloads
            </p>
          </div>
        </header>

        <div className="page-enter workspace-content px-4 py-6 sm:px-7 sm:py-8 lg:px-10 lg:py-10">
          {children}
        </div>
      </main>
    </div>
  );
}

function NavigationIcon({
  name,
  active,
}: {
  name: string;
  active: boolean;
}) {
  const iconClass = `h-[18px] w-[18px] ${active ? "text-indigo-600" : "text-slate-400"}`;

  return (
    <svg
      aria-hidden="true"
      className={iconClass}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {name === "overview" ? (
        <>
          <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
          <rect x="13.5" y="3.5" width="7" height="5" rx="1.5" />
          <rect x="13.5" y="11.5" width="7" height="9" rx="1.5" />
          <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
        </>
      ) : (
        <>
          <path d="M12 3.5v17" />
          <path d="M3.5 12h17" />
          <circle cx="12" cy="12" r="8.5" />
        </>
      )}
    </svg>
  );
}
