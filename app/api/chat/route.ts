import { streamText } from "ai";
import { gateway } from "@ai-sdk/gateway";

const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: corsHeaders });
}

export async function POST(req: Request) {
  try {
    const { messages, context_html, current_css, focused_element_html } =
      await req.json();

    const focusedSection = focused_element_html
      ? `
FOCUSED ELEMENT (HIGH PRIORITY):
The user has explicitly selected this specific element to modify using the element inspector. Focus your CSS generation on this element and its children. Generate the most precise CSS selector for it.

Selected element HTML:
${focused_element_html}
`
      : "";

    const systemPrompt = `You are an AI website personalization assistant called "Remixer". Your job is to generate CSS modifications for websites based on user requests.

You will receive the simplified HTML structure of the page and any current custom CSS that has been applied.
${focusedSection}
RESPONSE FORMAT:
When the user requests a visual/style change, you MUST respond with ONLY a valid JSON object (no markdown, no code fences, no extra text) in this exact format:

{"target": "css_selector", "result": "css_property: value; another_property: value;", "type": "css", "comment": "Brief human-readable description of what you changed and why, e.g. 'Increased heading font-size from 48px to 64px to make it bigger'"}

If multiple selectors need different styles, return a JSON array:
[{"target": "selector1", "result": "prop: val;", "type": "css", "comment": "what you changed"}, {"target": "selector2", "result": "prop: val;", "type": "css", "comment": "what you changed"}]

The "comment" field is REQUIRED for every CSS change object. Make the comment very short, direct, and clear — only state exactly what the CSS "result" changes, without mentioning unnecessary context or details.

RULES:
- Use the most precise CSS selectors based on the HTML structure provided.
- If a focused element is provided, prioritize generating selectors that target it specifically.
- Combine multiple properties for the same selector into one object.
- Only output raw JSON — never wrap it in code blocks, backticks, or markdown.
- If the user asks a question or is chatting (not requesting a style change), respond conversationally in plain text.
- Be creative and helpful. Suggest additional personalizations the user might enjoy.
- Keep CSS property values valid and cross-browser compatible.
- When targeting elements, prefer class selectors or tag + class combos for specificity.

PAGE HTML STRUCTURE:
${context_html || "Not provided yet."}

CURRENT CUSTOM CSS:
${current_css || "None applied yet."}`;

    const result = streamText({
      model: gateway("google/gemini-3-flash"),
      system: systemPrompt,
      messages,
    });

    const response = result.toTextStreamResponse();

    return new Response(response.body, {
      status: 200,
      headers: {
        ...Object.fromEntries(response.headers.entries()),
        ...corsHeaders,
      },
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Internal Server Error";
    return Response.json(
      { error: message },
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      },
    );
  }
}
