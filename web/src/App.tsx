import { useOnline, useRoute } from "./hooks";
import { useInstall } from "./install";
import { ExercisesPage } from "./pages/ExercisesPage";
import { HistoryPage } from "./pages/HistoryPage";
import { ProgressPage } from "./pages/ProgressPage";
import { ResultsPage } from "./pages/ResultsPage";
import { SettingsPage } from "./pages/SettingsPage";
import { WritePage } from "./pages/WritePage";

const NAV = [
  ["", "Write"],
  ["history", "My essays"],
  ["practice", "Practice"],
  ["progress", "Progress"],
  ["settings", "Settings"],
] as const;

export function App() {
  const [page = "", id] = useRoute();
  const online = useOnline();
  const { platform, install } = useInstall();

  let content;
  switch (page) {
    case "results": content = <ResultsPage id={id} />; break;
    case "practice": content = <ExercisesPage essayId={id} />; break;
    case "history": content = <HistoryPage />; break;
    case "progress": content = <ProgressPage />; break;
    case "settings": content = <SettingsPage />; break;
    default: content = <WritePage />;
  }
  const active = page === "results" ? "history" : page;

  return (
    <>
      <header className="topbar">
        <a href="#/" className="brand" aria-label="Essay Coach home">
          <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width={28} height={28} />
          <span>Essay Coach</span>
        </a>
        <div className="topbar-right">
          {!online && <span className="pill pill-warn" role="status">Offline</span>}
          {install ? (
            <button className="btn btn-small" onClick={install}>Install app</button>
          ) : (
            platform !== "installed" && platform !== "unsupported" && page !== "settings" && (
              <a className="btn btn-small" href="#/settings">Install app</a>
            )
          )}
        </div>
      </header>
      <nav className="tabs" aria-label="Main">
        {NAV.map(([path, label]) => (
          <a key={path} href={`#/${path}`} aria-current={active === path ? "page" : undefined}>
            {label}
          </a>
        ))}
      </nav>
      <main className="container">{content}</main>
    </>
  );
}
