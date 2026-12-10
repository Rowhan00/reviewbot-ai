
function QuickAction({ title, description, href }) {
  return (
    <a href={href}>
      <h3>
        {title}
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        >
          <path d="M7 17L17 7M8 7h9v9" />
        </svg>
      </h3>

      <p>{description}</p>
    </a>
  );
}

export default QuickAction;
