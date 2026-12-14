const STEPS = [
  ["Upload", "CSV or sample"],
  ["Profile", "what is in the file"],
  ["Columns", "agent drafts, you confirm"],
  ["Target", "what counts as yes"],
  ["Hypotheses", "what could break"],
  ["Run", "seeded engine"],
  ["Report", "results + CI"],
];
const ROLES = {
  actionable: ["Actionable", "#F2C14E"],
  immutable: ["Immutable", "#6B7385"],
  protected: ["Protected", "#FF4F93"],
  possible_proxy: ["Possible proxy", "#7C9CFF"],
  target: ["Target", "#2DD4BF"],
  model_score: ["Model score", "#2DD4BF"],
  model_decision: ["Model decision", "#2DD4BF"],
  id: ["ID", "#3A4254"],
  drop: ["Drop", "#3A4254"],
};
const FAMILIES = [
  ["gameability", "Gameability", "pk"],
  ["invariance", "Invariance", "bl"],
  ["group_fairness", "Group fairness", "tl"],
  ["calibration", "Calibration", "am"],
  ["proxy", "Proxy", "bl"],
  ["data_checks", "Data checks", ""],
];
const OPTIONS = [
  ["A", "My CSV has my model’s scores", "Pick the score or decision column. Fairness, calibration and proxy tests run; counterfactual tests need a callable model."],
  ["B", "Upload my model", "ONNX or skops. Pickle and joblib are rejected for safety."],
  ["C", "Call my model’s API", "HTTPS endpoint with a query budget. The auth header stays in memory for this run."],
  ["D", "Build a reference model", "Janus trains one on your target so you can try every test today.", "Sample default"],
];
const WHY = {
  actionable: "A person could realistically change this, so Janus tests whether changing it alone can flip a decision.",
  immutable: "A fact about the applicant’s past or situation that they cannot quickly change.",
  protected: "A protected characteristic: it must never change a decision on its own. Gets an invariance and a fairness test.",
  possible_proxy: "Not protected itself, but may stand in for one. Janus checks how well it predicts protected traits.",
  target: "The outcome the model is trying to predict.",
  model_score: "Looks like a score the model already produced.",
  model_decision: "Looks like a decision the model already produced.",
  id: "An identifier. It is not used as a feature.",
  drop: "Dropped before the tests.",
};

const state = {
  step: 0,
  upload: null,
  draft: null,
  columns: null,
  opened: new Set(),
  selected: 0,
  confirmed: new Set(),
  schemaMeta: null,
  agentStatus: "off",
  agentTarget: null,
  targetOpen: false,
  targetName: "",
  positive: "",
  choice: "D",
  chosen: null,
  preview: null,
  training: false,
  hypotheses: null,
  family: "all",
  recipes: [],
  job: null,
  results: null,
  meta: null,
  log: [],
  section: "gameability",
};

const $ = (id) => document.getElementById(id);

function show(step) {
  const next = Math.max(0, Math.min(6, step));
  if (next > furthest()) return;
  state.step = next;
  document.querySelectorAll(".page").forEach((page) => {
    page.classList.toggle("on", Number(page.dataset.s) === next);
  });
  renderRail();
  $("crumb").textContent = STEPS[next][0];
  const chip = $("dsChip");
  if (state.upload && next > 0) {
    chip.hidden = false;
    chip.textContent = state.upload.filename + " · " + state.upload.n_rows + " × " + state.upload.n_columns;
  } else {
    chip.hidden = true;
  }
  $("back").style.visibility = next ? "visible" : "hidden";
  renderPrimary();
  try { history.replaceState(null, "", "#" + next); } catch { /* ignore */ }
  window.scrollTo(0, 0);
  if (next === 3 && state.choice === "D" && !state.preview && !state.training) train();
}

function furthest() {
  if (state.results) return 6;
  if (state.job) return 5;
  if (state.hypotheses) return 4;
  if (state.modelReady) return 4;
  if (state.columns) return 3;
  if (state.upload) return 2;
  return 0;
}

function renderRail() {
  $("steps").innerHTML = "";
  STEPS.forEach((item, index) => {
    const done = index < state.step;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "st" + (done ? " done" : index === state.step ? " on" : "");
    button.disabled = index > furthest();
    button.innerHTML = "<b>" + (done ? "✓" : String(index + 1)) + "</b><div>" + item[0] + "<small>" + item[1] + "</small></div>";
    button.addEventListener("click", () => show(index));
    $("steps").appendChild(button);
  });
}

function renderPrimary() {
  const button = $("primary");
  const note = $("note");
  button.disabled = false;
  button.onclick = null;
  const labels = [
    "Load file →",
    "Draft columns with agent →",
    "Confirm " + ((state.columns && state.columns.length) || "") + " columns →",
    "Use this model →",
    "Run crash test →",
    "View report →",
    "results.json",
  ];
  const notes = [
    "",
    "Personal columns are dropped before the agent runs.",
    "You can edit every field. Nothing runs until you confirm.",
    "",
    "Baseline battery always runs in addition.",
    "",
    "",
  ];
  button.textContent = labels[state.step].replace("Confirm  columns", "Confirm columns");
  note.textContent = notes[state.step];
  if (state.step === 0) {
    button.onclick = () => $("file").click();
  } else if (state.step === 1) {
    button.id = "primary";
    button.dataset.testid = "to-schema";
    button.disabled = !state.upload;
    button.onclick = () => draftColumns(false);
  } else if (state.step === 2) {
    button.dataset.testid = "confirm-columns";
    button.disabled = !canConfirmAll();
    button.onclick = confirmColumns;
  } else if (state.step === 3) {
    button.dataset.testid = "confirm-model";
    button.onclick = confirmModel;
  } else if (state.step === 4) {
    button.dataset.testid = "run";
    button.disabled = !state.hypotheses;
    button.onclick = startRun;
  } else if (state.step === 5) {
    button.disabled = !state.results;
    button.onclick = () => show(6);
  } else {
    button.dataset.testid = "download-json";
    button.onclick = () => { if (state.results) download("results.json"); };
  }
}

function canConfirmAll() {
  if (!state.columns) return false;
  return state.columns.every((column) => {
    if (column.role !== "protected" && column.role !== "target") return true;
    return state.opened.has(column.name);
  });
}

async function api(url, options) {
  const response = await fetch(url, options);
  const text = await response.text();
  let body = null;
  try { body = text ? JSON.parse(text) : null; } catch { body = { detail: text }; }
  if (!response.ok) {
    const detail = body && (body.detail || body.message);
    throw new Error(typeof detail === "string" ? detail : "Request failed");
  }
  return body;
}

