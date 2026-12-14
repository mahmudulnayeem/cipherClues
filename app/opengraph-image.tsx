import { ImageResponse } from "next/og";

// 1200x630 is the size Facebook, LinkedIn, WhatsApp, Slack, Discord, iMessage and X all accept.
export const alt = "Cipher Clues — solve the clues, crack the number code, reveal the hidden message";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const HEX = "M50 2 96 27v56L50 108 4 83V27z";
const TILES: [letter: string, number: number, solved: boolean][] = [
  ["C", 4, true],
  ["I", 7, true],
  ["", 2, false],
  ["H", 9, true],
  ["E", 5, true],
  ["", 3, false],
];

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #ffffff 0%, #f3f8f7 55%, #ccfbf1 100%)",
          color: "#123b38",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          <svg width="120" height="120" viewBox="0 0 64 64">
            <path d="M32 3 57 17.5v29L32 61 7 46.5v-29z" fill="#15803d" stroke="#14532d" strokeWidth="3" strokeLinejoin="round" />
            <path d="M41 23a12.5 12.5 0 1 0 0 18" fill="none" stroke="#fff" strokeWidth="5.5" strokeLinecap="round" />
            <circle cx="43" cy="32" r="3.6" fill="#f59e0b" />
          </svg>
          <div style={{ display: "flex", fontSize: 104, fontWeight: 700, letterSpacing: -3 }}>Cipher Clues</div>
        </div>
        <div style={{ display: "flex", marginTop: 18, fontSize: 36, color: "#55706b" }}>
          Solve the clues. Crack the number code. Reveal the message.
        </div>
        <div style={{ display: "flex", gap: 14, marginTop: 56 }}>
          {TILES.map(([letter, number, solved]) => (
            <div key={number} style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
              <div style={{ display: "flex", position: "relative", width: 110, height: 121 }}>
                <svg width="110" height="121" viewBox="0 0 100 110">
                  <path d={HEX} fill={solved ? "#15803d" : "#ffffff"} stroke={solved ? "#14532d" : letter ? "#cfe0dc" : "#b45309"} strokeWidth="4" strokeLinejoin="round" />
                </svg>
                <div
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: 110,
                    height: 121,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 60,
                    fontWeight: 700,
                    color: solved ? "#ffffff" : "#b45309",
                  }}
                >
                  {letter || "?"}
                </div>
              </div>
              <div style={{ display: "flex", marginTop: 6, fontSize: 30, color: "#55706b" }}>{number}</div>
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
