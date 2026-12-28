import type { ReactNode } from "react";

export function LegalLayout(props: { title: string; children: ReactNode }) {
  return (
    <main
      style={{
        maxWidth: 760,
        margin: "0 auto",
        padding: "48px 20px 80px",
        fontFamily: "Georgia, serif",
        lineHeight: 1.6,
        color: "#1b1b1b",
      }}
    >
      <p>
        <a href="/">NativeReel</a>
        {" · "}
        <a href="/legal/privacy">Privacy</a>
        {" · "}
        <a href="/legal/terms">Terms</a>
        {" · "}
        <a href="/support">Support</a>
      </p>
      <h1>{props.title}</h1>
      {props.children}
    </main>
  );
}