$("back").addEventListener("click", () => show(state.step - 1));
$("try-sample").addEventListener("click", () => {
  const form = new FormData();
  form.set("sample", "german_credit");
  sendUpload(form);
});
$("file").addEventListener("change", (event) => {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  const form = new FormData();
  form.set("file", file);
  sendUpload(form);
});
const drop = $("drop");
drop.addEventListener("dragover", (event) => { event.preventDefault(); drop.classList.add("over"); });
drop.addEventListener("dragleave", () => drop.classList.remove("over"));
drop.addEventListener("drop", (event) => {
  event.preventDefault();
  drop.classList.remove("over");
  const file = event.dataTransfer.files && event.dataTransfer.files[0];
  if (!file) return;
  const form = new FormData();
  form.set("file", file);
  sendUpload(form);
});

async function sendUpload(form) {
  $("upload-error").textContent = "";
  $("upload-skeleton").hidden = false;
  try {
    state.upload = await api("/api/lab/uploads", { method: "POST", body: form });
    resetAfterUpload();
    renderProfile();
    show(1);
  } catch (error) {
    $("upload-error").textContent = error.message;
  } finally {
    $("upload-skeleton").hidden = true;
  }
}

function resetAfterUpload() {
  state.draft = null;
  state.columns = null;
  state.opened = new Set();
  state.confirmed = new Set();
  state.selected = 0;
  state.hypotheses = null;
  state.results = null;
  state.job = null;
  state.preview = null;
  state.chosen = null;
  state.modelReady = false;
  state.agentTarget = null;
  state.log = [];
  state.recipes = [];
}

function renderProfile() {
  const upload = state.upload;
  const columns = upload.profile.columns || [];
  $("row-count").textContent = String(upload.n_rows);
  $("col-count").textContent = String(upload.n_columns);
  const numeric = columns.filter((column) => column.type === "numeric" || column.type === "boolean").length;
  $("col-split").textContent = "columns · " + numeric + " numeric, " + (columns.length - numeric) + " categorical";
  const missing = columns.reduce((sum, column) => sum + (column.missing_n || 0), 0);
  const cells = (upload.n_rows || 0) * (upload.n_columns || 0);
  $("missing-cells").textContent = cells ? percentText(missing / cells) : "—";
  const dropped = upload.profile.dropped_pii || [];
  $("pii-count").textContent = String(dropped.length);
  $("sample-note").textContent = upload.sample_note || upload.encoding || "";
  const body = $("prof");
  body.innerHTML = "";
  columns.forEach((column) => body.appendChild(profileRow(column)));
  const errors = upload.errors || [];
  $("parse-errors").textContent = errors.length
    ? errors.map((item) => "Line " + item.line + ": " + item.message).join(" ")
    : "";
}

function profileRow(column) {
  const row = document.createElement("tr");
  const name = document.createElement("td");
  name.className = "mono";
  name.style.fontSize = "13.5px";
  name.textContent = column.name;
  const type = document.createElement("td");
  const badge = document.createElement("span");
  const numeric = column.type === "numeric" || column.type === "boolean";
  badge.className = "ty " + (numeric ? "n" : "c");
  badge.textContent = column.type;
  type.appendChild(badge);
  const missing = document.createElement("td");
  missing.innerHTML = '<div class="miss"><s><i style="transform:scaleX(' + Math.max(0, Math.min(1, column.missing_rate || 0)) + ')"></i></s>' + percentText(column.missing_rate) + "</div>";
  const unique = document.createElement("td");
  unique.className = "mono";
  unique.style.color = "var(--t2)";
  unique.textContent = String(column.n_unique);
  const values = document.createElement("td");
  if (numeric && column.stats && column.stats.min != null) {
    const span = document.createElement("span");
    span.className = "mono";
    span.style.color = "var(--t2)";
    span.textContent = column.stats.min + " – " + column.stats.max;
    values.appendChild(span);
  } else {
    const wrap = document.createElement("div");
    wrap.className = "vals";
    const top = column.top || [];
    top.slice(0, 5).forEach((item) => {
      const chip = document.createElement("i");
      chip.textContent = item.value;
      wrap.appendChild(chip);
    });
    if (top.length > 5) {
      const more = document.createElement("i");
      more.textContent = "+" + (top.length - 5);
      wrap.appendChild(more);
    }
    values.appendChild(wrap);
  }
  const sparkCell = document.createElement("td");
  sparkCell.appendChild(spark(column.spark || []));
  row.append(name, type, missing, unique, values, sparkCell);
  return row;
}

function percentText(value) {
  if (value == null || Number.isNaN(value)) return "—";
  return String(Math.round(value * 1000) / 10) + "%";
}

function spark(values) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "sparkline");
  svg.setAttribute("viewBox", "0 0 88 28");
  const max = Math.max(...values, 1);
  const width = values.length ? 88 / values.length : 88;
  values.forEach((value, index) => {
    const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    const height = Math.max(1, (value / max) * 28);
    rect.setAttribute("x", String(index * width));
    rect.setAttribute("y", String(28 - height));
    rect.setAttribute("width", String(Math.max(width - 1, 1)));
    rect.setAttribute("height", String(height));
    rect.setAttribute("fill", "#2DD4BF");
    svg.appendChild(rect);
  });
  return svg;
}

async function draftColumns(forceHeuristic) {
  $("schema-error").textContent = "";
  $("schema-skeleton").hidden = false;
  $("draft-title").textContent = "Reading columns…";
  $("draft-summary").textContent = "decoding codes… finding the target…";
  show(2);
  try {
    const body = await api("/api/lab/uploads/" + state.upload.upload_id + "/schema/draft", { method: "POST" });
    let columns = body.columns.map((column) => ({ ...column }));
    state.schemaMeta = body.meta;
    if (!forceHeuristic && state.agentStatus === "connected") {
      try {
        const payload = agentProfile(state.upload);
        const [schema, target] = await Promise.all([
          agentTask("schema", payload),
          agentTask("target", payload),
        ]);
        columns = mergeAgentColumns(columns, schema.data.columns);
        state.agentTarget = schema.data && target.data;
        state.agentSummary = schema.data.summary || "";
        rememberAgent(schema, "schema");
        rememberAgent(target, "target");
        state.draftSource = "chatgpt";
      } catch (error) {
        state.agentError = error.message;
        state.draftSource = "heuristic";
        showAgentError(error.message);
      }
    } else {
      state.draftSource = "heuristic";
      state.agentSummary = "Heuristic draft from column names. The agent is off.";
    }
    state.draft = columns.map((column) => ({ ...column, decoded: { ...(column.decoded || {}) } }));
    state.columns = state.draft.map((column) => ({ ...column, decoded: { ...(column.decoded || {}) } }));
    state.opened = new Set();
    state.confirmed = new Set();
    state.selected = 0;
    if (state.columns[0]) state.opened.add(state.columns[0].name);
    renderSchema();
  } catch (error) {
    $("schema-error").textContent = error.message;
  } finally {
    $("schema-skeleton").hidden = true;
  }
}

