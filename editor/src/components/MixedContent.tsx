import { Fragment } from "react";
import { Formula } from "./Formula";

type Props = {
  source: string;
};

/**
 * 文章中の `$...$` を KaTeX で数式レンダリングする。
 * 例: "次の $\\sqrt{18}$ を簡単にせよ" → "次の √18 を簡単にせよ"
 */
export function MixedContent({ source }: Props) {
  const parts = source.split(/(\$[^$]+\$)/g);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith("$") && part.endsWith("$") && part.length >= 2) {
          return <Formula key={i} latex={part.slice(1, -1)} />;
        }
        return <Fragment key={i}>{part}</Fragment>;
      })}
    </>
  );
}
