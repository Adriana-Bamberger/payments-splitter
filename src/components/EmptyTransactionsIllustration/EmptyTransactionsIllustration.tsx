export function EmptyTransactionsIllustration() {
  return (
    <svg viewBox="0 0 200 160" className="h-40 w-48" aria-hidden="true">
      <rect
        x="70"
        y="10"
        width="80"
        height="100"
        rx="8"
        className="fill-white stroke-gray-300 dark:fill-gray-800"
        strokeWidth="2"
      />
      <line
        x1="88"
        y1="34"
        x2="132"
        y2="34"
        className="stroke-gray-300"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <line
        x1="88"
        y1="50"
        x2="132"
        y2="50"
        className="stroke-gray-300"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <line
        x1="88"
        y1="66"
        x2="112"
        y2="66"
        className="stroke-gray-300"
        strokeWidth="3"
        strokeLinecap="round"
      />

      <circle cx="12" cy="30" r="3" className="fill-gray-300" />
      <circle cx="185" cy="45" r="3" className="fill-gray-300" />
      <circle cx="20" cy="130" r="3" className="fill-gray-300" />
      <circle cx="150" cy="140" r="3" className="fill-gray-300" />

      <g transform="translate(30, 60)">
        <circle
          cx="30"
          cy="30"
          r="26"
          className="fill-primary-50 stroke-primary-500 dark:fill-primary-950"
          strokeWidth="6"
        />
        <line
          x1="49"
          y1="49"
          x2="68"
          y2="68"
          className="stroke-primary-500"
          strokeWidth="7"
          strokeLinecap="round"
        />
      </g>

      <g transform="translate(120, 85)">
        <polygon points="20,0 40,11 40,29 20,40 0,29 0,11" className="fill-primary-500" />
        <rect x="17" y="10" width="6" height="14" rx="2" className="fill-white" />
        <circle cx="20" cy="30" r="3" className="fill-white" />
      </g>
    </svg>
  );
}