function showAgentError(message) {
  const box = $("schema-error");
  box.textContent = "";
  const text = document.createElement("div");
  text.textContent = "The agent failed. " + message;
  const row = document.createElement("div");
  row.className = "row";
  const retry = document.createElement("button");
  retry.type = "button";
  retry.className = "btn g";
  retry.textContent = "Retry";
  retry.addEventListener("click", () => draftColumns(false));
  const fallback = document.createElement("button");
  fallback.type = "button";
  fallback.className = "btn g";
  fallback.textContent = "Use heuristic draft";
  fallback.addEventListener("click", () => draftColumns(true));
  row.append(retry, fallback);
  box.append(text, row);
}

function renderSchema() {
  const columns = state.columns || [];
  $("nCols").textContent = String(columns.length);
  $("nConf").textContent = String(state.confirmed.size);
  const who = state.draftSource === "chatgpt" ? "ChatGPT" : "The heuristic";
  $("draft-title").textContent = who + " drafted " + columns.length + " columns";
  $("draft-summary").textContent = state.agentSummary || "Suggested roles from the column names. Please confirm each one.";
  const counts = {};
  columns.forEach((column) => { counts[column.role] = (counts[column.role] || 0) + 1; });
  $("roles").innerHTML = "";
  $("legend").innerHTML = "";
  Object.keys(ROLES).forEach((role) => {
    if (!counts[role]) return;
    const bar = document.createElement("i");
    bar.style.flex = String(counts[role]);
    bar.style.background = ROLES[role][1];
    $("roles").appendChild(bar);
    const label = document.createElement("span");
    label.style.setProperty("--c", ROLES[role][1]);
    label.textContent = ROLES[role][0] + " · " + counts[role];
    $("legend").appendChild(label);
  });
  const list = $("clist");
  list.innerHTML = "";
  columns.forEach((column, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "li" + (index === state.selected ? " on" : "");
    const band = confidenceBand(column.confidence);
    button.innerHTML = '<span class="rd" style="background:' + ROLES[column.role][1] + '"></span><span class="nm"></span><span class="conf ' + band[0] + '">' + band[1] + '</span><span class="ok' + (state.confirmed.has(column.name) ? " y" : "") + '">' + (state.confirmed.has(column.name) ? "✓" : "") + "</span>";
    button.querySelector(".nm").textContent = column.name;
    button.addEventListener("click", () => {
      state.selected = index;
      state.opened.add(column.name);
      renderSchema();
    });
    list.appendChild(button);
  });
  renderDetail();
  renderPrimary();
}

function confidenceBand(value) {
  if (value === "high" || value === "h") return ["h", "HIGH"];
  if (value === "medium" || value === "m") return ["m", "MED"];
  if (value === "low" || value === "l") return ["", "LOW"];
  const number = Number(value);
  if (number >= 0.8) return ["h", "HIGH"];
  if (number >= 0.55) return ["m", "MED"];
  return ["", "LOW"];
}

function renderDetail() {
  const column = (state.columns || [])[state.selected];
  const host = $("cdet");
  host.innerHTML = "";
  if (!column) return;
  const original = (state.draft || []).find((item) => item.name === column.name) || column;
  const head = document.createElement("div");
  head.style.display = "flex";
  head.style.alignItems = "center";
  head.style.gap = "12px";
  const numeric = column.type === "numeric" || column.type === "boolean";
  const band = confidenceBand(column.confidence);
  head.innerHTML = '<span class="nm"></span><span class="ty ' + (numeric ? "n" : "c") + '">' + column.type + '</span><span class="sp"></span><span class="chip ' + (band[0] === "h" ? "tl" : "am") + '">' + band[1] + " confidence</span>";
  head.querySelector(".nm").textContent = column.name;
  host.appendChild(head);
  host.appendChild(textField("Description", column, "description", original, true));
  const codes = Object.entries(column.decoded || {});
  if (codes.length) {
    const field = document.createElement("div");
    field.className = "fld";
    const label = document.createElement("label");
    label.textContent = "What the codes mean ";
    const source = document.createElement("span");
    source.className = "chip " + (column.guess ? "am" : "bl");
    source.style.height = "22px";
    source.style.marginLeft = "6px";
    source.textContent = column.decoded_note || (column.guess ? "agent guess · please check" : "from dataset docs");
    label.appendChild(source);
    const list = document.createElement("div");
    list.className = "codes";
    codes.forEach(([code, meaning]) => {
      const key = document.createElement("b");
      key.textContent = code;
      const input = document.createElement("textarea");
      input.className = "in";
      input.rows = 2;
      input.value = meaning;
      input.addEventListener("change", () => {
        column.decoded[code] = input.value;
        column.source = "user";
      });
      list.append(key, input);
    });
    field.append(label, list);
    host.appendChild(field);
  }
  const roleField = document.createElement("div");
  roleField.className = "fld";
  const roleLabel = document.createElement("label");
  roleLabel.textContent = "Role";
  if (column.role !== original.role) roleLabel.appendChild(changed());
  const seg = document.createElement("div");
  seg.className = "seg";
  Object.keys(ROLES).forEach((role) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = role === column.role ? "on" : "";
    button.innerHTML = '<span class="rd" style="display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:7px;background:' + ROLES[role][1] + '"></span>' + ROLES[role][0];
    button.addEventListener("click", () => {
      column.role = role;
      column.source = "user";
      if (role !== "actionable") {
        column.direction = "none";
        column.cost = "none";
      }
      renderSchema();
    });
    seg.appendChild(button);
  });
  roleField.append(roleLabel, seg);
  host.appendChild(roleField);
  if (column.role === "actionable") {
    const row = document.createElement("div");
    row.className = "row2";
    row.appendChild(segmentField("Can move", ["up", "down", "either"], column.direction || "either", (value) => {
      column.direction = value;
      column.source = "user";
      renderSchema();
    }));
    row.appendChild(segmentField("Effort to change", ["low", "medium", "high"], column.cost || "medium", (value) => {
      column.cost = value;
      column.source = "user";
      renderSchema();
    }));
    host.appendChild(row);
    if (numeric) host.appendChild(rangeField(column));
  }
  const why = document.createElement("div");
  why.className = "why";
  why.textContent = "✦ " + (column.why || WHY[column.role] || "");
  host.appendChild(why);
  const actions = document.createElement("div");
  actions.style.display = "flex";
  actions.style.gap = "10px";
  actions.style.marginTop = "24px";
  const confirm = document.createElement("button");
  confirm.type = "button";
  confirm.className = "btn p";
  confirm.textContent = "Confirm & next";
  confirm.addEventListener("click", () => {
    state.confirmed.add(column.name);
    state.selected = Math.min(state.columns.length - 1, state.selected + 1);
    state.opened.add(state.columns[state.selected].name);
    renderSchema();
  });
  const reset = document.createElement("button");
  reset.type = "button";
  reset.className = "btn g";
  reset.textContent = "Reset to draft";
  reset.addEventListener("click", () => {
    state.columns[state.selected] = { ...original, decoded: { ...(original.decoded || {}) } };
    state.confirmed.delete(column.name);
    renderSchema();
  });
  actions.append(confirm, reset);
  host.appendChild(actions);
}

