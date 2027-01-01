import { ReactNode, useEffect } from "react";
import { useLocation } from "react-router-dom";

/** Scrolls to top on route change and fades each page in smoothly. */
const PageTransition = ({ children }: { children: ReactNode }) => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname]);

  return (
    <div key={pathname} className="animate-page-in">
      {children}
    </div>
  );
};

export default PageTransition;