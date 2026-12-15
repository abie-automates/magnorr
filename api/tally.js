// Receives Tally "FORM_RESPONSE" webhooks and writes the lead into Attio.
// Needs the ATTIO_API_KEY environment variable (Attio > Workspace settings > Developers > access token
// with read-write on Records and List entries). Without it the function answers 503 and Tally retries later.
const ATTIO = "https://api.attio.com/v2";
const FORM_ID = "GezNae";
const CA_FORM_ID = "YjZ15d"; // Canada free ad (go.magnorpartners.com/ca), budgets in CAD

async function attio(path, body) {
  const r = await fetch(ATTIO + path, {
    method: "PUT",
    headers: { Authorization: "Bearer " + process.env.ATTIO_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const text = await r.text();
  if (!r.ok) throw new Error("Attio " + path + " " + r.status + " " + text.slice(0, 400));
  return JSON.parse(text);
}

function answer(fields, label) {
  const f = fields.find((x) => (x.label || "").trim().toLowerCase() === label.toLowerCase());
  if (!f || f.value == null) return "";
  if (Array.isArray(f.value)) {
    const opts = f.options || [];
    return f.value.map((id) => (opts.find((o) => o.id === id) || {}).text || id).join(", ");
  }
  return String(f.value).trim();
}

function domainOf(site) {
  return site.toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split(/[\/?#\s]/)[0];
}

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ ok: false, error: "POST only" });
  if (!process.env.ATTIO_API_KEY) return res.status(503).json({ ok: false, error: "ATTIO_API_KEY is not set" });
  const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
  const data = body.data || {};
  if (body.eventType !== "FORM_RESPONSE" || (data.formId !== FORM_ID && data.formId !== CA_FORM_ID)) return res.status(400).json({ ok: false, error: "unexpected payload" });

  const fields = data.fields || [];
  const name = answer(fields, "Name");
  const website = answer(fields, "Website");
  const isCA = data.formId === CA_FORM_ID;
  const phone = answer(fields, "Phone (WhatsApp)") || answer(fields, "Phone");
  const email = answer(fields, "Email");
  const rawBudget = answer(fields, "Monthly ad budget") || answer(fields, "Monthly ad budget (CAD)");
  const budget = isCA && rawBudget ? "CAD " + rawBudget.replace(/^Under/, "under") : rawBudget;
  const source = answer(fields, "source");
  const domain = domainOf(website);
  const qualified = budget && budget !== "Under ₹1 lakh" && budget !== "CAD under $5,000";
  const errors = [];
  let companyId = null;

  try {
    if (!domain || domain.indexOf(".") < 0) throw new Error("no usable website: " + website);
    const c = await attio("/objects/companies/records?matching_attribute=domains", { data: { values: { domains: [{ domain }] } } });
    companyId = c.data.id.record_id;
  } catch (e) { errors.push(String(e.message)); }

  if (email) {
    try {
      const values = { email_addresses: [{ email_address: email }] };
      if (name) values.name = [{ first_name: name.split(" ")[0], last_name: name.split(" ").slice(1).join(" "), full_name: name }];
      if (phone) values.phone_numbers = [{ original_phone_number: phone }];
      await attio("/objects/people/records?matching_attribute=email_addresses", { data: { values } });
    } catch (e) { errors.push(String(e.message)); }
  }

  if (companyId) {
    try {
      const entry = {
        lead_stage: qualified ? "Qualified" : "New",
        lead_source: isCA ? "Canada free ad" : source === "regional-free-ad" ? "Regional free ad" : "Free ad quiz",
        contact_name: name,
        contact_email: email,
        utm_source: answer(fields, "utm_source"),
        utm_campaign: answer(fields, "utm_campaign"),
      };
      if (phone) entry.whatsapp = phone;
      if (budget) entry.monthly_ad_spend = budget;
      Object.keys(entry).forEach((k) => { if (entry[k] === "") delete entry[k]; });
      await attio("/lists/inbound_leads/entries", { data: { parent_record_id: companyId, parent_object: "companies", entry_values: entry } });
    } catch (e) { errors.push(String(e.message)); }
  }

  if (errors.length) { console.error("tally->attio", errors); return res.status(502).json({ ok: false, errors }); }
  return res.status(200).json({ ok: true });
};