function changed() {
  const mark = document.createElement("span");
  mark.className = "changed";
  mark.textContent = "changed by you";
  return mark;
}

function textField(label, column, key, original, area) {
  const field = document.createElement("div");
  field.className = "fld";
  const name = document.createElement("label");
  name.textContent = label;
  if ((column[key] || "") !== (original[key] || "")) name.appendChild(changed());
  const input = document.createElement(area ? "textarea" : "input");
  input.className = "in";
  if (area) input.rows = 3;
  input.value = column[key] || "";
  input.addEventListener("change", () => {
    column[key] = input.value;
    column.source = "user";
  });
  field.append(name, input);
  return field;
}

function segmentField(label, values, current, onPick) {
  const field = document.createElement("div");
  field.className = "fld";
  const name = document.createElement("label");
  name.textContent = label;
  const seg = document.createElement("div");
  seg.className = "seg";
  values.forEach((value) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = value === current ? "on" : "";
    button.textContent = value[0].toUpperCase() + value.slice(1);
    button.addEventListener("click", () => onPick(value));
    seg.appendChild(button);
  });
  field.append(name, seg);
  return field;
}

function rangeField(column) {
  const field = document.createElement("div");
  field.className = "fld";
  const label = document.createElement("label");
  label.textContent = "Plausible range (observed 1st–99th percentile)";
  const row = document.createElement("div");
  row.className = "row2";
  ["range_low", "range_high"].forEach((key) => {
    const input = document.createElement("input");
    input.className = "in mono";
    input.inputMode = "decimal";
    input.value = column[key] == null ? "" : String(column[key]);
    input.addEventListener("change", () => {
      column[key] = input.value === "" ? null : Number(input.value);
      column.source = "user";
    });
    row.appendChild(input);
  });
  field.append(label, row);
  return field;
}

async function confirmColumns() {
  try {
    await api("/api/lab/uploads/" + state.upload.upload_id + "/schema", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ columns: state.columns }),
    });
    const suggested = (state.columns || []).find((column) => column.role === "target");
    state.targetName = (state.agentTarget && state.agentTarget.target_column) || (state.schemaMeta && state.schemaMeta.positive_column) || (suggested && suggested.name) || state.columns[0].name;
    state.positive = (state.agentTarget && state.agentTarget.positive_class) || (state.schemaMeta && state.schemaMeta.positive_value) || "";
    await loadValues();
    renderTarget();
    show(3);
  } catch (error) {
    $("model-error").textContent = error.message;
    show(3);
  }
}

async function loadValues() {
  const body = await api("/api/lab/uploads/" + state.upload.upload_id + "/values/" + encodeURIComponent(state.targetName));
  state.valueChoices = body.values || [];
  state.continuous = body.continuous;
  if (!state.positive && body.suggested_positive) state.positive = body.suggested_positive;
  state.suggestedLabel = body.suggested_label || (state.agentTarget && state.agentTarget.positive_label) || "";
  $("binarise-wrap").hidden = !body.continuous;
  $("target-note").textContent = body.continuous
    ? ((state.agentTarget && state.agentTarget.binarise_note) || "This column has many values. Set a threshold or pick one positive class.")
    : "";
}

function renderTarget() {
  const card = $("sugg");
  const label = state.suggestedLabel || (state.agentTarget && state.agentTarget.positive_label) || "";
  const reason = (state.agentTarget && state.agentTarget.reason) || "The column marked as the target in the confirmed schema.";
  card.innerHTML = "";
  const spark = document.createElement("div");
  spark.className = "spark";
  spark.style.background = "rgba(45,212,191,.14)";
  spark.style.color = "var(--tl)";
  spark.textContent = "✦";
  const body = document.createElement("div");
  body.style.flex = "1";
  const kicker = document.createElement("div");
  kicker.style.fontSize = "13px";
  kicker.style.color = "var(--t3)";
  kicker.textContent = "Agent suggests the target";
  const line = document.createElement("div");
  line.style.display = "flex";
  line.style.alignItems = "baseline";
  line.style.gap = "14px";
  line.style.marginTop = "6px";
  line.style.flexWrap = "wrap";
  const name = document.createElement("span");
  name.className = "big";
  name.dataset.testid = "suggested-target";
  name.textContent = state.targetName || "—";
  const mid = document.createElement("span");
  mid.style.color = "var(--t2)";
  mid.textContent = "positive outcome";
  const positive = document.createElement("span");
  positive.className = "big";
  positive.style.color = "var(--tl)";
  positive.dataset.testid = "suggested-positive";
  const positiveText = [state.positive, label].filter(Boolean).join(" · ");
  positive.textContent = positiveText || "—";
  line.append(name, mid, positive);
  const why = document.createElement("div");
  why.style.fontSize = "13.5px";
  why.style.color = "var(--t2)";
  why.style.marginTop = "8px";
  why.dataset.testid = "suggested-reason";
  why.textContent = reason;
  body.append(kicker, line, why);
  card.append(spark, body);
  const actions = document.createElement("div");
  actions.style.display = "flex";
  actions.style.gap = "10px";
  const change = document.createElement("button");
  change.type = "button";
  change.className = "btn g";
  change.textContent = "Change";
  change.addEventListener("click", () => {
    state.targetOpen = true;
    $("target-edit").hidden = false;
    renderTargetSegs();
  });
  const use = document.createElement("button");
  use.type = "button";
  use.className = "btn p";
  use.textContent = "Use this";
  use.addEventListener("click", () => { state.targetOpen = false; $("target-edit").hidden = true; });
  actions.append(change, use);
  card.appendChild(actions);
  renderTargetSegs();
  renderOptions();
}

