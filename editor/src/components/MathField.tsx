import { createElement, useEffect, useRef } from "react";
import "mathlive";

type MathFieldElement = HTMLElement & { value: string };

type Props = {
  value: string;
  onChange: (latex: string) => void;
  placeholder?: string;
};

/**
 * MathLive の <math-field> Web Component を React でラップ。
 * 数式の GUI 入力（関数電卓スタイル）と LaTeX 出力を提供する。
 */
export function MathField({ value, onChange, placeholder }: Props) {
  const ref = useRef<MathFieldElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (el.value !== value) {
      el.value = value;
    }

    const handleInput = () => {
      onChange(el.value);
    };
    // フォーカス時に数式キーボードを表示（PCでもGUI操作可）。hide はMathLiveに任せる。
    const handleFocus = () => {
      const vk = (
        window as unknown as { mathVirtualKeyboard?: { show?: () => void } }
      ).mathVirtualKeyboard;
      vk?.show?.();
    };
    el.addEventListener("input", handleInput);
    el.addEventListener("focus", handleFocus);
    return () => {
      el.removeEventListener("input", handleInput);
      el.removeEventListener("focus", handleFocus);
    };
  }, [value, onChange]);

  return createElement("math-field", {
    ref,
    placeholder,
    style: {
      display: "block",
      minHeight: "3rem",
      padding: "0.75rem",
      border: "1px solid #d1d5db",
      borderRadius: "0.375rem",
      fontSize: "1.25rem",
      background: "white",
    },
  });
}
