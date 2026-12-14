import { ImageResponse } from "next/og";

// Home-screen icon for iOS, which ignores SVG favicons.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#f3f8f7" }}>
        <svg width="150" height="150" viewBox="0 0 64 64">
          <path d="M32 3 57 17.5v29L32 61 7 46.5v-29z" fill="#15803d" stroke="#14532d" strokeWidth="3" strokeLinejoin="round" />
          <path d="M41 23a12.5 12.5 0 1 0 0 18" fill="none" stroke="#fff" strokeWidth="5.5" strokeLinecap="round" />
          <circle cx="43" cy="32" r="3.6" fill="#f59e0b" />
        </svg>
      </div>
    ),
    size,
  );
}
