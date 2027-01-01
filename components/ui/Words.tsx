// Keeps hyphenated words such as "per-query" on one line.
export default function Words({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\w+-\w+)/).map((part, i) =>
        i % 2 === 1 ? (
          <span key={i} className="nowrap">
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </>
  );
}
