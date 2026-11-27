// Paradise Bali: Cloudflare Worker.
// 1) POST /api/signup  receives the membership form (details + photo) from the website.
// 2) /staff            password-protected page where staff see sign-ups, copy details into Wodify,
//                      then delete the entry. Everything else is served as the normal website.
//
// 3) POST /api/xendit-callback  Xendit tells us when a customer's invoice is paid (optional).
// 4) Emails (optional, via Resend): staff get an email for every new sign-up and every payment,
//    and the customer gets a "payment confirmed" email once paid.
//
// Needs (set up in Cloudflare, see README): KV namespace SIGNUPS, R2 bucket PHOTOS,
// secret STAFF_PASSWORD.
// Optional secrets / variables: RESEND_API_KEY, EMAIL_FROM, STAFF_EMAIL,
// XENDIT_SECRET_KEY, XENDIT_CALLBACK_TOKEN. Anything not set is simply skipped.

// Used in the confirmation messages staff can send with one tap. Edit as needed.
const GYM_NAME = "Paradise Bali Gym & Wellness";
const GYM_ADDRESS = "Jl. Danau Tamblingan No. 174, Sanur, Bali";
const GYM_HOURS = "every day 6:30 AM to 9:00 PM";

const MAX_PHOTO = 3 * 1024 * 1024; // 3 MB (the website already shrinks photos)
const FIELDS = ["plan", "name", "email", "phone", "dob", "start", "emergency_name", "emergency_phone", "stay", "notes"];
const LABELS = { plan: "Plan", name: "Name", email: "Email", phone: "WhatsApp / phone", dob: "Date of birth", start: "Start date", emergency_name: "Emergency contact", emergency_phone: "Emergency phone", stay: "Staying at", notes: "Notes" };

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/api/signup" && request.method === "POST") return signup(request, env, ctx, url);
    if (url.pathname === "/api/xendit-callback" && request.method === "POST") return xenditCallback(request, env, ctx, url);
    if (url.pathname === "/staff" || url.pathname.startsWith("/staff/")) return staff(request, env, url);
    return env.ASSETS.fetch(request);
  },
};

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
}

async function signup(request, env, ctx, url) {
  let form;
  try { form = await request.formData(); } catch { return json({ ok: false, error: "bad request" }, 400); }
  if ((form.get("website") || "").toString().trim() !== "") return json({ ok: true }); // spam trap

  const rec = { created: new Date().toISOString() };
  for (const f of FIELDS) rec[f] = (form.get(f) || "").toString().trim().slice(0, 500);
  if (!rec.plan || !rec.name || !rec.email || !rec.phone) return json({ ok: false, error: "missing details" }, 400);
  if (form.get("consent") !== "yes") return json({ ok: false, error: "consent needed" }, 400);

  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const photo = form.get("photo");
  if (photo && typeof photo !== "string" && photo.size > 0) {
    if (!/^image\/(jpeg|png|webp)$/.test(photo.type) || photo.size > MAX_PHOTO) return json({ ok: false, error: "bad photo" }, 400);
    await env.PHOTOS.put("photos/" + id, photo.stream(), { httpMetadata: { contentType: photo.type } });
    rec.photo = id;
  }
  // newest first when listed
  const key = "s:" + String(9999999999999 - Date.now()).padStart(13, "0") + ":" + id;
  rec.id = id; rec.key = key;

  // Optional: a payment request just for this customer (Xendit invoice).
  let payUrl = "";
  const amount = parseInt((form.get("amount") || "").toString().replace(/[^0-9]/g, ""), 10);
  if (env.XENDIT_SECRET_KEY && amount >= 10000 && amount <= 100000000) {
    try {
      const inv = await createInvoice(env, rec, amount, url.origin);
      if (inv && inv.invoice_url) { payUrl = inv.invoice_url; rec.amount = amount; rec.invoice_url = payUrl; rec.invoice_id = inv.id; }
    } catch (e) { /* fall back to the normal pay button */ }
  }

  await env.SIGNUPS.put(key, JSON.stringify(rec));
  await env.SIGNUPS.put("id:" + id, key); // lets the Xendit callback find this sign-up
  ctx.waitUntil(sendEmail(env, {
    to: env.STAFF_EMAIL,
    subject: "New sign-up: " + rec.name + " (" + rec.plan + ")",
    text: "New membership sign-up\n\n" + FIELDS.filter((f) => rec[f]).map((f) => LABELS[f] + ": " + rec[f]).join("\n") +
      (rec.amount ? "\nInvoice: Rp " + rec.amount.toLocaleString("en-US") + " (waiting for payment)" : "") +
      "\n\nPhoto and details: " + url.origin + "/staff (enter it in Wodify, then delete it there)."
  }));
  return json({ ok: true, id, payUrl });
}

