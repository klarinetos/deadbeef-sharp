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

  // The phone's back button (and the browser's) goes from another page back to the first one.
  // Leaving the first page adds a history entry; back pops it, which slides home like the Back
  // button does. The Android app's back button walks the page's history like a browser.
  const indexRef = useRef(index);
  indexRef.current = index;
  useEffect(() => {
    const onMenuPage = (history.state as { menuPage?: string } | null)?.menuPage;
    if (index > 0 && !onMenuPage) history.pushState({ menuPage: pages[index]!.id }, '');
    // Back home by swiping or tapping: drop the entry, so back then leaves the menu as usual.
    if (index === 0 && onMenuPage) history.back();
    // Only when the page changes; `pages` is rebuilt on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);
  useEffect(() => {
    const onPop = () => {
      const el = track.current;
      if (!el || indexRef.current === 0) return;
      forget.current = indexRef.current;
      el.scrollTo({ left: 0, behavior: 'smooth' });
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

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
