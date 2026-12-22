
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navigation = [
  { label: "Overview", href: "/workspace", icon: "⌂" },
  { label: "New Analysis", href: "/workspace/new", icon: "✦" },
  { label: "My Workloads", href: "/workspace/workloads", icon: "▤" },
  { label: "Model Explorer", href: "/models", icon: "◈" },
];

export default function WorkspaceShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-[#1b1024] text-white md:flex">
      {/* Sidebar */}
      <aside className="glass-panel z-20 flex w-full flex-col border-b border-white/10 md:fixed md:inset-y-0 md:left-0 md:w-[260px] md:border-b-0 md:border-r">
        <div className="flex items-center justify-between px-6 py-6">
          <Link href="/" className="text-2xl font-bold tracking-tight">
            Token<span className="text-[#d69ab8]">Wise</span>
            <span className="ml-2 text-xs font-normal text-[#a995ad]">
              AI INTELLIGENCE
            </span>
          </Link>
        </div>

        <div className="px-5 pb-3 pt-5 text-[10px] font-semibold uppercase tracking-[0.25em] text-[#a995ad]">
          Workspace
        </div>

        <nav className="flex gap-2 overflow-x-auto px-3 pb-4 md:flex-col">
          {navigation.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/workspace" &&
                pathname.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-sm transition-all duration-300 ${
                  active
                    ? "border border-[#d69ab8]/20 bg-gradient-to-r from-[#7b2948]/60 to-[#8056a0]/30 text-white shadow-[0_0_25px_rgba(128,86,160,0.15)]"
                    : "border border-transparent text-[#d0c1d2] hover:border-white/10 hover:bg-white/5 hover:text-white"
                }`}
              >
                <span className="text-lg text-[#d69ab8]">
                  {item.icon}
                </span>
                {item.label}
                {active && (
                  <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#d69ab8]" />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto hidden p-5 md:block">
          <div className="glass-card rounded-2xl p-4">
            <p className="text-xs font-semibold text-[#d69ab8]">
              TOKENWISE INTELLIGENCE
            </p>
            <p className="mt-2 text-xs leading-5 text-[#d0c1d2]">
              Make smarter AI model decisions through cost intelligence.
            </p>
            <Link
              href="/"
              className="mt-4 inline-block text-xs text-white transition hover:text-[#d69ab8]"
            >
              ← Back to home
            </Link>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="relative min-w-0 flex-1 overflow-hidden md:ml-[260px]">
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-[#8056a0]/15 blur-[120px]" />
        <div className="pointer-events-none absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-[#7b2948]/15 blur-[120px]" />

        <header className="relative z-10 flex items-center justify-between border-b border-white/10 px-6 py-5 md:px-10">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#a995ad]">
              TokenWise / Workspace
            </p>
            <p className="mt-1 text-sm text-[#d0c1d2]">
              AI Cost Intelligence Platform
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-[#78d6ad]/20 bg-[#78d6ad]/10 px-3 py-1.5">
            <span className="h-2 w-2 rounded-full bg-[#78d6ad]" />
            <span className="text-xs text-[#b8e8d3]">System ready</span>
          </div>
        </header>

        <div className="page-enter relative z-10 p-5 md:p-10">
          {children}
        </div>
      </main>
    </div>
  );
}