// ---- email (Resend) ----
async function sendEmail(env, { to, subject, text }) {
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM || !to) return;
  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: "Bearer " + env.RESEND_API_KEY, "content-type": "application/json" },
      body: JSON.stringify({ from: env.EMAIL_FROM, to: [to], subject, text }),
    });
  } catch (e) { /* never block a sign-up because an email failed */ }
}

// ---- Xendit ----
async function createInvoice(env, rec, amount, origin) {
  const r = await fetch("https://api.xendit.co/v2/invoices", {
    method: "POST",
    headers: { authorization: "Basic " + btoa(env.XENDIT_SECRET_KEY + ":"), "content-type": "application/json" },
    body: JSON.stringify({
      external_id: rec.id,
      amount,
      currency: "IDR",
      payer_email: rec.email,
      description: GYM_NAME + ": " + rec.plan + " (" + rec.name + ")",
      invoice_duration: 259200, // 3 days
      success_redirect_url: origin + "/?paid=1",
    }),
  });
  if (!r.ok) throw new Error("xendit " + r.status);
  return r.json();
}

function sameToken(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

async function xenditCallback(request, env, ctx, url) {
  if (!env.XENDIT_CALLBACK_TOKEN || !sameToken(request.headers.get("x-callback-token") || "", env.XENDIT_CALLBACK_TOKEN)) {
    return new Response("forbidden", { status: 403 });
  }
  let body; try { body = await request.json(); } catch { return new Response("bad request", { status: 400 }); }
  const id = String(body.external_id || "");
  if (body.status === "PAID" || body.status === "SETTLED") {
    const key = id && (await env.SIGNUPS.get("id:" + id));
    const raw = key && (await env.SIGNUPS.get(key));
    if (raw) {
      const rec = JSON.parse(raw);
      if (!rec.paid) {
        rec.paid = true; rec.paid_at = new Date().toISOString(); rec.paid_by = "Xendit" + (body.payment_method ? " (" + body.payment_method + ")" : "");
        await env.SIGNUPS.put(key, JSON.stringify(rec));
        ctx.waitUntil(sendEmail(env, { to: env.STAFF_EMAIL, subject: "Payment received: " + rec.name + " (" + rec.plan + ")",
          text: rec.name + " has paid for " + rec.plan + " (Rp " + Number(body.paid_amount || rec.amount || 0).toLocaleString("en-US") + ").\nWhatsApp: " + rec.phone + "\nStart date: " + (rec.start || "not given") + "\n\nOpen " + url.origin + "/staff to enter them in Wodify." }));
        ctx.waitUntil(sendEmail(env, { to: rec.email, subject: "Your " + GYM_NAME + " membership is confirmed", text: confirmText(rec) }));
      }
    }
  }
  return new Response("ok"); // always answer 200 so Xendit stops retrying
}

function authorised(request, env) {
  if (!env.STAFF_PASSWORD) return null; // not configured
  const h = request.headers.get("authorization") || "";
  if (!h.startsWith("Basic ")) return false;
  let pass = "";
  try { pass = atob(h.slice(6)).split(":").slice(1).join(":"); } catch { return false; }
  if (pass.length !== env.STAFF_PASSWORD.length) return false;
  let diff = 0;
  for (let i = 0; i < pass.length; i++) diff |= pass.charCodeAt(i) ^ env.STAFF_PASSWORD.charCodeAt(i);
  return diff === 0;
}

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function waNumber(phone) {
  let d = String(phone || "").replace(/[^0-9]/g, "");
  if (String(phone || "").trim().startsWith("0")) d = "62" + d.slice(1); // Indonesian local format
  return d;
}
function confirmText(r) {
  const first = (r.name || "").split(" ")[0] || "there";
  return `Hi ${first}, thank you for joining ${GYM_NAME}! Your payment for ${r.plan} is confirmed and your membership is set up.` +
    (r.start ? ` Start date: ${r.start}.` : "") +
    ` Find us at ${GYM_ADDRESS}, open ${GYM_HOURS}. See you soon!`;
}

async function staff(request, env, url) {
  const ok = authorised(request, env);
  if (ok === null) return new Response("Staff page not set up yet: add the STAFF_PASSWORD secret in Cloudflare.", { status: 503 });
  if (!ok) return new Response("Staff only", { status: 401, headers: { "www-authenticate": 'Basic realm="Paradise Bali staff"', "cache-control": "no-store" } });

  if (url.pathname.startsWith("/staff/photo/")) {
    const id = url.pathname.split("/").pop();
    const obj = await env.PHOTOS.get("photos/" + id);
    if (!obj) return new Response("Not found", { status: 404 });
    return new Response(obj.body, { headers: { "content-type": obj.httpMetadata?.contentType || "image/jpeg", "cache-control": "no-store", "x-robots-tag": "noindex" } });
  }

  if (url.pathname === "/staff/delete" && request.method === "POST") {
    const f = await request.formData();
    const key = (f.get("key") || "").toString();
    if (key.startsWith("s:")) {
      const rec = JSON.parse((await env.SIGNUPS.get(key)) || "{}");
      if (rec.photo) await env.PHOTOS.delete("photos/" + rec.photo);
      await env.SIGNUPS.delete(key);
      await env.SIGNUPS.delete("id:" + (rec.id || ""));
    }
    return Response.redirect(new URL("/staff", url).toString(), 303);
  }

  if (url.pathname === "/staff/paid" && request.method === "POST") {
    const f = await request.formData();
    const key = (f.get("key") || "").toString();
    if (key.startsWith("s:")) {
      const raw = await env.SIGNUPS.get(key);
      if (raw) { const rec = JSON.parse(raw); rec.paid = true; rec.paid_at = new Date().toISOString(); await env.SIGNUPS.put(key, JSON.stringify(rec)); }
    }
    return Response.redirect(new URL("/staff", url).toString(), 303);
  }

  const list = await env.SIGNUPS.list({ prefix: "s:", limit: 100 });
  const recs = [];
  for (const k of list.keys) { const v = await env.SIGNUPS.get(k.name); if (v) recs.push(JSON.parse(v)); }
  const cards = recs.map((r) => `
    <section class="c">
      ${r.photo ? `<img src="/staff/photo/${esc(r.photo)}" alt="Photo of ${esc(r.name)}">` : ""}
      <div><h2>${esc(r.name)}</h2><p class="m">${esc(r.created.replace("T", " ").slice(0, 16))} UTC</p>
      <table>${FIELDS.filter((f) => r[f]).map((f) => `<tr><th>${esc(LABELS[f])}</th><td>${esc(r[f])}</td></tr>`).join("")}</table>
      ${r.photo ? `<a class="b" href="/staff/photo/${esc(r.photo)}" download="${esc(r.name)}.jpg">Download photo</a>` : ""}
      <p class="m">${r.paid ? "Paid " + esc((r.paid_at || "").replace("T", " ").slice(0, 16)) + " UTC" + (r.paid_by ? " via " + esc(r.paid_by) : "") : (r.amount ? "Invoice sent: Rp " + esc(r.amount.toLocaleString("en-US")) + ", waiting for payment" : "Payment not marked yet")}</p>
      ${r.paid ? "" : `<form method="post" action="/staff/paid"><input type="hidden" name="key" value="${esc(r.key)}"><button>Mark as paid</button></form>`}
      <a class="b" target="_blank" rel="noopener" href="https://wa.me/${esc(waNumber(r.phone))}?text=${encodeURIComponent(confirmText(r))}">WhatsApp: confirm</a>
      <a class="b" href="mailto:${esc(r.email)}?subject=${encodeURIComponent("Your " + GYM_NAME + " membership")}&body=${encodeURIComponent(confirmText(r))}">Email: confirm</a>
      <form method="post" action="/staff/delete" onsubmit="return confirm('Delete this sign-up? Do this after it is entered in Wodify.')"><input type="hidden" name="key" value="${esc(r.key)}"><button>Entered in Wodify: delete</button></form></div>
    </section>`).join("");
  const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
  <title>Paradise Bali: sign-ups</title>
  <style>body{font:16px system-ui,sans-serif;background:#07140f;color:#f3efe3;margin:0;padding:20px;max-width:900px;margin:auto}h1{margin:0 0 4px}.c{display:flex;gap:16px;flex-wrap:wrap;background:#0e2219;border:1px solid #24503a;border-radius:16px;padding:16px;margin:16px 0}.c img{width:160px;height:200px;object-fit:cover;border-radius:12px}.c>div{flex:1;min-width:220px}.c h2{margin:0}.m{color:#a9bfb1;margin:2px 0 10px}table{border-collapse:collapse;width:100%}th{text-align:left;color:#a9bfb1;padding:4px 10px 4px 0;white-space:nowrap;vertical-align:top}td{padding:4px 0;word-break:break-word}.b,button{display:inline-block;margin:12px 8px 0 0;padding:10px 16px;border-radius:999px;border:2px solid #c6ff2e;background:none;color:#c6ff2e;font-weight:700;text-decoration:none;cursor:pointer;font-size:15px}</style>
  <h1>New sign-ups</h1><p class="m">${recs.length} waiting. Enter each one in Wodify, then delete it here.</p>${cards || "<p>No sign-ups waiting.</p>"}`;
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });
}
