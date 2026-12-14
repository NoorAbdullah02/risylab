import React, { createContext, useContext, useEffect, useState } from 'react';

type RouterValue = { path: string; navigate: (to: string) => void };
const RouterContext = createContext<RouterValue>({ path: '/', navigate: () => {} });

export function useRouter() {
  return useContext(RouterContext);
}

export function navigate(to: string) {
  if (to === `${window.location.pathname}${window.location.search}`) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  window.history.pushState({}, '', to);
  window.dispatchEvent(new Event('risylab:navigate'));
  window.scrollTo({ top: 0, behavior: 'auto' });
}

export const Link: React.FC<React.AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }> = ({ to, children, onClick, ...rest }) => (
  <a
    href={to}
    onClick={(event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
      event.preventDefault();
      onClick?.(event);
      navigate(to);
    }}
    {...rest}
  >
    {children}
  </a>
);

export function matches(pattern: string, path: string): Record<string, string> | null {
  const patternParts = pattern.split('/').filter(Boolean);
  const pathParts = path.split('/').filter(Boolean);
  if (patternParts.length !== pathParts.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < patternParts.length; i += 1) {
    const part = patternParts[i];
    if (part.startsWith(':')) params[part.slice(1)] = decodeURIComponent(pathParts[i]);
    else if (part !== pathParts[i]) return null;
  }
  return params;
}

export const RouterProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [path, setPath] = useState(() => window.location.pathname);

  useEffect(() => {
    const update = () => setPath(window.location.pathname);
    window.addEventListener('popstate', update);
    window.addEventListener('risylab:navigate', update);
    return () => {
      window.removeEventListener('popstate', update);
      window.removeEventListener('risylab:navigate', update);
    };
  }, []);

  return <RouterContext.Provider value={{ path, navigate }}>{children}</RouterContext.Provider>;
};
