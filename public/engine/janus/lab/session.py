"""Browser entry for the lab. Same functions as the server, no FastAPI."""

from __future__ import annotations

import time
from pathlib import Path

from janus import __version__
from janus.lab.agents import enrich_schema, plan_hypotheses
from janus.lab.battery import run_battery, threshold_for_base_rate
from janus.lab.canon import dumps
from janus.lab.constants import (
    DEFAULT_SEED,
    FAMILIES,
    MAX_BYTES,
    MAX_ROWS,
    N_BOOT,
    REFERENCE_LABEL,
    SAMPLE_ABOVE,
)
from janus.lab.errors import LabError, RunCancelled
from janus.lab.hypotheses import enforce_hypothesis_rules
from janus.lab.models import fit_reference, load_model_file, make_target, reference_model
from janus.lab.parse import parse_csv_bytes, reject_pickle
from janus.lab.profile import profile_frame
from janus.lab.report import html_report, pdf_report, repro_zip, results_bytes
from janus.lab.schema import apply_target, draft_columns, public_schema
from janus.lab.ssrf import assert_public_https
from janus.lab.store import STORE

SAMPLE = Path(__file__).resolve().parents[2] / "samples" / "german_credit" / "german_credit.csv"
LAST_RAW = b""
LAST_TYPE = "application/octet-stream"


class HttpError(Exception):
    def __init__(self, status: int, detail: str) -> None:
        super().__init__(detail)
        self.status = status
        self.detail = detail


def dispatch(method: str, path: str, body_text: str, file_name: str, file_path: str) -> str:
    try:
        status, payload = _dispatch(method.upper(), path, body_text or "", file_name or "", file_path or "")
        return dumps({"status": status, "body": payload})
    except HttpError as exc:
        return dumps({"status": exc.status, "detail": exc.detail})
    except LabError as exc:
        return dumps({"status": 400, "detail": str(exc)})


def begin_run(upload_id: str, seed: int) -> str:
    record = _need(upload_id)
    if not record.get("confirmed") or not record.get("model") or not record.get("hypotheses"):
        raise HttpError(400, "Confirm the columns, model, and hypotheses first.")
    job_id = STORE.new_id()
    progress = {
        "id": job_id,
        "upload_id": record["id"],
        "status": "running",
        "families": {name: "pending" for name in FAMILIES},
        "done": 0,
        "total": len(FAMILIES),
        "eta_seconds": None,
        "started": time.time(),
        "error": None,
        "run_id": None,
        "seed": int(seed),
    }
    with STORE.lock:
        STORE.runs[job_id] = progress
    return dumps({"job_id": job_id, "view": _run_view(progress)})


def execute_run(job_id: str) -> str:
    progress = _job(job_id)
    record = _need(progress["upload_id"])
    seed = int(progress["seed"])

    def on_progress(name: str, state: str) -> None:
        progress["families"][name] = state
        done = sum(1 for value in progress["families"].values() if value == "done")
        progress["done"] = done
        elapsed = time.time() - progress["started"]
        if done and done < progress["total"]:
            progress["eta_seconds"] = round(elapsed / done * (progress["total"] - done), 1)
        _notify(job_id, name, state)

    try:
        result = run_battery(
            record["frame"],
            _run_config(record, seed),
            seed=seed,
            input_hash=record["sha256"],
            on_progress=on_progress,
            cancel=None,
        )
        progress["results"] = result
        progress["run_id"] = result["run_id"]
        progress["status"] = "done"
        with STORE.lock:
            STORE.runs[result["run_id"]] = progress
    except RunCancelled:
        progress["status"] = "cancelled"
    except Exception as exc:
        progress["status"] = "error"
        progress["error"] = str(exc)
    return dumps(_run_view(progress))


def export_run(run_id: str, kind: str) -> str:
    global LAST_RAW, LAST_TYPE
    payload = _results(run_id)
    if kind == "json":
        LAST_RAW = results_bytes(payload)
        LAST_TYPE = "application/json"
    elif kind == "html":
        LAST_RAW = html_report(payload).encode("utf-8")
        LAST_TYPE = "text/html"
    elif kind == "pdf":
        LAST_RAW = pdf_report(payload)
        LAST_TYPE = "application/pdf"
    elif kind == "zip":
        LAST_RAW = repro_zip(payload)
        LAST_TYPE = "application/zip"
    else:
        raise HttpError(404, "Unknown download.")
    return LAST_TYPE


def _notify(job_id: str, name: str, state: str) -> None:
    try:
        from js import reportProgress

        reportProgress(job_id, name, state)
    except Exception:
        return


