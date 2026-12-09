import { useEffect, useLayoutEffect, useRef, useState } from 'react';

// Port of ObscurableText from DashboardScreen.kt. When isObscured flips, characters are swapped one
// at a time in a shuffled order (30 ms each) between the real text and '*'. Separators are kept, the
// width never shrinks below the widest rendering seen for the current text, and the layout is LTR.
const OBSCURE_CHAR = '*';
const CHAR_DELAY_MS = 30;
const PRESERVED_CHARS = new Set(['.', ' ', '-', ':']);

function obscure(text) {
  return Array.from(text, (ch) => (PRESERVED_CHARS.has(ch) ? ch : OBSCURE_CHAR)).join('');
}

function shuffled(values) {
  const result = values.slice();
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export default function ObscurableText({ targetText, highlightText, isObscured, className = '', highlightClassName = '' }) {
  const [displayText, setDisplayText] = useState(() => (isObscured ? obscure(targetText) : targetText));
  const [fixedWidth, setFixedWidth] = useState(0);
  const displayRef = useRef(displayText);
  const measuredTextRef = useRef(targetText);
  const textRef = useRef(null);

  useEffect(() => {
    const target = Array.from(targetText);
    let current = Array.from(displayRef.current);
    if (current.length !== target.length) {
      current = Array.from(isObscured ? obscure(targetText) : targetText);
      displayRef.current = current.join('');
      setDisplayText(displayRef.current);
    }

    const order = shuffled(target.map((_, index) => index).filter((index) => !PRESERVED_CHARS.has(target[index])));
    let cursor = 0;
    let timer = null;
    const step = () => {
      while (cursor < order.length) {
        const index = order[cursor];
        cursor += 1;
        const next = isObscured ? OBSCURE_CHAR : target[index];
        if (current[index] === next) continue;
        timer = setTimeout(() => {
          current[index] = next;
          displayRef.current = current.join('');
          setDisplayText(displayRef.current);
          step();
        }, CHAR_DELAY_MS);
        return;
      }
    };
    step();
    return () => clearTimeout(timer);
  }, [isObscured, targetText]);

  useLayoutEffect(() => {
    const width = textRef.current?.offsetWidth ?? 0;
    if (measuredTextRef.current !== targetText) {
      measuredTextRef.current = targetText;
      setFixedWidth(width);
    } else if (width > fixedWidth) {
      setFixedWidth(width);
    }
  }, [displayText, targetText, fixedWidth]);

  const start = highlightText ? targetText.indexOf(highlightText) : -1;
  const chars = Array.from(displayText);
  let content = displayText;
  if (start >= 0) {
    const end = start + Array.from(highlightText).length;
    content = (
      <>
        {chars.slice(0, start).join('')}
        <span className={highlightClassName}>{chars.slice(start, end).join('')}</span>
        {chars.slice(end).join('')}
      </>
    );
  }

  return (
    <span className={'pn-obscurable ' + className} dir="ltr" style={{ minWidth: fixedWidth || undefined }}>
      <span ref={textRef} className="pn-obscurable__text">{content}</span>
    </span>
  );
}
