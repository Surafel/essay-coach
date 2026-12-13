import { useInstall } from "../install";

/** Explains how to install the app on whatever device and browser the user is on. */
export function InstallHelp() {
  const { platform, install } = useInstall();

  return (
    <div className="card stack">
      <h2>📲 Install Essay Coach</h2>
      <p>
        Installing puts Essay Coach on your home screen or desktop like a normal app. It opens in its own window and
        works without the internet.
      </p>

      {platform === "installed" && <p className="ok">✓ You're using the installed app.</p>}

      {platform === "prompt" &&
        (install ? (
          <button className="btn btn-primary" onClick={install}>Install app</button>
        ) : (
          <Steps
            steps={[
              "Look for the install icon (⊕ or a screen with an arrow) at the right end of the address bar, or",
              "Open the browser menu (⋮) and choose “Install Essay Coach” or “Add to Home screen”.",
            ]}
          />
        ))}

      {platform === "ios" && (
        <Steps
          steps={[
            <>Tap the <strong>Share</strong> button <ShareIcon /> at the bottom (iPhone) or top (iPad) of Safari.</>,
            <>Scroll down and tap <strong>Add to Home Screen</strong>.</>,
            <>Tap <strong>Add</strong>. Essay Coach will appear on your home screen.</>,
          ]}
        />
      )}

      {platform === "ios-other" && (
        <Steps
          steps={[
            <>Open this page in <strong>Safari</strong> (copy the address and paste it into Safari).</>,
            <>Tap <strong>Share</strong> <ShareIcon />, then <strong>Add to Home Screen</strong>.</>,
          ]}
        />
      )}

      {platform === "mac-safari" && (
        <Steps
          steps={[
            <>In the menu bar, choose <strong>File → Add to Dock…</strong></>,
            <>Click <strong>Add</strong>. Essay Coach will appear in your Dock and Launchpad.</>,
          ]}
        />
      )}

      {platform === "firefox-android" && (
        <Steps steps={[<>Tap the menu (⋮) and choose <strong>Install</strong> or <strong>Add to Home screen</strong>.</>]} />
      )}

      {platform === "unsupported" && (
        <p>
          This browser can't install apps. Open this page in <strong>Chrome</strong> or <strong>Edge</strong> (Windows,
          Mac, Linux, Android, ChromeOS) or <strong>Safari</strong> (iPhone, iPad, Mac) to install it. You can keep
          using it here in the browser meanwhile.
        </p>
      )}
    </div>
  );
}

function Steps({ steps }: { steps: React.ReactNode[] }) {
  return (
    <ol className="install-steps">
      {steps.map((s, i) => <li key={i}>{s}</li>)}
    </ol>
  );
}

function ShareIcon() {
  return (
    <svg className="inline-icon" viewBox="0 0 24 24" width="18" height="18" aria-label="Share icon" role="img">
      <path d="M12 3v12M8 7l4-4 4 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
