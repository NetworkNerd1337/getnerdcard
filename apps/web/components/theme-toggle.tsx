"use client";

export function ThemeToggle({ className = "" }: { className?: string }) {
  return (
    <button
      type="button"
      className={`btn btn-ghost px-3 text-sm ${className}`}
      onClick={() => {
        const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
        document.documentElement.dataset.theme = next;
        localStorage.setItem("nc-theme", next);
      }}
    >
      Theme
    </button>
  );
}
