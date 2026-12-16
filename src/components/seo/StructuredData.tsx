/** schema.org structured data for search engines: one <script type="application/ld+json"> per item (src/lib/seo.ts). */
export function StructuredData({ items }: { items: Record<string, unknown>[] }) {
  return (
    <>
      {items.map((item, i) => (
        <script
          key={i}
          type="application/ld+json"
          // "<" is escaped so no text in the data can close the script element
          dangerouslySetInnerHTML={{ __html: JSON.stringify(item).replace(/</g, "\\u003c") }}
        />
      ))}
    </>
  );
}
