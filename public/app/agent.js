/* Builds the privacy-safe agent payload and calls the server route. */

function agentProfile(upload) {
  const columns = (upload.profile.columns || []).filter((column) => !column.pii).map((column) => ({
    name: column.name,
    type: column.type,
    missing_rate: column.missing_rate,
    n_unique: column.n_unique,
    stats: column.stats || {},
    top: (column.top || []).slice(0, 10).map((item) => ({
      value: String(item.value).slice(0, 80),
      n: item.n,
    })),
    examples: (column.examples || []).slice(0, 5).map((value) => (
      typeof value === "string" ? value.slice(0, 80) : value
    )),
  }));
  return { file_name: upload.filename || "upload.csv", columns };
}

function agentColumns(columns) {
  return columns.filter((column) => column.role !== "drop").map((column) => ({
    name: column.name,
    type: column.type,
    role: column.role,
    description: column.description || "",
    direction: column.direction || "none",
    effort: column.cost || "none",
    range_low: column.range_low,
    range_high: column.range_high,
  }));
}

async function agentHealth() {
  const response = await fetch("/api/agent/health");
  if (!response.ok) return { status: "off" };
  return response.json();
}

async function agentTask(task, payload) {
  const response = await fetch("/api/agent/" + task, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.detail || "The agent failed.");
  return body;
}

function fillTemplate(template, payload) {
  const blanked = String(template).replace(/\{\{\s*[a-zA-Z0-9_.]+\s*\}\}/g, "");
  if (/\d/.test(blanked)) return null;
  return String(template).replace(/\{\{\s*([a-zA-Z0-9_.]+)\s*\}\}/g, (_, path) => {
    const value = path.split(".").reduce((current, key) => (current == null ? current : current[key]), payload);
    return value == null ? "not computed" : String(value);
  });
}

function mergeAgentColumns(heuristic, suggestions) {
  const byName = {};
  (suggestions || []).forEach((column) => { byName[column.name] = column; });
  return heuristic.map((column) => {
    const suggestion = byName[column.name];
    if (!suggestion) return { ...column };
    const decoded = {};
    (suggestion.codes || []).forEach((code) => { decoded[code.code] = code.meaning; });
    const documented = (suggestion.codes || []).some((code) => code.source === "known_dataset_doc");
    return {
      ...column,
      description: suggestion.description || column.description,
      decoded: Object.keys(decoded).length ? decoded : column.decoded,
      decoded_note: documented ? "from dataset docs" : "agent guess · please check",
      guess: !documented,
      role: suggestion.role || column.role,
      direction: suggestion.direction || column.direction,
      cost: suggestion.effort || column.cost,
      confidence: suggestion.confidence || column.confidence,
      why: suggestion.why || "",
      source: "llm",
    };
  });
}
