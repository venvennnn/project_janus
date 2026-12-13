/* Runs the Janus lab in this browser. The CSV never leaves the device. */
importScripts("https://cdn.jsdelivr.net/pyodide/v0.27.7/full/pyodide.js");

let ready = null;

function mkdirp(pyodide, dir) {
  const parts = dir.split("/").filter(Boolean);
  let current = "";
  for (const part of parts) {
    current += "/" + part;
    try {
      pyodide.FS.mkdir(current);
    } catch (error) {
      /* already there */
    }
  }
}

async function boot() {
  const pyodide = await loadPyodide({ indexURL: "https://cdn.jsdelivr.net/pyodide/v0.27.7/full/" });
  await pyodide.loadPackage(["numpy", "pandas", "scikit-learn"]);
  const manifest = await (await fetch("/engine/manifest.json")).json();
  for (const file of manifest) {
    const response = await fetch("/engine/" + file);
    if (!response.ok) throw new Error("Missing engine file " + file);
    const bytes = new Uint8Array(await response.arrayBuffer());
    const dir = file.includes("/") ? "/engine/" + file.slice(0, file.lastIndexOf("/")) : "/engine";
    mkdirp(pyodide, dir);
    pyodide.FS.writeFile("/engine/" + file, bytes);
  }
  pyodide.runPython("import sys\nsys.path.insert(0, '/engine')\nimport janus.lab.session");
  self.reportProgress = (jobId, name, state) => {
    self.postMessage({ type: "progress", jobId: String(jobId), name: String(name), state: String(state) });
  };
  return pyodide;
}

function engine() {
  if (!ready) ready = boot();
  return ready;
}

function pythonError(error) {
  const text = String(error && error.message ? error.message : error);
  const line = text.split("\n").filter(Boolean).pop() || text;
  return line.replace(/^[\w.]+Error:\s*/, "");
}

self.onmessage = async (event) => {
  const data = event.data;
  try {
    const pyodide = await engine();
    if (data.kind === "run") {
      pyodide.globals.set("req_upload", data.uploadId);
      pyodide.globals.set("req_seed", Number(data.seed) || 0);
      const started = JSON.parse(pyodide.runPython(
        "from janus.lab.session import begin_run\nbegin_run(req_upload, int(req_seed))"
      ));
      self.postMessage({ id: data.id, ok: true, status: 200, body: { job_id: started.job_id }, view: started.view });
      const finished = JSON.parse(pyodide.runPython(
        "from janus.lab.session import execute_run\nexecute_run(" + JSON.stringify(started.job_id) + ")"
      ));
      self.postMessage({ type: "view", view: finished });
      return;
    }
    if (data.kind === "export") {
      const format = { "results.json": "json", "report.html": "html", "report.pdf": "pdf", "repro.zip": "zip" }[data.file];
      pyodide.globals.set("req_run", data.runId);
      pyodide.globals.set("req_kind", format);
      const contentType = pyodide.runPython(
        "from janus.lab.session import export_run\nexport_run(req_run, req_kind)"
      );
      const raw = pyodide.globals.get("LAST_RAW");
      const view = raw.toJs ? raw.toJs() : raw;
      const bytes = new Uint8Array(view);
      self.postMessage({ id: data.id, ok: true, status: 200, contentType: String(contentType), bytes }, [bytes.buffer]);
      return;
    }
    if (data.file) {
      mkdirp(pyodide, "/tmp");
      pyodide.FS.writeFile("/tmp/upload.bin", new Uint8Array(data.file.buffer));
      pyodide.globals.set("req_file_name", data.file.name || "upload.csv");
      pyodide.globals.set("req_file_path", "/tmp/upload.bin");
    } else {
      pyodide.globals.set("req_file_name", "");
      pyodide.globals.set("req_file_path", "");
    }
    pyodide.globals.set("req_method", data.method);
    pyodide.globals.set("req_path", data.path);
    pyodide.globals.set("req_body", data.body || "");
    const text = pyodide.runPython(
      "from janus.lab.session import dispatch\ndispatch(req_method, req_path, req_body, req_file_name, req_file_path)"
    );
    const parsed = JSON.parse(text);
    if (parsed.detail) {
      self.postMessage({ id: data.id, ok: false, status: parsed.status || 400, detail: parsed.detail });
      return;
    }
    self.postMessage({ id: data.id, ok: true, status: parsed.status || 200, body: parsed.body });
  } catch (error) {
    self.postMessage({ id: data.id, ok: false, status: 400, detail: pythonError(error) });
  }
};
