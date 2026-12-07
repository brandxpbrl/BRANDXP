import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ORA — A living place taking shape",
  description:
    "A living, participatory place taking shape with the land and people of Pātaua North, Aotearoa New Zealand.",
  alternates: { canonical: "https://www.riovibestransfer.com/Ora" },
};

export default function OraPage() {
  return (
    <main
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        width: "100vw",
        height: "100dvh",
        background: "#071b1c",
      }}
    >
      <iframe
        title="ORA — a living place taking shape"
        src="https://ora-web-two.vercel.app/"
        allow="fullscreen"
        style={{ display: "block", width: "100%", height: "100%", border: 0 }}
      />
    </main>
  );
}
