export function HexBackground() {
  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full text-gray-200 dark:text-gray-800"
      aria-hidden="true"
    >
      <defs>
        <pattern id="hex-grid" width="50" height="43.4" patternUnits="userSpaceOnUse">
          <polygon
            points="25,0 50,14.4 50,28.9 25,43.4 0,28.9 0,14.4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#hex-grid)" />
    </svg>
  );
}