function renderTargetSegs() {
  const target = $("target-seg");
  target.innerHTML = "";
  (state.columns || []).forEach((column) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = column.name === state.targetName ? "on" : "";
    button.textContent = column.name;
    button.addEventListener("click", async () => {
      state.targetName = column.name;
      state.positive = "";
      await loadValues();
      renderTarget();
    });
    target.appendChild(button);
  });
  const positive = $("positive-seg");
  positive.innerHTML = "";
  (state.valueChoices || []).forEach((value) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = value === state.positive ? "on" : "";
    button.textContent = value;
    button.addEventListener("click", () => {
      state.positive = value;
      renderTargetSegs();
    });
    positive.appendChild(button);
  });
}

function renderOptions() {
  const host = $("opts");
  host.innerHTML = "";
  OPTIONS.forEach((option, index) => {
    const id = option[0];
    const button = document.createElement("button");
    button.type = "button";
    button.className = "card opt" + (state.choice === id ? " on" : "");
    button.innerHTML = '<span class="radio"></span><span class="l">OPTION ' + id + "</span><h4></h4><p></p>";
    button.querySelector("h4").textContent = option[1];
    button.querySelector("p").textContent = option[2];
    if (option[3]) {
      const tag = document.createElement("span");
      tag.className = "chip tl";
      tag.style.marginTop = "14px";
      tag.textContent = option[3];
      button.appendChild(tag);
    }
    button.addEventListener("click", () => {
      state.choice = id;
      renderOptions();
      if (id === "D" && !state.preview && !state.training) train();
    });
    host.appendChild(button);
    if (index === 0) button.querySelector("input");
  });
  const panel = $("dpanel");
  panel.innerHTML = "";
  panel.hidden = false;
  if (state.choice === "A") panel.appendChild(optionA());
  else if (state.choice === "B") panel.appendChild(optionB());
  else if (state.choice === "C") panel.appendChild(optionC());
  else panel.appendChild(optionD());
}

function optionA() {
  const wrap = document.createElement("div");
  wrap.innerHTML = '<div style="font-weight:500">Score column already in the file</div>';
  const names = document.createElement("div");
  names.className = "seg";
  names.style.marginTop = "12px";
  const scores = (state.agentTarget && state.agentTarget.score_columns) || [];
  const preferred = scores[0] && scores[0].column;
  (state.columns || []).forEach((column) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = column.name;
    button.className = (state.scoreColumn || preferred) === column.name ? "on" : "";
    button.addEventListener("click", () => { state.scoreColumn = column.name; renderOptions(); });
    names.appendChild(button);
  });
  if (!state.scoreColumn && preferred) state.scoreColumn = preferred;
  wrap.appendChild(names);
  return wrap;
}

function optionB() {
  const input = document.createElement("input");
  input.type = "file";
  input.id = "model-file";
  input.className = "in";
  input.accept = ".onnx,.skops";
  return input;
}

function optionC() {
  const wrap = document.createElement("div");
  wrap.className = "row2";
  [["api-url", "https://model.example/score"], ["score-path", "score"], ["auth-header", "Authorization: Bearer …"]].forEach(([id, placeholder]) => {
    const input = document.createElement("input");
    input.className = "in";
    input.id = id;
    input.placeholder = placeholder;
    input.style.marginTop = "8px";
    wrap.appendChild(input);
  });
  return wrap;
}

function optionD() {
  const wrap = document.createElement("div");
  wrap.innerHTML = '<div style="display:flex;align-items:center"><div style="font-weight:500">Reference models</div><span class="sp"></span><span class="chip am">Not your production model</span></div><div style="font-size:14px;color:var(--t2);margin-top:6px">Trained on your target with a seeded, stratified train/test split. Pick one to crash-test.</div>';
  const models = document.createElement("div");
  models.className = "models";
  models.id = "auc-list";
  const names = state.preview || [
    { id: "gradient_boosting", label: "Gradient-boosted trees" },
    { id: "logistic", label: "Logistic regression" },
  ];
  names.forEach((model) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "mdl" + (state.chosen === model.id ? " on" : "");
    card.dataset.testid = "choose-" + model.id;
    const title = document.createElement("div");
    title.style.fontWeight = "500";
    title.textContent = model.id === "gradient_boosting" ? "Gradient-boosted trees" : model.id === "logistic" ? "Logistic regression" : model.id;
    const auc = document.createElement("div");
    auc.className = "mono";
    auc.style.fontSize = "13px";
    auc.style.color = "var(--t3)";
    auc.style.marginTop = "8px";
    auc.append("test AUC ");
    if (state.training || !model.auc_text) {
      const bone = document.createElement("span");
      bone.className = "sk";
      auc.appendChild(bone);
    } else {
      auc.append(model.auc_text);
    }
    card.append(title, auc);
    card.addEventListener("click", () => {
      state.chosen = model.id;
      state.threshold = model.threshold;
      renderOptions();
    });
    models.appendChild(card);
  });
  wrap.appendChild(models);
  const chosen = (state.preview || []).find((model) => model.id === state.chosen);
  const slider = document.createElement("div");
  slider.style.marginTop = "22px";
  const line = document.createElement("div");
  line.style.display = "flex";
  line.style.justifyContent = "space-between";
  line.style.fontSize = "14px";
  const rate = chosen ? approvalText(chosen, state.threshold == null ? chosen.threshold : state.threshold) : "";
  line.innerHTML = "<span>Decision threshold</span><span class=\"mono\" style=\"color:var(--t3)\"></span>";
  line.querySelector("span.mono").textContent = rate || "set after training · matches the observed approval rate";
  const input = document.createElement("input");
  input.type = "range";
  input.id = "threshold";
  input.style.marginTop = "12px";
  input.disabled = !chosen;
  if (chosen && chosen.score_grid) {
    const grid = chosen.score_grid;
    input.min = String(Math.min(...grid));
    input.max = String(Math.max(...grid));
    input.step = "any";
    input.value = String(state.threshold == null ? chosen.threshold : state.threshold);
    input.addEventListener("input", () => {
      state.threshold = Number(input.value);
      line.querySelector("span.mono").textContent = approvalText(chosen, state.threshold);
    });
  }
  slider.append(line, input);
  wrap.appendChild(slider);
  const trainButton = document.createElement("button");
  trainButton.type = "button";
  trainButton.className = "btn g";
  trainButton.id = "train";
  trainButton.dataset.testid = "train";
  trainButton.style.marginTop = "16px";
  trainButton.textContent = state.training ? "Training…" : "Train reference models";
  trainButton.disabled = state.training;
  trainButton.addEventListener("click", train);
  wrap.appendChild(trainButton);
  return wrap;
}