def _dispatch(method: str, path: str, body_text: str, file_name: str, file_path: str):
    body = _json(body_text)
    if method == "GET" and path == "/api/lab/meta":
        return 200, {
            "engine_version": __version__,
            "llm": "off",
            "default_seed": DEFAULT_SEED,
            "max_bytes": MAX_BYTES,
            "max_rows": MAX_ROWS,
            "sample_above": SAMPLE_ABOVE,
            "bootstrap_resamples": N_BOOT,
            "reference_label": REFERENCE_LABEL,
            "where": "This page runs the engine in your browser. The file stays on this device.",
        }
    if method == "POST" and path == "/api/lab/uploads":
        return 200, _create_upload(body, file_name, file_path)
    parts = [part for part in path.split("/") if part]
    if len(parts) >= 3 and parts[0] == "api" and parts[1] == "lab" and parts[2] == "uploads":
        return _upload_route(method, parts[3:], body, file_name, file_path)
    if len(parts) >= 4 and parts[:3] == ["api", "lab", "runs"]:
        return _run_route(method, parts[3:], body)
    raise HttpError(404, "Unknown request.")


def _upload_route(method, tail, body, file_name, file_path):
    upload_id = tail[0]
    rest = tail[1:]
    if not rest and method == "GET":
        return 200, _upload_view(_need(upload_id))
    if not rest and method == "DELETE":
        _need(upload_id)
        STORE.delete_upload(upload_id)
        return 200, {"deleted": True}
    if rest == ["save"] and method == "POST":
        _need(upload_id)["saved"] = True
        return 200, {"saved": True}
    if rest == ["schema", "draft"] and method == "POST":
        return 200, _schema_draft(upload_id)
    if rest == ["schema"] and method == "PUT":
        return 200, _confirm_schema(upload_id, body)
    if len(rest) == 2 and rest[0] == "values" and method == "GET":
        return 200, _column_values(upload_id, rest[1])
    if rest == ["model", "train"] and method == "POST":
        return 200, _train(upload_id, body)
    if rest == ["model"] and method == "PUT":
        return 200, _configure_model(upload_id, body)
    if rest == ["model", "file"] and method == "POST":
        return 200, _model_file(upload_id, file_name, file_path)
    if rest == ["hypotheses"] and method == "POST":
        return 200, _draft_hypotheses(upload_id)
    if rest == ["hypotheses"] and method == "PUT":
        return 200, _save_hypotheses(upload_id, body)
    raise HttpError(404, "Unknown request.")


def _run_route(method, tail, body):
    if method == "POST" and not tail:
        raise HttpError(400, "Start a run from the page.")
    if len(tail) == 1 and method == "GET":
        return 200, _run_view(_job(tail[0]))
    if len(tail) == 2 and method == "POST" and tail[1] == "cancel":
        return 200, {"cancelling": True}
    if len(tail) == 2 and method == "GET":
        kind = {"results.json": "json", "report.html": "html", "report.pdf": "pdf", "repro.zip": "zip"}.get(tail[1])
        if kind:
            export_run(tail[0], kind)
            return 200, {"binary": True, "content_type": LAST_TYPE}
    raise HttpError(404, "Unknown request.")


def _create_upload(body, file_name, file_path):
    sample = body.get("sample")
    seed = int(body.get("seed") or DEFAULT_SEED)
    if sample:
        if sample != "german_credit":
            raise HttpError(400, "Unknown sample.")
        data = SAMPLE.read_bytes()
        filename = "german_credit.csv"
    elif file_path:
        data = Path(file_path).read_bytes()
        filename = file_name or "upload.csv"
        if len(data) > MAX_BYTES:
            raise HttpError(400, f"File exceeds {MAX_BYTES // (1024 * 1024)} MB.")
        reject_pickle(data, filename)
    else:
        raise HttpError(400, "Choose a CSV or the sample.")
    parsed = parse_csv_bytes(data, filename, seed=seed)
    profile = profile_frame(parsed.frame)
    upload_id = STORE.new_id()
    STORE.put_upload(
        {
            "id": upload_id,
            "filename": filename,
            "sha256": parsed.sha256,
            "encoding": parsed.encoding,
            "frame": parsed.frame,
            "preview": parsed.preview,
            "errors": parsed.errors,
            "sampled": parsed.sampled,
            "sample_note": parsed.sample_note,
            "n_rows_file": parsed.n_rows_file,
            "profile": profile,
            "agent_log": [],
            "seed": seed,
        }
    )
    return _upload_view(STORE.upload(upload_id))


def _schema_draft(upload_id):
    record = _need(upload_id)
    columns, meta = draft_columns(record["profile"], record["sha256"])
    columns, entry = enrich_schema(columns, record["profile"])
    record["draft"] = columns
    record["draft_meta"] = meta
    record["agent_log"] = [item for item in record.get("agent_log", []) if item.get("agent") != "schema"]
    record["agent_log"].append(entry)
    return {"columns": columns, "meta": meta, "agent": entry}


