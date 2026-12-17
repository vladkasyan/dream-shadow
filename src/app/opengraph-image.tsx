import { ImageResponse } from "next/og";

export const alt = "Dream Shadow — голосовий щоденник снів";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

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
          backgroundColor: "#09090B",
          backgroundImage:
            "radial-gradient(circle at 22% 20%, rgba(129, 140, 248, 0.16) 0%, rgba(9, 9, 11, 0) 55%), radial-gradient(circle at 82% 82%, rgba(245, 158, 11, 0.08) 0%, rgba(9, 9, 11, 0) 50%)",
          color: "#F4F4F5",
          fontFamily: "sans-serif",
          padding: "64px",
          textAlign: "center",
        }}
      >
        <div
          style={{
            width: "96px",
            height: "96px",
            borderRadius: "9999px",
            backgroundColor: "#18181B",
            border: "1px solid #27272A",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: "28px",
            boxShadow: "0 0 48px rgba(129, 140, 248, 0.22)",
          }}
        >
          <svg
            width="44"
            height="44"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#818CF8"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
          </svg>
        </div>

        <div
          style={{
            fontSize: "58px",
            fontWeight: 700,
            letterSpacing: "-0.03em",
            color: "#FFFFFF",
            marginBottom: "18px",
          }}
        >
          Dream Shadow
        </div>

        <div
          style={{
            fontSize: "28px",
            fontWeight: 400,
            color: "#D4D4D8",
            maxWidth: "840px",
            lineHeight: 1.4,
          }}
        >
          Надиктуй сон голосом, поки пам’ятаєш. Розбір за 15 секунд.
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
