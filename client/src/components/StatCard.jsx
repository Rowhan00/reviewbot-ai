
function StatCard({ label, value, suffix = "" }) {
  return (
    <div className="stat">
      <span className="value">
        {value}
        {suffix && <small>{suffix}</small>}
      </span>

      <span className="label">{label}</span>
    </div>
  );
}

export default StatCard;
