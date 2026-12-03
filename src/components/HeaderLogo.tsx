import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import logoSkull from '../assets/logo-skull.png';

const PHONE = '(max-width: 480px)';
const MIN_GAP_TO_TITLE = 8;

const SUPERSAMPLE = 8;
const ascentCache = new Map<string, number>();

/**
 * How far above the baseline the ink of `text` reaches, found by drawing it on a canvas and
 * scanning for the first painted row. (measureText's actualBoundingBoxAscent is rounded to whole
 * pixels in Chrome, which isn't precise enough.)
 */
function inkAscent(font: string, fontSize: number, text: string): number | undefined {
  const key = `${font}|${text}`;
  const cached = ascentCache.get(key);
  if (cached !== undefined) return cached;

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return undefined;
  ctx.font = font;
  const width = Math.ceil(ctx.measureText(text).width) + 4;
  const baseline = Math.ceil(fontSize * 1.5);
  canvas.width = width * SUPERSAMPLE;
  canvas.height = (baseline + 2) * SUPERSAMPLE;
  ctx.scale(SUPERSAMPLE, SUPERSAMPLE);
  ctx.font = font;
  ctx.fillStyle = '#fff';
  ctx.fillText(text, 2, baseline);

  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      if (data[(y * canvas.width + x) * 4 + 3] > 127) {
        const ascent = baseline - y / SUPERSAMPLE;
        ascentCache.set(key, ascent);
        return ascent;
      }
    }
  }
  return undefined;
}

/** The y position (viewport coordinates) where the ink of `text`, set in `el`, starts. */
function inkTop(el: HTMLElement, text: string): number {
  // A zero-height inline-block sits on the text baseline.
  const probe = document.createElement('span');
  probe.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
  el.appendChild(probe);
  const baseline = probe.getBoundingClientRect().bottom;
  probe.remove();

  const style = getComputedStyle(el);
  const font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const ascent = inkAscent(font, parseFloat(style.fontSize), text);
  return ascent === undefined ? el.getBoundingClientRect().top : baseline - ascent;
}

/**
 * The skull next to the title on the main menu. On phones it spans exactly from the top of the
 * DEADBEEF letters to the top of the first setting label ("Question types"), measured from the
 * fonts the device actually uses. The image is cropped tight to the drawing, so its edges are the
 * horn tips and the snout.
 */
export function HeaderLogo() {
  const img = useRef<HTMLImageElement>(null);
  const [style, setStyle] = useState<CSSProperties | undefined>();

  useLayoutEffect(() => {
    const phone = window.matchMedia(PHONE);

    function place() {
      const el = img.current;
      const header = el?.parentElement;
      const title = header?.querySelector<HTMLElement>('.logo');
      const label = document.querySelector<HTMLElement>('main .setting-label');
      if (!el || !header || !title || !label || !phone.matches || !el.naturalWidth) {
        setStyle(undefined);
        return;
      }
      const dpr = window.devicePixelRatio || 1;
      const snap = (v: number) => Math.round(v * dpr) / dpr;
      const box = header.getBoundingClientRect();
      // Only the letters count for the title, not the ♯, which reaches higher.
      const top = snap(inkTop(title, title.firstChild?.textContent ?? 'DEADBEEF') - box.top);
      const bottom = snap(inkTop(label, (label.textContent ?? '').toUpperCase()) - box.top);
      const aspect = el.naturalWidth / el.naturalHeight;
      let height = bottom - top;
      // On very narrow screens, shrink it (keeping the bottom aligned) rather than cover the title.
      const room = box.right - title.getBoundingClientRect().right - MIN_GAP_TO_TITLE;
      if (height * aspect > room) height = snap(room / aspect);
      setStyle({ top: bottom - height, height, width: height * aspect });
    }

    place();
    const image = img.current;
    image?.addEventListener('load', place);
    window.addEventListener('resize', place);
    phone.addEventListener('change', place);
    void document.fonts?.ready.then(place);
    return () => {
      image?.removeEventListener('load', place);
      window.removeEventListener('resize', place);
      phone.removeEventListener('change', place);
    };
  }, []);

  return (
    <img
      ref={img}
      className={style ? 'logo-art logo-art-hanging' : 'logo-art'}
      src={logoSkull}
      alt=""
      style={style}
    />
  );
}
