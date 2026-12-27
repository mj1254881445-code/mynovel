/**
 * MyNovel V3 — Cloudflare Worker proxy for Brave Search API.
 * Store BRAVE_API_KEY as a Worker Secret. Never put it in GitHub Pages.
 */
const ALLOWED_ORIGIN = "https://mj1254881445-code.github.io";
const ALLOWED_DOMAINS = [
  "qidian.com", "qdmm.com", "yuewen.com", "jjwxc.net",
  "fanqienovel.com", "zongheng.com", "17k.com", "ciweimao.com",
  "xxsy.net", "qimao.com", "weread.qq.com", "book.qq.com"
];

function cors(origin) {
  const allowed = origin === ALLOWED_ORIGIN ? origin : ALLOWED_ORIGIN;
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}
function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...cors(origin), "Cache-Control": "no-store" }
  });
}
function isAllowedHost(host) {
  const h = host.toLowerCase().replace(/^www\./, "");
  return ALLOWED_DOMAINS.some(d => h === d || h.endsWith("." + d));
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors(origin) });
    }
    const url = new URL(request.url);
    if (url.pathname === "/health") return json({ ok: true, service: "MyNovel Search API", version: "3.0" }, 200, origin);
    if (url.pathname !== "/search") return json({ error: "Not found" }, 404, origin);
    if (request.method !== "GET") return json({ error: "Method not allowed" }, 405, origin);
    if (origin && origin !== ALLOWED_ORIGIN) return json({ error: "Origin not allowed" }, 403, origin);
    if (!env.BRAVE_API_KEY) return json({ error: "Worker 尚未配置 BRAVE_API_KEY Secret" }, 503, origin);

    const q = (url.searchParams.get("q") || "").trim();
    if (q.length < 2 || q.length > 80) return json({ error: "搜索词长度需为 2–80 个字符" }, 400, origin);

    const sites = ALLOWED_DOMAINS.map(d => "site:" + d).join(" OR ");
    const query = q + " 小说 (" + sites + ")";
    const api = new URL("https://api.search.brave.com/res/v1/web/search");
    api.searchParams.set("q", query);
    api.searchParams.set("count", "20");
    api.searchParams.set("country", "CN");
    api.searchParams.set("search_lang", "zh-hans");
    api.searchParams.set("ui_lang", "zh-CN");
    api.searchParams.set("safesearch", "moderate");
    api.searchParams.set("text_decorations", "false");

    try {
      const upstream = await fetch(api.toString(), {
        headers: { "Accept": "application/json", "X-Subscription-Token": env.BRAVE_API_KEY }
      });
      if (!upstream.ok) {
        const message = upstream.status === 401 || upstream.status === 403
          ? "Brave API 密钥无效或账户未启用"
          : "Brave Search API 返回 HTTP " + upstream.status;
        return json({ error: message }, 502, origin);
      }
      const payload = await upstream.json();
      const raw = payload.web && Array.isArray(payload.web.results) ? payload.web.results : [];
      const results = raw.map(item => {
        try {
          const parsed = new URL(item.url);
          return {
            title: String(item.title || "未命名").slice(0, 180),
            url: parsed.toString(),
            domain: parsed.hostname.replace(/^www\./, ""),
            description: String(item.description || "").replace(/<[^>]*>/g, "").slice(0, 360)
          };
        } catch { return null; }
      }).filter(x => x && isAllowedHost(new URL(x.url).hostname)).slice(0, 10);
      return json({ ok: true, count: results.length, results }, 200, origin);
    } catch (error) {
      return json({ error: "搜索服务暂时不可用，请稍后重试" }, 502, origin);
    }
  }
};
