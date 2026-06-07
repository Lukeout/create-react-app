import { useEffect, useState, type ReactNode } from "react";

// A deliberately tiny hash router — no dependency, no build config. Routes are
// just `#/path`. Enough for a handful of pages.

export function useHashRoute(): string {
  const [path, setPath] = useState(() => currentPath());
  useEffect(() => {
    const onChange = () => setPath(currentPath());
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return path;
}

function currentPath(): string {
  const hash = window.location.hash.replace(/^#/, "");
  return hash === "" ? "/" : hash;
}

export function navigate(path: string) {
  window.location.hash = path;
}

export function Link({
  to,
  className,
  children,
  onClick,
}: {
  to: string;
  className?: string;
  children: ReactNode;
  onClick?: () => void;
}) {
  return (
    <a
      href={`#${to}`}
      className={className}
      onClick={() => onClick?.()}
    >
      {children}
    </a>
  );
}
