import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
// import { redirect } from "next/navigation";
import { AddSiteModal } from "@/components/add-site-modal";
import { LogoutButton } from "@/components/logout-button";
import Link from "next/link";
import { Navbar } from "./components/landing/navbar";
// import { Hero } from "@/components/landing/hero";
import { Features } from "./components/landing/features";
import { HowItWorks } from "./components/landing/how-it-works";
import { Demo } from "./components/landing/demo";
import { UseCases } from "./components/landing/use-cases";
// import { Pricing } from "./components/landing/pricing";
import { Footer } from "./components/landing/footer";
import { Hero } from "./components/landing/hero";

// ── Async content wrapped in Suspense ──────────────────────────
async function DashboardContent() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();

  if (!data?.claims)
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main>
          <Hero />
          <Features />
          <HowItWorks />
          <Demo />
          <UseCases />
          {/* <Pricing /> */}
        </main>
        <Footer />
      </div>
    );

  const { data: sites } = await supabase
    .from("sites")
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <div className="min-h-screen bg-white">
      {/* ── Nav ──────────────────────────────────────────────── */}
      <nav className="border-b border-gray-200 h-14 flex items-center justify-between px-6">
        <span className="text-sm font-medium text-black tracking-tight">
          personalisable.com
        </span>
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-500 hidden sm:block">
            {data.claims.email as string}
          </span>
          <LogoutButton />
        </div>
      </nav>

      {/* ── Main ─────────────────────────────────────────────── */}
      <div className="max-w-6xl mx-auto px-6 py-10">
        {/* Header row */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <h1 className="text-2xl font-semibold text-black tracking-tight">
            Personalisables
          </h1>
          <div className="flex items-center gap-3">
            <AddSiteModal />
          </div>
        </div>

        {/* Grid */}
        {sites && sites.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {sites.map((site) => (
              <Link
                key={site.id}
                href={`/site/${site.id}`}
                className="group block rounded-lg border border-gray-200 bg-white overflow-hidden hover:shadow-md transition-shadow"
              >
                {/* Iframe preview */}
                <div className="h-[180px] bg-gray-50 overflow-hidden relative border-b border-gray-100">
                  <iframe
                    src={site.url}
                    title={site.url}
                    scrolling="no"
                    loading="lazy"
                    sandbox="allow-scripts allow-same-origin"
                    className="absolute top-0 left-0 origin-top-left pointer-events-none"
                    style={{
                      width: "1280px",
                      height: "720px",
                      transform: "scale(0.25)",
                    }}
                  />
                </div>

                {/* Footer */}
                <div className="p-4">
                  <p className="text-sm font-medium text-black truncate group-hover:underline">
                    {site.url}
                  </p>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-xs text-gray-400">
                      {new Date(site.created_at).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                    {site.verified ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-2 py-0.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        Live
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-2 py-0.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                        Unverified
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          /* Empty state */
          <div className="text-center py-24 border border-dashed border-gray-200 rounded-lg">
            <div className="text-3xl mb-3">
              <span role="img" aria-label="sparkle">
                ✦
              </span>
            </div>
            <h3 className="text-base font-medium text-black mb-1">
              No websites yet
            </h3>
            <p className="text-sm text-gray-500 mb-5">
              Add your first website to start personalising it with AI.
            </p>
            <AddSiteModal />
          </div>
        )}
      </div>
    </div>
  );
}

// ── Loading skeleton ───────────────────────────────────────────
function DashboardSkeleton() {
  return (
    <div className="min-h-screen bg-white">
      <nav className="border-b border-gray-200 h-14 flex items-center justify-between px-6">
        <span className="text-sm font-medium text-black tracking-tight">
          personalisable.com
        </span>
        <div className="w-20 h-8 bg-gray-100 rounded-md animate-pulse" />
      </nav>
      <div className="max-w-6xl mx-auto px-6 py-10">
        <div className="flex items-center justify-between mb-8">
          <div className="w-48 h-8 bg-gray-100 rounded-md animate-pulse" />
          <div className="w-28 h-9 bg-gray-100 rounded-md animate-pulse" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="rounded-lg border border-gray-200 overflow-hidden"
            >
              <div className="h-[180px] bg-gray-100 animate-pulse" />
              <div className="p-4 space-y-2">
                <div className="h-4 w-3/4 bg-gray-100 rounded animate-pulse" />
                <div className="h-3 w-1/3 bg-gray-100 rounded animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Page export ────────────────────────────────────────────────
export default function Dashboard() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}
