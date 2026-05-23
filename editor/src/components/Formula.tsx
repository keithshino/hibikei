import { useEffect, useRef } from "react";
import katex from "katex";

type Props = {
  latex: string;
  displayMode?: boolean;
  className?: string;
};

export function Formula({ latex, displayMode = false, className }: Props) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    try {
      katex.render(latex, ref.current, {
        displayMode,
        throwOnError: false,
        output: "html",
      });
    } catch {
      if (ref.current) ref.current.textContent = latex;
    }
  }, [latex, displayMode]);

  return <span ref={ref} className={className} />;
}