def _confirm_schema(upload_id, body):
    record = _need(upload_id)
    names = {column["name"] for column in record["profile"]["columns"]}
    try:
        columns = public_schema(body.get("columns") or [])
    except ValueError as exc:
        raise HttpError(400, str(exc)) from exc
    unknown = [column["name"] for column in columns if column["name"] not in names]
    if unknown or len(columns) != len(names):
        raise HttpError(400, "Confirm every uploaded column, and only those columns.")
    record["confirmed"] = columns
    record["confirmed_version"] = int(record.get("confirmed_version") or 0) + 1
    from janus.lab.canon import digest

    return {"version": record["confirmed_version"], "schema_hash": digest(columns)}


def _column_values(upload_id, column):
    record = _need(upload_id)
    frame = record["frame"]
    if column not in frame.columns:
        raise HttpError(400, "That column is not in the file.")
    series = frame[column]
    uniques = sorted({str(value) for value in series.dropna().astype(str).unique().tolist()})
    continuous = len(uniques) > 20
    meta = record.get("draft_meta") or {}
    suggested = meta.get("positive_value") if meta.get("positive_column") == column else None
    return {
        "values": uniques[:40],
        "n_unique": len(uniques),
        "continuous": continuous,
        "suggested_positive": suggested,
        "suggested_label": meta.get("positive_label") if suggested else None,
    }


def _train(upload_id, body):
    import numpy as np

    record = _need(upload_id)
    if not record.get("confirmed"):
        raise HttpError(400, "Confirm the columns before training a reference model.")
    columns = apply_target(record["confirmed"], body["target"])
    y = make_target(record["frame"][body["target"]], body.get("positive"), body.get("binarise"))
    bundle = fit_reference(record["frame"], y, columns, int(body.get("seed") or DEFAULT_SEED))
    models = []
    for name in ("logistic", "gradient_boosting"):
        model = reference_model(bundle, name)
        scores = model.predict_proba(record["frame"])
        threshold = threshold_for_base_rate(scores, float(y.mean()))
        auc = bundle["auc"].get(name)
        grid = [round(float(value), 6) for value in np.quantile(scores, np.linspace(0, 1, 51))]
        models.append(
            {
                "id": name,
                "label": REFERENCE_LABEL,
                "auc": auc,
                "auc_text": "not computed" if auc is None else f"{auc:.3f}",
                "threshold": threshold,
                "base_rate": round(float(y.mean()), 6),
                "score_grid": grid,
            }
        )
    record["reference_preview"] = models
    record["target"] = body["target"]
    record["positive"] = body.get("positive")
    record["binarise"] = body.get("binarise")
    return {"label": REFERENCE_LABEL, "models": models}


def _configure_model(upload_id, body):
    record = _need(upload_id)
    if not record.get("confirmed"):
        raise HttpError(400, "Confirm the columns first.")
    kind = body.get("kind")
    if kind == "api":
        if not body.get("url"):
            raise HttpError(400, "Enter the model API URL.")
        assert_public_https(body["url"])
        raise HttpError(400, "This page runs in your browser, so it cannot call a model API. Use a score column or the reference model.")
    if kind not in {"onnx", "skops", "reference", "column"}:
        raise HttpError(400, "Unknown model option.")
    stored = {key: value for key, value in body.items() if key != "auth_header"}
    record["model"] = stored
    record["target"] = body.get("target")
    record["positive"] = body.get("positive")
    record["binarise"] = body.get("binarise")
    label = REFERENCE_LABEL if kind == "reference" else kind
    return {"ok": True, "kind": kind, "label": label}


def _model_file(upload_id, file_name, file_path):
    record = _need(upload_id)
    if not record.get("confirmed"):
        raise HttpError(400, "Confirm the columns first.")
    if not file_path:
        raise HttpError(400, "Choose an ONNX or skops file.")
    data = Path(file_path).read_bytes()
    model = load_model_file(data, file_name or "model.onnx", record["confirmed"])
    record["model_object"] = model
    record["model_file"] = file_name
    return {"ok": True, "label": model.label, "kind": model.kind}


def _draft_hypotheses(upload_id):
    record = _need(upload_id)
    if not record.get("confirmed") or not record.get("model"):
        raise HttpError(400, "Confirm the columns and the model first.")
    summary = {
        "kind": record["model"].get("kind"),
        "label": REFERENCE_LABEL if record["model"].get("kind") == "reference" else record["model"].get("kind"),
        "callable": record["model"].get("kind") != "column",
    }
    hypotheses, logs = plan_hypotheses(record["confirmed"], summary)
    record["hypotheses"] = hypotheses
    record["agent_log"] = [item for item in record.get("agent_log", []) if item.get("agent") not in {"planner", "critic"}]
    record["agent_log"].extend(logs)
    return {"hypotheses": hypotheses}


