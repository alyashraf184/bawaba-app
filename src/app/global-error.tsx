"use client";

/**
 * Last resort, when even the root layout fails. It replaces the whole page,
 * so it has no translations, fonts or styles: plain bilingual text only.
 */
export default function GlobalError({
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <html lang="ar" dir="rtl">
      <body style={{ fontFamily: "system-ui, sans-serif", padding: "2rem", lineHeight: 1.6 }}>
        <title>Error | خطأ</title>
        <h1>حدث خطأ</h1>
        <p lang="en" dir="ltr">
          Something went wrong.
        </p>
        <button type="button" onClick={() => retry()} style={{ padding: "0.5rem 1rem" }}>
          حاول مرة أخرى · Try again
        </button>
      </body>
    </html>
  );
}
