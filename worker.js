// Cloudflare Worker - Q PC AI backend
// Set AI_API_KEY as a Worker secret. Do NOT put it in index.html.
export default {
  async fetch(request, env) {
    const corsHeaders = {
      "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN || "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }
    const url = new URL(request.url);
    if (url.pathname !== "/chat" || request.method !== "POST") {
      return Response.json({ error: "Not found" }, { status: 404, headers: corsHeaders });
    }
    if (!env.AI_API_KEY) {
      return Response.json({ error: "AI_API_KEY is not configured" }, { status: 503, headers: corsHeaders });
    }

    try {
      const body = await request.json();
      const message = typeof body.message === "string" ? body.message.trim() : "";
      const language = body.language === "en" ? "English" : "Persian";
      if (!message || message.length > 2000) {
        return Response.json({ error: "Message must be 1-2000 characters." }, { status: 400, headers: corsHeaders });
      }

      const upstream = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${env.AI_API_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: env.AI_MODEL || "gpt-4o-mini",
          messages: [
            { role: "system", content: `You are Q PC AI, a helpful assistant. Reply in ${language}. Be clear, friendly, and safe.` },
            { role: "user", content: message }
          ],
          max_tokens: 700
        })
      });

      const result = await upstream.json();
      if (!upstream.ok) {
        return Response.json({ error: result.error?.message || "AI provider error" }, { status: upstream.status, headers: corsHeaders });
      }
      const reply = result.choices?.[0]?.message?.content || "No response.";
      return Response.json({ reply }, { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    } catch (error) {
      return Response.json({ error: "Server error" }, { status: 500, headers: corsHeaders });
    }
  }
};
