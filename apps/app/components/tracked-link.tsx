"use client";

export function TrackedLink({
  href,
  username,
  slug,
  kind,
  className,
  children,
}: {
  href: string;
  username: string;
  slug: string;
  kind: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <a
      className={className}
      href={href}
      onClick={() => {
        const body = new Blob([JSON.stringify({ username, slug, kind })], { type: "application/json" });
        navigator.sendBeacon("/api/track", body);
      }}
    >
      {children}
    </a>
  );
}
