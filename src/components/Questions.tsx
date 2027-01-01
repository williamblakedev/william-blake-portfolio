import Link from "next/link";

type Item = { question: string; answer: string; links?: readonly { label: string; href: string; me?: boolean }[] };

/** Questions set large. Picking one opens its answer and closes the last, without any script. */
export function Questions({ items, name, level }: { items: readonly Item[]; name: string; level: 2 | 3 }) {
  const Q = `h${level}` as const;
  return (
    <div>
      {items.map((item, i) => (
        <details key={item.question} name={name} open={i === 0} className="question" data-line="rule">
          <summary>
            <Q className="question-title">{item.question}</Q>
            <span className="question-mark" aria-hidden="true" />
          </summary>
          <div className="pb-9">
            <p className="max-w-[38rem] text-[1.125rem] leading-relaxed text-ink-2">{item.answer}</p>
            {item.links ? (
              <p className="mt-3 flex flex-wrap gap-x-7">
                {item.links.map((link) =>
                  link.href.startsWith("/") ? (
                    <Link key={link.href} href={link.href} className="way">
                      {link.label}
                    </Link>
                  ) : (
                    <a key={link.href} href={link.href} className="way" rel={link.me ? "me" : undefined}>
                      {link.label}
                    </a>
                  ),
                )}
              </p>
            ) : null}
          </div>
        </details>
      ))}
    </div>
  );
}
