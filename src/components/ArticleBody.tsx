import { articleHtml } from '@/lib/articleHtml';

export default function ArticleBody({ body }: { body: string }) {
  return (
    <div
      className="article-body mx-auto max-w-[66ch] pt-10 text-base leading-[1.95] text-ink/85 sm:text-lg"
      dangerouslySetInnerHTML={{ __html: articleHtml(body) }}
    />
  );
}
