"use client";
/** Last resort, when even the layout fails. Uses no shared styles or components, since those may be what broke. */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en-IN">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "#fef5d3",
          color: "#172b2a",
          font: "18px/1.55 system-ui, sans-serif",
        }}
      >
        <title>Something went wrong | Avara</title>
        <main style={{ maxWidth: 420, padding: 24 }}>
          <h1 style={{ color: "#014046", fontSize: 34, lineHeight: 1.1, margin: "0 0 12px" }}>We drifted off course</h1>
          <p style={{ margin: "0 0 22px" }}>Something broke on our side. Your trips are safe on this device.</p>
          <button
            type="button"
            onClick={() => retry()}
            style={{
              minHeight: 48,
              padding: "0 22px",
              border: 0,
              borderRadius: 14,
              background: "#ccfb48",
              color: "#014046",
              font: "inherit",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
