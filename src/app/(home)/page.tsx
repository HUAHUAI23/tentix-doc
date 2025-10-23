import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="flex flex-1 flex-col justify-center text-center">
      <h1 className="mb-4 text-2xl font-bold">欢迎使用 Tentix</h1>
      <p className="text-fd-muted-foreground mb-4">
        Tentix 是一个 AI 原生的客户服务平台，提供 10 倍加速的问题解决能力。
      </p>
      <div className="flex gap-4 justify-center">
        <Link
          href="/zh/docs"
          className="text-fd-foreground font-semibold underline"
        >
          📚 中文文档
        </Link>
        <Link
          href="/en/docs"
          className="text-fd-foreground font-semibold underline"
        >
          📖 English Docs
        </Link>
      </div>
    </main>
  );
}