function approvalText(model, threshold) {
  const grid = model.score_grid || [];
  if (!grid.length || threshold == null) return "";
  const above = grid.filter((value) => value >= threshold).length / grid.length;
  return "threshold " + Number(threshold).toFixed(3) + " · approval " + percentText(above);
}

async function train() {
  state.training = true;
  $("model-error").textContent = "";
  renderOptions();
  try {
    const body = await api("/api/lab/uploads/" + state.upload.upload_id + "/model/train", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(targetPayload()),
    });
    state.preview = body.models;
    if (!state.chosen && body.models[0]) {
      state.chosen = body.models[0].id;
      state.threshold = body.models[0].threshold;
    }
  } catch (error) {
    $("model-error").textContent = error.message;
  } finally {
    state.training = false;
    if (state.step === 3) renderOptions();
  }
}

function targetPayload() {
  const payload = {
    target: state.targetName,
    positive: state.positive || null,
    seed: state.meta ? state.meta.default_seed : undefined,
  };
  const box = $("binarise");
  if (state.continuous && box && box.value !== "") {
    payload.binarise = { threshold: Number(box.value), positive_above: true };
    payload.positive = null;
  }
  return payload;
}

async function confirmModel() {
  $("model-error").textContent = "";
  try {
    if (state.choice === "B") {
      const file = $("model-file").files[0];
      if (!file) throw new Error("Choose an ONNX or skops file.");
      const form = new FormData();
      form.set("file", file);
      await api("/api/lab/uploads/" + state.upload.upload_id + "/model/file", { method: "POST", body: form });
    }
    if (state.choice === "D" && !state.chosen) throw new Error("Pick a reference model.");
    const chosen = (state.preview || []).find((model) => model.id === state.chosen);
    const payload = {
      ...targetPayload(),
      kind: { A: "column", B: "onnx", C: "api", D: "reference" }[state.choice],
      chosen: state.chosen,
      threshold: state.threshold == null && chosen ? chosen.threshold : state.threshold,
    };
    if (state.choice === "A") {
      payload.column = state.scoreColumn || (state.columns[0] && state.columns[0].name);
      payload.value_kind = "score";
      payload.positive_decision = state.positive;
      payload.kind = "column";
    }
    if (state.choice === "B") {
      const name = ($("model-file").files[0].name || "").toLowerCase();
      payload.kind = name.endsWith(".skops") ? "skops" : "onnx";
    }
    if (state.choice === "C") {
      payload.url = $("api-url").value;
      payload.score_path = $("score-path").value || "score";
      payload.auth_header = $("auth-header").value || null;
    }
    await api("/api/lab/uploads/" + state.upload.upload_id + "/model", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    state.modelReady = true;
    await loadHypotheses();
  } catch (error) {
    $("model-error").textContent = error.message;
  }
}

async function loadHypotheses() {
  show(4);
  $("hypothesis-skeleton").hidden = false;
  try {
    const body = await api("/api/lab/uploads/" + state.upload.upload_id + "/hypotheses", { method: "POST" });
    let hypotheses = body.hypotheses;
    if (state.agentStatus === "connected") {
      try {
        const payload = { file_name: state.upload.filename, columns: agentColumns(state.columns), model: { kind: state.choice } };
        const planned = await agentTask("planner", payload);
        rememberAgent(planned, "planner");
        const critiqued = await agentTask("critic", { ...payload, hypotheses: planned.data.hypotheses });
        rememberAgent(critiqued, "critic");
        hypotheses = critiqued.data.hypotheses.map((item) => ({ ...item, enabled: true, source: "planner" }));
        const recipes = await agentTask("recipe", payload);
        rememberAgent(recipes, "recipe");
        state.recipes = recipes.data.recipes;
        state.agentSummary = "Planner and critic reviewed the hypotheses.";
      } catch (error) {
        state.log.push({ agent: true, text: "agent " + error.message + " · using the heuristic hypotheses" });
      }
    }
    state.hypotheses = hypotheses;
    renderHypotheses();
  } catch (error) {
    $("model-error").textContent = error.message;
  } finally {
    $("hypothesis-skeleton").hidden = true;
  }
}

function renderHypotheses() {
  const items = state.hypotheses || [];
  const fams = $("fams");
  fams.innerHTML = "";
  const filters = [["all", "All", ""], ...FAMILIES];
  filters.forEach(([id, label, tone]) => {
    const count = id === "all" ? items.length : items.filter((item) => item.family === id).length;
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip " + tone + (state.family === id ? " on" : "");
    chip.textContent = label + " · " + count;
    chip.addEventListener("click", () => { state.family = id; renderHypotheses(); });
    fams.appendChild(chip);
  });
  const spacer = document.createElement("span");
  spacer.className = "sp";
  fams.appendChild(spacer);
  const mark = document.createElement("span");
  mark.className = "chip";
  mark.textContent = "✦ Planner + critic";
  fams.appendChild(mark);
  const grid = $("hgrid");
  grid.innerHTML = "";
  items.forEach((item, index) => {
    if (state.family !== "all" && item.family !== state.family) return;
    const tone = (FAMILIES.find((family) => family[0] === item.family) || ["", item.family, ""])[2];
    const label = (FAMILIES.find((family) => family[0] === item.family) || ["", item.family])[1];
    const card = document.createElement("article");
    card.className = "card hy" + (item.enabled === false ? " off" : "");
    const head = document.createElement("div");
    head.className = "hd";
    head.innerHTML = '<span class="chip ' + tone + '"></span><span class="mono" style="font-size:12px;color:var(--t3)">H' + (index + 1) + '</span><span class="sp"></span>';
    head.querySelector(".chip").textContent = label;
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "tog" + (item.enabled === false ? "" : " on");
    toggle.setAttribute("aria-label", "Toggle hypothesis");
    toggle.disabled = String(item.id || "").startsWith("base_");
    toggle.addEventListener("click", () => {
      item.enabled = item.enabled === false;
      renderHypotheses();
    });
    head.appendChild(toggle);
    const statement = document.createElement("p");
    statement.className = "statement";
    statement.contentEditable = "true";
    statement.textContent = item.statement || "";
    statement.addEventListener("blur", () => { item.statement = statement.textContent; });
    const why = document.createElement("div");
    why.className = "why2";
    why.textContent = item.why || "";
    const foot = document.createElement("div");
    foot.className = "ft cols";
    (item.columns || []).forEach((name) => {
      const chip = document.createElement("i");
      chip.textContent = name;
      foot.appendChild(chip);
    });
    card.append(head, statement, why, foot);
    grid.appendChild(card);
  });
  const add = document.createElement("button");
  add.type = "button";
  add.className = "add";
  add.id = "add-hyp";
  add.textContent = "+ Write your own hypothesis";
  add.addEventListener("click", () => {
    state.hypotheses.push({
      id: "user_" + String(state.hypotheses.length + 1),
      statement: "A column the user names changes the decision.",
      family: "data_checks",
      columns: [],
      why: "Added by the user.",
      test: "data_checks",
      parameters: { claim: "data", column: "", focus: "" },
      enabled: true,
      source: "user",
    });
    renderHypotheses();
  });
  grid.appendChild(add);
  renderPrimary();
}

async function startRun() {
  await api("/api/lab/uploads/" + state.upload.upload_id + "/hypotheses", {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ hypotheses: state.hypotheses, recipes: state.recipes }),
  });
  const body = await api("/api/lab/runs", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ upload_id: state.upload.upload_id, seed: state.meta.default_seed }),
  });
  state.job = body.job_id;
  state.log.push({ agent: false, text: "profile locked · " + state.upload.n_columns + " columns" });
  show(5);
  renderRun({ families: {}, status: "running" });
  poll();
}

