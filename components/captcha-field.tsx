'use client';

import { useMemo, useState } from 'react';

const CODE_LENGTH = 6;
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomCode(): string {
  let code = '';
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  }
  return code;
}

/**
 * Human-verification field.
 *
 * The original site pointed at /images/captcha.png, which never existed
 * (404 on every page that used it). This renders an inline SVG "captcha"
 * instead, so the box keeps its exact size (see .captcha-box img in
 * css/style.css) with no external asset.
 *
 * NOTE: this is a visual placeholder — real verification (rate limiting +
 * bot protection) is added with the forms in step 3.
 */
export default function CaptchaField() {
  const [code, setCode] = useState(() => randomCode());

  const svg = useMemo(() => {
    const marks = Array.from({ length: 4 })
      .map((_, i) => `<path d="M${10 + i * 40} 8 L${30 + i * 40} 42" stroke="#bbb" stroke-width="1" fill="none"/>`)
      .join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="50"><rect width="160" height="50" fill="#f4f4f4" stroke="#c9c9c9"/><text x="80" y="34" text-anchor="middle" font-size="24" font-family="Arial, sans-serif" font-weight="bold" fill="#444" letter-spacing="6" transform="rotate(-3 80 25)">${code}</text>${marks}</svg>`;
  }, [code]);

  return (
    <div className="captcha-box">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`}
        alt="Captcha"
      />
      <button
        type="button"
        className="captcha-refresh"
        aria-label="Nouveau code"
        onClick={() => setCode(randomCode())}
      >
        &#8635;
      </button>
    </div>
  );
}
