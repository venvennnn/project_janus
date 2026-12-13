/* Sends /api/lab calls to the in-browser engine. */
(function () {
  const jobs = {};
  const pending = new Map();
  let seq = 0;
  let worker = null;
  const metaLine = document.getElementById("meta-line");

  function engine() {
    if (!worker) {
      if (metaLine) metaLine.textContent = "Loading the engine in your browser";
      worker = new Worker("/app/engine-worker.js");
      worker.onmessage = (event) => {
        const data = event.data;
        if (data.view) remember(data.view);
        if (data.type === "view") return;
        if (data.type === "progress") {
          const job = jobs[data.jobId];
          if (!job) return;
          job.families[data.name] = data.state;
          job.done = Object.values(job.families).filter((value) => value === "done").length;
          return;
        }
        const wait = pending.get(data.id);
        if (!wait) return;
        pending.delete(data.id);
        wait(data);
      };
      worker.onerror = () => {
        if (metaLine) metaLine.textContent = "The engine failed to load";
      };
    }
    return worker;
  }

  function remember(view) {
    jobs[view.id] = view;
    if (view.run_id) jobs[view.run_id] = view;
  }

  function call(message) {
    const id = ++seq;
    return new Promise((resolve) => {
      pending.set(id, resolve);
      const transfer = message.file && message.file.buffer ? [message.file.buffer] : [];
      engine().postMessage({ ...message, id }, transfer);
    });
  }

  function jsonResponse(status, body) {
    return new Response(JSON.stringify(body), {
      status,
      headers: { "content-type": "application/json" },
    });
  }

  async function readRequest(init) {
    const body = init && init.body;
    if (body instanceof FormData) {
      const fields = {};
      let file = null;
      for (const [key, value] of body.entries()) {
        if (value instanceof File) {
          file = { name: value.name, buffer: await value.arrayBuffer() };
        } else {
          fields[key] = String(value);
        }
      }
      return { body: JSON.stringify(fields), file };
    }
    if (typeof body === "string") return { body, file: null };
    return { body: "", file: null };
  }

  async function handle(url, init) {
    const method = ((init && init.method) || "GET").toUpperCase();
    const path = url.pathname;
    const run = path.match(/^\/api\/lab\/runs\/([^/]+)$/);
    if (method === "GET" && run && jobs[decodeURIComponent(run[1])]) {
      return jsonResponse(200, jobs[decodeURIComponent(run[1])]);
    }
    if (method === "GET" && path === "/api/lab/meta") {
      engine();
      return jsonResponse(200, {
        engine_version: "0.3.1",
        llm: "off",
        default_seed: 20260811,
        max_bytes: 52428800,
        max_rows: 500000,
        sample_above: 200000,
        bootstrap_resamples: 1000,
        reference_label: "Janus reference model, not your production model",
      });
    }
    const request = await readRequest(init);
    if (method === "POST" && path === "/api/lab/runs") {
      const payload = JSON.parse(request.body || "{}");
      const result = await call({ kind: "run", uploadId: payload.upload_id, seed: payload.seed });
      if (!result.ok) return jsonResponse(result.status || 400, { detail: result.detail || "Request failed" });
      return jsonResponse(200, result.body);
    }
    const result = await call({ kind: "api", method, path, body: request.body, file: request.file });
    if (!result.ok) return jsonResponse(result.status || 400, { detail: result.detail || "Request failed" });
    return jsonResponse(result.status || 200, result.body);
  }

  const nativeFetch = window.fetch.bind(window);
  window.fetch = (input, init) => {
    const raw = typeof input === "string" ? input : input.url;
    const url = new URL(raw, location.origin);
    if (url.origin === location.origin && url.pathname.startsWith("/api/lab")) {
      return handle(url, init);
    }
    return nativeFetch(input, init);
  };

  document.addEventListener("click", async (event) => {
    const link = event.target.closest && event.target.closest("a[href]");
    if (!link) return;
    const url = new URL(link.href, location.origin);
    const match = url.pathname.match(/^\/api\/lab\/runs\/([^/]+)\/(results\.json|report\.html|report\.pdf|repro\.zip)$/);
    if (!match) return;
    event.preventDefault();
    const result = await call({ kind: "export", runId: decodeURIComponent(match[1]), file: match[2] });
    if (!result.ok || !result.bytes) return;
    const blob = new Blob([result.bytes], { type: result.contentType || "application/octet-stream" });
    const anchor = document.createElement("a");
    anchor.href = URL.createObjectURL(blob);
    anchor.download = match[2];
    anchor.click();
    URL.revokeObjectURL(anchor.href);
  });

  engine();
})();