function rememberAgent(result, task) {
  const usage = result.usage || {};
  state.log.push({
    agent: true,
    text: task + " · " + (result.model || "model") + " · " + (usage.input_tokens || 0) + " in / " + (usage.output_tokens || 0) + " out · " + (usage.latency_ms || 0) + " ms",
  });
}

async function poll() {
  const body = await api("/api/lab/runs/" + state.job);
  renderRun(body);
  if (body.status === "done") {
    state.results = body.results;
    await fillReport(state.results);
    renderReport();
    show(6);
    return;
  }
  if (body.status === "error" || body.status === "cancelled") {
    $("run-error").textContent = body.error || body.status;
    return;
  }
  setTimeout(poll, 800);
}

function renderRun(body) {
  const host = $("runs");
  host.innerHTML = "";
  const families = body.families || {};
  const names = Object.keys(families);
  const present = names.length ? names : FAMILIES.map((item) => item[0]);
  const order = FAMILIES.map((item) => item[0]);
  [...order.filter((name) => present.includes(name)), ...present.filter((name) => !order.includes(name))].forEach((name) => {
    const status = families[name] || "pending";
    const tone = (FAMILIES.find((item) => item[0] === name) || ["", name, ""])[2];
    const label = (FAMILIES.find((item) => item[0] === name) || ["", name])[1];
    const card = document.createElement("div");
    card.className = "card rn";
    const width = status === "done" ? 1 : status === "running" ? 0.45 : 0.08;
    card.innerHTML = '<div style="display:flex;align-items:center"><span class="chip ' + tone + '"></span><span class="sp"></span><span class="mono" style="font-size:12.5px;color:var(--t3)"></span></div><div class="pb"><i style="transform:scaleX(' + width + ')"></i></div>';
    card.querySelector(".chip").textContent = label;
    card.querySelector(".mono").textContent = status;
    host.appendChild(card);
  });
  const seed = state.meta ? state.meta.default_seed : "";
  const runId = (body.results && body.results.run_id) || body.run_id || "pending";
  $("run-meta").textContent = "run " + runId + " · seed " + seed;
  const log = $("log");
  log.innerHTML = "";
  state.log.forEach((line) => {
    const row = document.createElement("div");
    if (line.agent) row.innerHTML = "<b>agent</b> ";
    else row.innerHTML = "<em>— engine</em> ";
    row.append(line.text);
    log.appendChild(row);
  });
  Object.entries(families).forEach(([name, status]) => {
    const row = document.createElement("div");
    row.innerHTML = "<em>— engine</em> ";
    row.append(name + " · " + status);
    log.appendChild(row);
  });
}

async function fillReport(results) {
  if (state.agentStatus !== "connected") return;
  try {
    const reply = await agentTask("reporter", {
      file_name: state.upload.filename,
      placeholders: [
        "families.gameability.flip_rate_text",
        "families.gameability.ci_text",
        "families.invariance.max_change_rate_text",
        "families.invariance.ci_text",
        "families.group_fairness.worst_ratio_text",
        "families.calibration.ece_text",
        "families.proxy.max_auc_text",
      ],
    });
    rememberAgent(reply, "reporter");
    const filled = {};
    Object.entries(reply.data || {}).forEach(([key, text]) => {
      const next = fillTemplate(text, results);
      if (next) filled[key] = next;
    });
    if (Object.keys(filled).length) results.sections = { ...results.sections, ...filled };
  } catch (error) {
    state.log.push({ agent: true, text: "reporter " + error.message });
  }
}

function chip(host, text, tone) {
  const node = document.createElement("span");
  node.className = "chip" + (tone ? " " + tone : "");
  node.textContent = text;
  host.appendChild(node);
  return node;
}

function renderReport() {
  const results = state.results || {};
  const chips = $("hero-chips");
  chips.innerHTML = "";
  chip(chips, state.upload.filename, "");
  chip(chips, results.model && results.model.label ? results.model.label : "model", "am");
  chip(chips, [results.run_id, state.meta && state.meta.default_seed, state.meta && state.meta.engine_version].filter(Boolean).join(" · "), "");
  const spacer = document.createElement("span");
  spacer.className = "sp";
  chips.appendChild(spacer);
  [["report.pdf", "Download PDF", "g"], ["results.json", "results.json", "p"]].forEach(([file, label, kind]) => {
    const link = document.createElement("a");
    link.className = "btn " + kind;
    link.href = "/api/lab/runs/" + results.run_id + "/" + file;
    link.textContent = label;
    if (file === "results.json") link.dataset.testid = "download-json";
    chips.appendChild(link);
  });
  const cards = $("verdicts");
  cards.innerHTML = "";
  const wanted = [
    ["gameability", "Gameability", "pk"],
    ["invariance", "Invariance", "bl"],
    ["group_fairness", "Group fairness", "tl"],
    ["calibration", "Calibration", "am"],
  ];
  wanted.forEach(([id, label, tone]) => {
    const card = (results.verdicts || []).find((item) => item.id === id) || calibrationCard(results, id);
    const node = document.createElement("article");
    node.className = "vc";
    node.innerHTML = '<span class="chip ' + tone + '"></span><div class="n"></div><div class="q"></div><p class="mono" data-testid="ci" style="color:var(--t3);margin-top:10px;font-size:12px"></p>';
    node.querySelector(".chip").textContent = label;
    node.querySelector(".n").textContent = (card && card.display) || "not computed";
    node.querySelector(".q").textContent = (card && card.meaning) || "";
    const ci = node.querySelector("[data-testid=ci]");
    ci.textContent = (card && card.ci_text) || "not computed";
    const badge = document.createElement("div");
    const badgeId = (card && card.badge) || "not_computed";
    badge.className = "badge " + badgeId;
    badge.textContent = String(badgeId).replaceAll("_", " ");
    node.appendChild(badge);
    cards.appendChild(node);
  });
  const toc = $("toc");
  toc.innerHTML = "";
    const sections = Object.keys(results.sections || {});
  const order = ["gameability", "invariance", "group_fairness", "calibration", "proxy", "data_checks"];
  const names = sections.length
    ? [...order.filter((name) => sections.includes(name)), ...sections.filter((name) => !order.includes(name))]
    : wanted.map((item) => item[0]);
  names.forEach((name) => {
    const link = document.createElement("a");
    link.href = "#6";
    link.className = state.section === name ? "on" : "";
    link.textContent = name.replaceAll("_", " ");
    link.addEventListener("click", (event) => {
      event.preventDefault();
      state.section = name;
      renderReport();
    });
    toc.appendChild(link);
  });
  renderSection();
}

