import { useEffect, useState } from "react";
import { getApiKey, removeApiKey, saveApiKey, testApiKey } from "../ai/client";

type Status = { kind: "idle" | "busy" | "ok" | "error"; message?: string };

/** Lets the person add their own Anthropic API key so AI feedback works without a server. */
export function ApiKeySettings() {
  const [saved, setSaved] = useState("");
  const [draft, setDraft] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  useEffect(() => {
    getApiKey().then(setSaved);
  }, []);

  async function save() {
    setStatus({ kind: "busy", message: "Checking your key…" });
    try {
      await testApiKey(draft);
      await saveApiKey(draft);
      setSaved(draft.trim());
      setDraft("");
      setStatus({ kind: "ok", message: "Key works and is saved. AI feedback is ready." });
    } catch (e) {
      setStatus({ kind: "error", message: (e as Error).message });
    }
  }

  async function test() {
    setStatus({ kind: "busy", message: "Checking your key…" });
    try {
      await testApiKey(saved);
      setStatus({ kind: "ok", message: "Your saved key works." });
    } catch (e) {
      setStatus({ kind: "error", message: (e as Error).message });
    }
  }

  async function remove() {
    await removeApiKey();
    setSaved("");
    setStatus({ kind: "ok", message: "Key removed from this device." });
  }

  const busy = status.kind === "busy";

  return (
    <div className="card stack">
      <h2>🤖 AI feedback key</h2>
      <p>
        Full AI feedback uses Claude, made by Anthropic. Add your own Anthropic API key to turn it on. You can create one
        at{" "}
        <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noreferrer">
          console.anthropic.com
        </a>
        .
      </p>

      {saved ? (
        <div className="row wrap">
          <span className="key-mask" aria-label="Saved key">
            {saved.slice(0, 7)}…{saved.slice(-4)}
          </span>
          <button className="btn btn-small" onClick={test} disabled={busy}>Test key</button>
          <button className="btn btn-small btn-ghost" onClick={remove} disabled={busy}>Remove key</button>
        </div>
      ) : null}

      <label className="field">
        <span>{saved ? "Replace with a new key" : "API key"}</span>
        <input
          type="password"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="sk-ant-…"
          autoComplete="off"
          spellCheck={false}
        />
      </label>
      <button className="btn btn-primary" onClick={save} disabled={busy || draft.trim().length < 20}>
        Check and save key
      </button>

      {status.message && (
        <p className={status.kind === "error" ? "error" : status.kind === "ok" ? "ok" : "muted"} role="status">
          {status.message}
        </p>
      )}

      <ul className="small muted key-notes">
        <li>The key is saved only in this browser on this device, and is sent only to Anthropic.</li>
        <li>
          Only add it on a device you trust: anyone who uses this browser profile could find it. Use{" "}
          <em>Remove key</em> before sharing the device.
        </li>
        <li>AI reviews are charged to your Anthropic account (usually a few cents each). Setting a monthly spend limit in the Anthropic Console is a good idea.</li>
      </ul>
    </div>
  );
}
