import { useCallback, useEffect, useRef, useState } from 'react';

const MATRIX_CHARS = '0123456789#$%&*+<>?!@/{}[]01';
const TARGET_WORD = 'numbers';
const TARGET_LETTERS = TARGET_WORD.split('');

function randomMatrixChar(): string {
  return MATRIX_CHARS[Math.floor(Math.random() * MATRIX_CHARS.length)];
}

interface CharState {
  char: string;
  scrambling: boolean;
}

export function MatrixNumbersWord() {
  const [chars, setChars] = useState<CharState[]>(() =>
    TARGET_LETTERS.map((char) => ({ char, scrambling: false }))
  );
  const timersRef = useRef<number[]>([]);
  const intervalsRef = useRef<number[]>([]);

  const clearAll = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    intervalsRef.current.forEach((id) => window.clearInterval(id));
    timersRef.current = [];
    intervalsRef.current = [];
  }, []);

  const restore = useCallback(() => {
    clearAll();
    setChars(TARGET_LETTERS.map((char) => ({ char, scrambling: false })));
  }, [clearAll]);

  const startScramble = useCallback(() => {
    clearAll();

    // Immediately flip every letter into an independent random digit/symbol
    setChars(
      TARGET_LETTERS.map(() => ({
        char: randomMatrixChar(),
        scrambling: true,
      }))
    );

    TARGET_LETTERS.forEach((originalChar, index) => {
      // Independent fast tick speed per letter (30ms–55ms)
      const speed = 30 + Math.floor(Math.random() * 25);
      // Staggered independent reveal back to the original letter (320ms–900ms)
      const revealAfter = 320 + index * 75 + Math.floor(Math.random() * 140);

      const intervalId = window.setInterval(() => {
        setChars((prev) =>
          prev.map((item, i) =>
            i === index ? { char: randomMatrixChar(), scrambling: true } : item
          )
        );
      }, speed);
      intervalsRef.current.push(intervalId);

      const timeoutId = window.setTimeout(() => {
        window.clearInterval(intervalId);
        setChars((prev) =>
          prev.map((item, i) =>
            i === index ? { char: originalChar, scrambling: false } : item
          )
        );
      }, revealAfter);
      timersRef.current.push(timeoutId);
    });
  }, [clearAll]);

  useEffect(() => {
    return () => clearAll();
  }, [clearAll]);

  return (
    <span
      aria-label={TARGET_WORD}
      onMouseEnter={startScramble}
      onMouseLeave={restore}
      className="inline-block cursor-pointer select-none"
    >
      {chars.map((item, index) => (
        <span
          key={index}
          aria-hidden="true"
          className="inline-grid align-baseline"
          style={{ justifyItems: 'center' }}
        >
          {/* Invisible anchor keeps each letter slot exact so nothing jumps */}
          <span className="col-start-1 row-start-1 invisible pointer-events-none">
            {TARGET_LETTERS[index]}
          </span>
          <span
            className="col-start-1 row-start-1"
            style={
              item.scrambling
                ? {
                    fontFamily: 'var(--font-mono)',
                    color: '#00c83b',
                    textShadow: '0 0 12px rgba(0, 230, 64, 0.55), 0 0 2px rgba(0, 160, 48, 0.45)',
                    fontSize: '0.9em',
                    lineHeight: 'inherit',
                  }
                : undefined
            }
          >
            {item.char}
          </span>
        </span>
      ))}
    </span>
  );
}
