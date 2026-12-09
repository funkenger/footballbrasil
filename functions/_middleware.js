// Pages Function, срабатывает на каждом запросе проекта.
// 1) Посетителей из BR и AM на "/" показываем /am.html (по стране, одинаково для всех).
// 2) gclid (напрямую или из _gl как _gcl_aw) сохраняем в cookie на 90 дней.
const GEO = ["BR", "AM"];

function b64(s) {
  try { return atob(s.replace(/\./g, "=").replace(/-/g, "+").replace(/_/g, "/")); } catch { return null; }
}
function extractGclid(url) {
  const direct = url.searchParams.get("gclid");
  if (direct) return direct;
  const gl = url.searchParams.get("_gl");
  if (!gl) return null;
  const p = decodeURIComponent(gl).split("*");
  for (let i = 2; i + 1 < p.length; i += 2) {
    if (p[i] === "_gcl_aw") {
      const v = b64(p[i + 1]);
      if (v && v.startsWith("GCL.")) return v.split(".").slice(2).join(".");
    }
  }
  return null;
}

export async function onRequest(context) {
  const { request, next } = context;
  const url = new URL(request.url);
  const country = request.cf && request.cf.country;

  let response;
  if (url.pathname === "/" && GEO.includes(country)) {
    response = await context.env.ASSETS.fetch(new URL("/am.html", url));
    response = new Response(response.body, response);
  } else {
    response = await next();            // обычная статика проекта
  }

  const gclid = extractGclid(url);
  if (gclid) {
    response = new Response(response.body, response);
    response.headers.append(
      "Set-Cookie",
      "gclid=" + encodeURIComponent(gclid) + "; Path=/; Max-Age=7776000; Secure; SameSite=Lax"
    );
  }
  return response;
}