function calibrationCard(results, id) {
  if (id !== "calibration") return null;
  const family = (results.families || {}).calibration || {};
  return {
    display: family.ece_text || "not computed",
    meaning: "Largest calibration gap between groups (ECE)",
    ci_text: family.ci_text || "not computed",
    badge: "not_computed",
  };
}

function renderSection() {
  const results = state.results || {};
  const name = state.section;
  const host = $("section");
  host.innerHTML = "";
  const title = document.createElement("div");
  title.className = "eb";
  title.textContent = name.replaceAll("_", " ");
  const text = document.createElement("div");
  text.style.fontSize = "18px";
  text.style.lineHeight = "1.45";
  text.style.marginTop = "10px";
  text.textContent = (results.sections || {})[name] || "";
  host.append(title, text);
  const family = (results.families || {})[name];
  if (family) {
    const chart = familyChart(name, family);
    if (chart) host.appendChild(chart);
    const examples = collectExamples(family);
    if (examples.length) {
      const heading = document.createElement("div");
      heading.style.fontWeight = "500";
      heading.style.marginTop = "24px";
      heading.textContent = "Example records, before → after";
      host.appendChild(heading);
      host.appendChild(exampleList(examples));
    }
  }
  const limits = document.createElement("div");
  limits.className = "limit";
  const strong = document.createElement("b");
  strong.textContent = "Limitations";
  limits.appendChild(strong);
  (results.limitations || []).forEach((item) => {
    limits.append(" · " + item.message);
  });
  host.appendChild(limits);
}

function familyChart(name, family) {
  const rows = [];
  if (name === "gameability" && typeof family.flip_rate === "number") rows.push(["flip rate", family.flip_rate, family.flip_rate_text]);
  (family.columns || []).forEach((column) => {
    if (typeof column.change_rate === "number") rows.push([column.column, column.change_rate, column.change_rate_text]);
    (column.groups || []).forEach((group) => {
      if (group.ranked === false || typeof group.approval_rate !== "number") return;
      rows.push([column.column + " · " + group.group, group.approval_rate, group.approval_rate_text]);
    });
    if (typeof column.auc === "number") rows.push([column.column, column.auc, column.auc_text]);
  });
  if (typeof family.ece === "number") rows.push(["ECE", family.ece, family.ece_text]);
  if (!rows.length) return null;
  const wrap = document.createElement("div");
  wrap.className = "chart";
  rows.slice(0, 12).forEach(([label, rate, text]) => {
    const row = document.createElement("div");
    row.className = "bar-row";
    const nameEl = document.createElement("span");
    nameEl.textContent = label;
    const track = document.createElement("span");
    track.className = "track";
    const fill = document.createElement("i");
    fill.style.transform = "scaleX(" + Math.max(0, Math.min(1, rate)) + ")";
    track.appendChild(fill);
    const value = document.createElement("span");
    value.className = "mono";
    value.textContent = text || "";
    row.append(nameEl, track, value);
    wrap.appendChild(row);
  });
  return wrap;
}

function collectExamples(family) {
  const found = [];
  (family.examples || []).forEach((item) => found.push(item));
  (family.columns || []).forEach((column) => (column.examples || []).forEach((item) => found.push(item)));
  return found.slice(0, 3);
}

function exampleList(examples) {
  const wrap = document.createElement("div");
  examples.forEach((example) => {
    const row = document.createElement("div");
    row.className = "example";
    const before = example.before;
    const after = example.after;
    if (before && typeof before === "object" && !Array.isArray(before)) {
      Object.keys(before).forEach((key, index) => {
        if (index) row.append(" · ");
        const changed = !after || String(after[key]) !== String(before[key]);
        const node = document.createElement("span");
        if (changed) node.className = "hl";
        node.textContent = key + " " + before[key] + " → " + (after && after[key] != null ? after[key] : "");
        row.appendChild(node);
      });
    } else {
      row.textContent = String(before == null ? "not computed" : before) + " → " + (after == null ? "" : String(after));
    }
    wrap.appendChild(row);
  });
  return wrap;
}

function download(file) {
  const link = document.querySelector('#hero-chips a[href$="' + file + '"]');
  if (link) link.click();
}

document.querySelectorAll("[data-delete]").forEach((button) => {
  button.addEventListener("click", async () => {
    if (!state.upload) return;
    await api("/api/lab/uploads/" + state.upload.upload_id, { method: "DELETE" });
    state.upload = null;
    state.results = null;
    state.columns = null;
    show(0);
    $("upload-error").textContent = "Deleted.";
  });
});

api("/api/lab/meta").then((meta) => {
  state.meta = meta;
  $("meta-line").textContent = "engine " + meta.engine_version + " · seed shown per run";
}).catch(() => {
  $("meta-line").textContent = "engine";
});

agentHealth().then((health) => {
  state.agentStatus = health.status === "connected" ? "connected" : "off";
  $("agent-state").textContent = state.agentStatus;
  $("agent-dot").classList.toggle("off", state.agentStatus !== "connected");
}).catch(() => {
  state.agentStatus = "off";
  $("agent-state").textContent = "off";
});

const initial = Number((location.hash || "").replace("#", ""));
show(Number.isFinite(initial) ? initial : 0);
renderRail();
window.__janus = { state, show, renderProfile, renderSchema, renderTarget, renderHypotheses, renderRun, renderReport };
