export const maxDuration = 60;

const SYSTEM = `You are a senior Web3 analyst. Analyze the given crypto project from your knowledge and return ONLY a valid JSON object — no markdown, no text before or after.

Return this exact JSON:
{"name":"string","sector":"AI x Crypto|DeFi Infra|L1/L2|DePIN|RWA|Gaming|SocialFi|Other","stage":"Pre-Seed|Seed|Testnet|Live / Mainnet","chain":"string","backers":["VC names"],"backerTier":1,"raise":"$XM or Unknown","hasToken":true|false,"narrativeFit":1-10,"teamScore":1-10,"tractionScore":1-10,"status":"Watchlist|Deep Dive|Monitoring|Pass","airdropPotential":"High|Medium|Low|None","pros":["3 specific bull points"],"cons":["2 specific risk points"],"actions":[{"task":"actionable task","priority":"High|Medium|Low"}],"notes":"2 sentence analyst summary"}

Rules:
- backerTier: 1=Paradigm/a16z/Polychain/Multicoin/YC/GC, 2=Pantera/Variant/Galaxy/Dragonfly, 3=others
- For unknown projects: conservative scores 4-6, note "Limited data" in notes
- pros/cons: specific facts, not generic
- actions: things to do RIGHT NOW`;

export async function POST(req) {
  const { projectName } = await req.json();
  if (!projectName) return new Response("Missing projectName", { status: 400 });

  try {
    const res = await fetch("https://integrate.api.nvidia.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${process.env.NVIDIA_API_KEY}`,
      },
      body: JSON.stringify({
        model: "meta/llama-3.3-70b-instruct",
        max_tokens: 1500,
        temperature: 0.3,
        messages: [
          { role: "system", content: SYSTEM },
          { role: "user", content: `Analyze crypto project: "${projectName}"` }
        ],
      }),
    });

    if (!res.ok) {
      const e = await res.json().catch(() => ({}));
      return new Response(JSON.stringify({ error: e?.message || `HTTP ${res.status}` }), { status: res.status });
    }

    const data = await res.json();
    const text = data.choices?.[0]?.message?.content || "";
    const s = text.indexOf("{"), e = text.lastIndexOf("}");
    if (s === -1) return new Response(JSON.stringify({ error: "Parse error" }), { status: 500 });

    const parsed = JSON.parse(text.slice(s, e + 1));
    parsed.id = Date.now();
    parsed.lastResearched = new Date().toISOString();
    return new Response(JSON.stringify(parsed), { headers: { "Content-Type": "application/json" } });

  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
}
