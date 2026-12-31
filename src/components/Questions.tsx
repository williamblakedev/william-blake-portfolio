type Item = { question: string; answer: string; links?: readonly { label: string; href: string; me?: boolean }[] };

/** Questions set large. Picking one opens its answer and closes the last, without any script. */
export function Questions({ items, name, level, home = false }: { items: readonly Item[]; name: string; level: 2 | 3; home?: boolean }) {
  const Q = `h${level}` as const;
  return (
    <div>
      {items.map((item, i) => (
        <details key={item.question} name={name} open={i === 0} className={`question ${home ? "rise" : ""}`} data-line={home ? undefined : "rule"}>
          <summary>
            <Q className="question-title">{item.question}</Q>
            <span className="question-mark" aria-hidden="true" />
          </summary>
          <div className="pb-9">
            <p className="max-w-[38rem] text-[1.125rem] leading-relaxed text-ink-2">{item.answer}</p>
            {item.links ? (
              <p className="mt-4 flex gap-6 text-base">
                {item.links.map((link) => (
                  <a key={link.href} href={link.href} className="link" rel={link.me ? "me" : undefined}>
                    {link.label}
                  </a>
                ))}
              </p>
            ) : null}
          </div>
        </details>
      ))}
    </div>
  );
}
