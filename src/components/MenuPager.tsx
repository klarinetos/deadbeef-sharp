import { useEffect, useRef, useState, type ReactNode } from 'react';

/** Slides to another page. With `forget`, the page being left opens at the top next time. */
export type GoTo = (pageId: string, options?: { forget?: boolean }) => void;

export interface MenuPage {
  id: string;
  label: string;
  /** Gets a function that slides to another page, for buttons such as Settings and Back. */
  content: (goTo: GoTo) => ReactNode;
}

/** How long sideways scrolling has to be still before a slide counts as finished. */
const SETTLE_MS = 150;

/**
 * Full-screen pages side by side, each scrolling up and down on its own, so each keeps its
 * place while you swipe between them. The pages scroll sideways with scroll snapping (the
 * browser only swipes when the finger moves clearly sideways).
 */
export function MenuPager({ pages }: { pages: readonly MenuPage[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  /** A page to reset to the top once the slide away from it has finished. */
  const forget = useRef<number | null>(null);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let settle: ReturnType<typeof setTimeout> | undefined;
    const onScroll = () => {
      const next = Math.min(Math.max(Math.round(el.scrollLeft / el.clientWidth), 0), pages.length - 1);
      setIndex(next);
      clearTimeout(settle);
      settle = setTimeout(() => {
        const left = forget.current;
        if (left !== null && left !== next) {
          (el.children[left] as HTMLElement | undefined)?.scrollTo({ top: 0, behavior: 'instant' });
          forget.current = null;
        }
      }, SETTLE_MS);
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      clearTimeout(settle);
      el.removeEventListener('scroll', onScroll);
    };
  }, [pages.length]);

  const goTo: GoTo = (pageId, options) => {
    const el = track.current;
    const next = pages.findIndex((page) => page.id === pageId);
    if (!el || next < 0) return;
    forget.current = options?.forget ? index : null;
    el.scrollTo({ left: next * el.clientWidth, behavior: 'smooth' });
  };

  return (
    <div className="pager" ref={track}>
      {pages.map((page, i) => (
        <section key={page.id} className="pager-page" aria-label={page.label} inert={i !== index}>
          {page.content(goTo)}
        </section>
      ))}
    </div>
  );
}
