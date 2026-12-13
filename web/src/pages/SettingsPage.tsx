import { useEffect, useState } from "react";
import { AGE_BANDS, type AgeBand } from "../../../shared/types";
import { ApiKeySettings } from "../components/ApiKeySettings";
import { InstallHelp } from "../components/InstallHelp";
import { clearAll, getSetting, setSetting } from "../db/db";
import { BANDS } from "../rubrics/ageBands";

export function SettingsPage() {
  const [band, setBand] = useState<AgeBand>("11-13");
  const [confirm, setConfirm] = useState(false);
  const [cleared, setCleared] = useState(false);

  useEffect(() => {
    getSetting<AgeBand>("ageBand", "11-13").then(setBand);
  }, []);

  return (
    <section className="stack">
      <h1>Settings</h1>

      <InstallHelp />

      <ApiKeySettings />

      <div className="card stack">
        <label className="field">
          <span>Default writer age</span>
          <select
            value={band}
            onChange={(e) => {
              const b = e.target.value as AgeBand;
              setBand(b);
              void setSetting("ageBand", b);
            }}
          >
            {AGE_BANDS.map((b) => <option key={b} value={b}>{BANDS[b].label}</option>)}
          </select>
        </label>
      </div>

      <div className="card stack">
        <h2>Privacy</h2>
        <p>
          Your essays, scores, exercise progress and API key are stored only in this browser on this device. There is no
          account and nothing is uploaded, except when you choose <em>Get full AI feedback</em> on an essay, which sends
          that one essay to Anthropic for review. Deleting your data also removes your API key.
        </p>
        {cleared ? (
          <p className="ok" role="status">All data deleted.</p>
        ) : confirm ? (
          <div className="row">
            <button
              className="btn btn-danger"
              onClick={async () => {
                await clearAll();
                setCleared(true);
              }}
            >
              Yes, delete everything
            </button>
            <button className="btn btn-ghost" onClick={() => setConfirm(false)}>Cancel</button>
          </div>
        ) : (
          <button className="btn btn-ghost" onClick={() => setConfirm(true)}>Delete all my data…</button>
        )}
      </div>
    </section>
  );
}
