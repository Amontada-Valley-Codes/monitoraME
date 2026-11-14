import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { methodologyText } from './methodology';

export const metadata: Metadata = {
  title: 'Metodologia | MonitoraME',
  description: 'Entenda como são organizados os indicadores e identificadas oportunidades compatíveis.',
  robots: { index: true, follow: true },
};

type Section = { number: string; heading: string; body: string; id: string };
const headingPattern = /^## (\d+)\. (.+)$/m;
const introductionSource = methodologyText.slice(0, methodologyText.search(headingPattern));
const sections: Section[] = [...methodologyText.matchAll(/^## (\d+)\. (.+)$/gm)].map((match, index, matches) => {
  const start = match.index! + match[0].length;
  return {
    number: match[1],
    heading: match[2],
    body: methodologyText.slice(start, matches[index + 1]?.index ?? methodologyText.length).trim(),
    id: `secao-${match[1]}`,
  };
});
const introduction = introductionSource.replace(/^# .*\n+/m, '').trim();

function renderInline(text: string): ReactNode[] {
  return text.split(/(\*\*.*?\*\*)/g).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={index} className="font-semibold text-foreground">{part.slice(2, -2)}</strong>;
    }
    if (/^(?:contato|privacidade)@monitorame\.tech$/.test(part)) {
      return <a key={index} href={`mailto:${part}`} className="font-medium text-primary underline underline-offset-4 hover:text-primary/80">{part}</a>;
    }
    if (part === 'Portal Nacional de Contratações Públicas (PNCP)') {
      return <a key={index} href="https://www.gov.br/pncp/pt-br" target="_blank" rel="noreferrer" className="font-medium text-primary underline underline-offset-4 hover:text-primary/80">{part}</a>;
    }
    return <span key={index}>{part}</span>;
  });
}

function renderBody(body: string) {
  const blocks = body.trim().split(/\n\s*\n/);
  return blocks.map((rawBlock, index) => {
    const block = rawBlock.trim();
    if (!block) return null;
    if (block.startsWith('### ')) {
      return <h3 key={index} className="mt-8 mb-3 text-xl font-semibold tracking-tight text-foreground">{renderInline(block.slice(4))}</h3>;
    }
    if (/^\d+\. /m.test(block)) {
      return <ol key={index} className="mb-5 list-decimal space-y-2 pl-6 text-base leading-7 text-muted-foreground marker:text-muted-foreground">{[...block.matchAll(/^\d+\. (.+)$/gm)].map((item, itemIndex) => <li key={itemIndex} className="pl-1">{renderInline(item[1])}</li>)}</ol>;
    }
    if (block.startsWith('- ')) {
      return <ul key={index} className="mb-5 list-disc space-y-2 pl-6 text-base leading-7 text-muted-foreground marker:text-muted-foreground">{[...block.matchAll(/^- (.+)$/gm)].map((item, itemIndex) => <li key={itemIndex} className="pl-1">{renderInline(item[1])}</li>)}</ul>;
    }
    return <p key={index} className="mb-5 text-base leading-7 text-muted-foreground">{renderInline(block.replace(/\n/g, ' '))}</p>;
  });
}

export default function MethodologyPage() {
  return (
    <main className="min-h-screen bg-background px-5 pb-20 pt-6 text-foreground sm:px-8 lg:px-16">
      <nav aria-label="Navegação" className="mx-auto w-full max-w-7xl">
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 text-base text-muted-foreground transition-colors hover:text-primary">
          <ArrowLeft aria-hidden="true" size={18} />Voltar
        </Link>
      </nav>
      <article className="mx-auto mt-10 w-full max-w-220 sm:mt-14">
        <header className="mb-10">
          <p className="mb-2 text-[13px] font-semibold uppercase tracking-[0.16em] text-primary">Metodologia</p>
          <h1 className="text-4xl font-bold tracking-[-0.055em] text-foreground sm:text-5xl lg:text-6xl">Indicadores e matching de editais</h1>
          <div className="mt-8">{renderBody(introduction)}</div>
        </header>
        <nav aria-label="Sumário da metodologia" className="rounded-3xl border border-border bg-card p-5 sm:p-6">
          <h2 className="mb-3 text-sm font-medium uppercase text-foreground">Sumário</h2>
          <ol className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
            {sections.map(({ number, heading, id }) => <li key={id}><a href={`#${id}`} className="text-[15px] leading-6 text-primary underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">{number}. {heading}</a></li>)}
          </ol>
        </nav>
        <div className="mt-14 space-y-12">
          {sections.map(({ number, heading, body, id }) => <section id={id} key={id} className="scroll-mt-6"><h2 className="mb-4 text-2xl font-bold leading-tight tracking-[-0.04em] text-foreground sm:text-3xl">{number}. {heading}</h2><div>{renderBody(body)}</div></section>)}
        </div>
      </article>
    </main>
  );
}