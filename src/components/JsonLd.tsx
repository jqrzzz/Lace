// Even a string inside JSON can close a script element in the HTML parser.
// Treat catalog, journal and submission data as untrusted text.
export default function JsonLd({ data }: { data: unknown }) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
