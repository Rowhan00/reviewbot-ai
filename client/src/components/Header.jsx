
const LEGACY_APP = "http://localhost:3000";

function Header() {
  return (
    <header className="topbar">
      <div>
        <div className="crumb">Workspace</div>
        <h1>Dashboard</h1>
      </div>

      <div className="topbar-actions">
        <a className="btn btn-line" href={`${LEGACY_APP}/scan.html`}>
          Scan a repo
        </a>

        <a className="btn btn-cream" href={`${LEGACY_APP}/review.html`}>
          New review
        </a>
      </div>
    </header>
  );
}

export default Header;