def _save_hypotheses(upload_id, body):
    record = _need(upload_id)
    if not record.get("confirmed"):
        raise HttpError(400, "Confirm the columns first.")
    record["hypotheses"] = enforce_hypothesis_rules(body.get("hypotheses") or [], record["confirmed"])
    record["recipes"] = _clean_recipes(body.get("recipes") or [])
    return {"hypotheses": record["hypotheses"]}


def _clean_recipes(incoming) -> list:
    clean = []
    for item in incoming[:8]:
        if not isinstance(item, dict):
            continue
        columns = [str(name)[:120] for name in (item.get("columns") or []) if str(name).strip()][:6]
        if not columns:
            continue
        clean.append(
            {
                "id": str(item.get("id") or f"recipe_{len(clean) + 1}")[:80],
                "description": str(item.get("description") or "")[:240],
                "columns": columns,
            }
        )
    return clean


def _need(upload_id: str) -> dict:
    record = STORE.upload(upload_id)
    if record is None:
        raise HttpError(404, "Upload not found. It may have been deleted.")
    return record


def _job(job_id: str) -> dict:
    with STORE.lock:
        progress = STORE.runs.get(job_id)
    if progress is None:
        raise HttpError(404, "Run not found.")
    return progress


def _results(run_id: str) -> dict:
    progress = _job(run_id)
    if not progress.get("results"):
        raise HttpError(404, "Results are not ready.")
    return progress["results"]


def _upload_view(record):
    if record is None:
        raise HttpError(404, "Upload not found.")
    profile = record["profile"]
    return {
        "upload_id": record["id"],
        "filename": record["filename"],
        "sha256": record["sha256"],
        "encoding": record["encoding"],
        "n_rows": profile["n_rows"],
        "n_columns": profile["n_columns"],
        "n_rows_file": record["n_rows_file"],
        "preview": record["preview"],
        "errors": record["errors"],
        "sampled": record["sampled"],
        "sample_note": record["sample_note"],
        "profile": profile,
        "saved": record.get("saved", False),
    }


def _run_view(progress: dict) -> dict:
    view = {
        "id": progress["id"],
        "status": progress["status"],
        "families": progress["families"],
        "done": progress["done"],
        "total": progress["total"],
        "eta_seconds": progress.get("eta_seconds"),
        "error": progress.get("error"),
        "run_id": progress.get("run_id"),
    }
    if progress.get("status") == "done":
        view["results"] = progress.get("results")
    return view


def _run_config(record: dict, seed: int) -> dict:
    model = dict(record["model"])
    kind = model["kind"]
    sampling = None
    if record.get("sampled"):
        sampling = {"note": record.get("sample_note"), "n_before": record.get("n_rows_file"), "n_after": record["profile"]["n_rows"]}
    config = {
        "columns": apply_target(record["confirmed"], record["target"]),
        "target": record["target"],
        "positive": record.get("positive"),
        "binarise": record.get("binarise"),
        "model": {
            "kind": kind,
            "chosen": model.get("chosen"),
            "column": model.get("column"),
            "value_kind": model.get("value_kind"),
            "positive_decision": model.get("positive_decision"),
        },
        "threshold": model.get("threshold"),
        "threshold_rule": "user confirmed" if model.get("threshold") is not None else None,
        "hypotheses": record.get("hypotheses") or [],
        "recipes": record.get("recipes") or [],
        "n_boot": N_BOOT,
        "sampling": sampling,
        "agent_log": [
            {
                "agent": item.get("agent"),
                "model": item.get("model"),
                "prompt_hash": item.get("prompt_hash"),
                "input_tokens": item.get("input_tokens", 0),
                "output_tokens": item.get("output_tokens", 0),
                "latency_ms": 0 if item.get("model") == "heuristic" else item.get("latency_ms", 0),
            }
            for item in record.get("agent_log") or []
        ],
        "seed": seed,
    }
    if kind in {"onnx", "skops"}:
        if record.get("model_object") is None:
            raise LabError("Upload the model file before running.")
        config["model"]["_model"] = record["model_object"]
        config["_model"] = record["model_object"]
    if kind == "column":
        config["model"]["column"] = model.get("column")
        config["model"]["value_kind"] = model.get("value_kind") or "score"
    return config


def _json(text: str) -> dict:
    if not text:
        return {}
    import json

    parsed = json.loads(text)
    return parsed if isinstance(parsed, dict) else {}
