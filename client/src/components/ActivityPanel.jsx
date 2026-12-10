
function ActivityPanel({ title, actionText, actionHref, children }) {
  return (
    <section className="panel">
      <div className="panel-head">
        <h2>{title}</h2>
        <a className="btn btn-line btn-sm" href={actionHref}>
          {actionText}
        </a>
      </div>

      <div className="table-wrap">
        <table>
          <tbody>{children}</tbody>
        </table>
      </div>
    </section>
  );
}

export default ActivityPanel;
