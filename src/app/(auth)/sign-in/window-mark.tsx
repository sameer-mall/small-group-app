export function WindowMark() {
  return (
    <svg aria-hidden="true" width="88" height="96" viewBox="0 0 88 96" className="block">
      <defs>
        <clipPath id="window-mark-arch">
          <path d="M10 92V40a34 34 0 0 1 68 0v52Z" />
        </clipPath>
      </defs>
      <g clipPath="url(#window-mark-arch)">
        <rect width="88" height="96" fill="#b85c33" />
        <rect x="46" width="42" height="42" fill="#e3b45f" />
        <rect y="46" width="42" height="50" fill="#7c8d69" />
        <rect x="46" y="46" width="42" height="50" fill="#dd9a72" />
        <path d="M44 0v96M0 44h88" className="stroke-background" strokeWidth="4" />
      </g>
    </svg>
  );
}
