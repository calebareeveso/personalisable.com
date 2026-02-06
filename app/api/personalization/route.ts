import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: corsHeaders });
}

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const p_id = url.searchParams.get("p_id");

    if (!p_id) {
      return Response.json(
        { error: "p_id query parameter is required" },
        { status: 400, headers: corsHeaders }
      );
    }

    const { data, error } = await supabase
      .from("personalizations")
      .select("*")
      .eq("p_id", p_id)
      .single();

    if (error) {
      return Response.json(
        { error: "Personalization not found" },
        { status: 404, headers: corsHeaders }
      );
    }

    return Response.json(data, { headers: corsHeaders });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Internal server error";
    return Response.json(
      { error: message },
      { status: 500, headers: corsHeaders }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { p_id, site_url, css, chat_history } = body;

    if (!p_id) {
      return Response.json(
        { error: "p_id is required" },
        { status: 400, headers: corsHeaders }
      );
    }

    const { data, error } = await supabase
      .from("personalizations")
      .upsert(
        {
          p_id,
          site_url: site_url || "",
          css: css || "",
          chat_history: chat_history || [],
        },
        { onConflict: "p_id" }
      )
      .select()
      .single();

    if (error) {
      return Response.json(
        { error: error.message },
        { status: 500, headers: corsHeaders }
      );
    }

    return Response.json(data, { headers: corsHeaders });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Internal server error";
    return Response.json(
      { error: message },
      { status: 500, headers: corsHeaders }
    );
  }
}
