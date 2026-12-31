"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="auth">
      <div className="notice error" role="alert">
        The app couldn&apos;t reach its storage or is missing configuration. Please try again shortly.
      </div>
      <button className="button" onClick={reset}>Try again</button>
    </main>
  );
}
