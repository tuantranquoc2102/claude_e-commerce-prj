export interface RichTextConfig {
  html?: string;
  align?: "left" | "center";
}

export default function RichTextSection({
  config,
}: {
  config: RichTextConfig;
}) {
  if (!config.html) return null;
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div
        className={`prose-content max-w-3xl mx-auto text-navy-800 leading-relaxed ${
          config.align === "center" ? "text-center" : ""
        }`}
        dangerouslySetInnerHTML={{ __html: config.html }}
      />
    </section>
  );
}
