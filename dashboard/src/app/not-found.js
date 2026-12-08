import Link from "next/link";

export const metadata = {
  title: "Page Not Found",
};

export default function NotFound() {
  return (
    <main style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "var(--spacing-md)" }}>
      <h1 style={{ fontSize: "var(--font-display-size)", color: "var(--color-deep-navy)" }}>404</h1>
      <p style={{ color: "var(--color-on-surface-variant)" }}>The page you&apos;re looking for doesn&apos;t exist.</p>
      <Link href="/" style={{ color: "var(--color-primary-blue)" }}>← Back to Home</Link>
    </main>
  );
}
