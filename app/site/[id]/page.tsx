import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import { LogoutButton } from "@/components/logout-button";
import { SnippetBlock } from "@/components/snippet-block";
import { VerifySection } from "@/components/verify-section";
import { RemixPreviewModal } from "@/components/remix-preview-modal";

// ── Async content ──────────────────────────────────────────────
async function SiteContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: site, error } = await supabase
    .from("sites")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !site) notFound();

  // Match personalizations by URL origin
  let personalizations: Array<{
    p_id: string;
    site_url: string;
    css: string;
    created_at: string;
  }> = [];
  try {
    const siteOrigin = new URL(site.url).origin;
    const { data } = await supabase
      .from("personalizations")
      .select("*")
      .like("site_url", `${siteOrigin}%`)
      .order("created_at", { ascending: false });
    if (data) personalizations = data;
  } catch {
    // URL parse failed — skip personalization fetch
  }

  const appUrl = process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : "http://localhost:3000";

  const snippet = `<script src="${appUrl}/sdk.js" defer></script>`;

  return (
    <div className="min-h-screen bg-white">
      {/* ── Nav ──────────────────────────────────────────────── */}
      <nav className="border-b border-gray-200 h-14 flex items-center justify-between px-6">
        <span className="text-sm font-medium text-black tracking-tight">
          personalisable.com
        </span>
        <LogoutButton />
      </nav>

      {/* ── Main ─────────────────────────────────────────────── */}
      <div className="max-w-4xl mx-auto px-6 py-10">
        {/* Breadcrumbs */}
        <div className="flex items-center gap-1.5 text-sm text-gray-400 mb-6">
          <Link href="/" className="hover:text-black transition-colors">
            Dashboard
          </Link>
          <span>/</span>
          <span className="text-black truncate max-w-[300px]">{site.url}</span>
        </div>

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-10">
          <h1 className="text-xl font-semibold text-black tracking-tight truncate">
            {site.url}
          </h1>
          {site.verified ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-2.5 py-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              Live
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-2.5 py-1">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
              Setup Required
            </span>
          )}
        </div>

        {/* ── Section A: Integration ─────────────────────────── */}
        <section className="mb-14">
          <h2 className="text-base font-medium text-black mb-1">Integration</h2>
          <p className="text-sm text-gray-500 mb-4">
            Add this snippet to your website&apos;s{" "}
            <code className="px-1 py-0.5 bg-gray-100 rounded text-xs font-mono">
              &lt;head&gt;
            </code>{" "}
            or before the closing{" "}
            <code className="px-1 py-0.5 bg-gray-100 rounded text-xs font-mono">
              &lt;/body&gt;
            </code>{" "}
            tag.
          </p>

          <SnippetBlock code={snippet} />

          <VerifySection
            siteId={site.id}
            siteUrl={site.url}
            verified={site.verified}
          />
        </section>

        {/* ── Section B: Active Remixes ──────────────────────── */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-medium text-black">
              Personalisations
            </h2>
            {personalizations.length > 0 && (
              <span className="text-xs text-gray-400">
                {personalizations.length}
              </span>
            )}
          </div>

          {personalizations.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {personalizations.map((p) => (
                <RemixPreviewModal key={p.p_id} pId={p.p_id} siteUrl={site.url}>
                  <div className="rounded-lg border border-gray-200 bg-white overflow-hidden hover:shadow-md transition-shadow cursor-pointer group">
                    {/* Scaled iframe preview */}
                    <div className="h-[200px] bg-gray-50 overflow-hidden relative">
                      <iframe
                        src={`${site.url}?p_id=${p.p_id}`}
                        title={`Remix ${p.p_id}`}
                        scrolling="no"
                        loading="lazy"
                        sandbox="allow-scripts allow-same-origin"
                        className="absolute top-0 left-0 origin-top-left pointer-events-none"
                        style={{
                          width: "1280px",
                          height: "720px",
                          transform: "scale(0.3125)",
                        }}
                      />
                    </div>

                    {/* Card footer */}
                    <div className="p-3 border-t border-gray-100 flex items-center justify-between">
                      <span className="text-xs font-mono text-gray-500 truncate max-w-[200px]">
                        {p.p_id}
                      </span>
                      <span className="text-xs text-gray-400">
                        {new Date(p.created_at).toLocaleDateString("en-GB", {
                          day: "numeric",
                          month: "short",
                        })}
                      </span>
                    </div>
                  </div>
                </RemixPreviewModal>
              ))}
            </div>
          ) : (
            <div className="text-center py-16 border border-dashed border-gray-200 rounded-lg">
              <p className="text-sm text-gray-400">
                No remixes yet. Visitors who use the personalisation widget will
                appear here.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

// ── Loading skeleton ───────────────────────────────────────────
function SiteSkeleton() {
  return (
    <div className="min-h-screen bg-white">
      <nav className="border-b border-gray-200 h-14 flex items-center justify-between px-6">
        <span className="text-sm font-medium text-black tracking-tight">
          personalisable.com
        </span>
        <div className="w-20 h-8 bg-gray-100 rounded-md animate-pulse" />
      </nav>
      <div className="max-w-4xl mx-auto px-6 py-10">
        <div className="h-4 w-40 bg-gray-100 rounded animate-pulse mb-6" />
        <div className="h-7 w-64 bg-gray-100 rounded animate-pulse mb-10" />
        <div className="space-y-3 mb-14">
          <div className="h-5 w-24 bg-gray-100 rounded animate-pulse" />
          <div className="h-28 bg-gray-50 rounded-lg border border-gray-200 animate-pulse" />
        </div>
        <div className="h-5 w-32 bg-gray-100 rounded animate-pulse mb-4" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="rounded-lg border border-gray-200 overflow-hidden"
            >
              <div className="h-[200px] bg-gray-100 animate-pulse" />
              <div className="p-3 border-t border-gray-100">
                <div className="h-3 w-32 bg-gray-100 rounded animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Page export ────────────────────────────────────────────────
export default function SiteDetails({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<SiteSkeleton />}>
      <SiteContent params={params} />
    </Suspense>
  );
}
