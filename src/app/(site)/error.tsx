"use client";
export default function SiteError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="grid min-h-[70svh] place-items-center px-5 pt-topbar text-center">
      <div>
        <p className="display text-5xl">Что-то пошло не так</p>
        <p className="mt-3 text-muted">Something went wrong. Please try again.</p>
        <button type="button" onClick={reset} className="btn btn-primary mt-8">↻</button>
      </div>
    </div>
  );
}
