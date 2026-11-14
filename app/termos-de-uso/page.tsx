import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { termsText } from './terms';

export const metadata: Metadata = {
  title: 'Termos de Uso | MonitoraME',
  description:
    'Conheça as regras para acessar e utilizar o MonitoraME.',
  robots: { index: true, follow: true },
};

type PolicySection = {
  number: string;
  heading: string;
  body: string;
  id: string;
};

const headingPattern = /^## (\d+)\. (.+)$/m;
const firstHeadingIndex = termsText.search(headingPattern);
const introductionSource = termsText.slice(0, firstHeadingIndex);
const sections: PolicySection[] = [...termsText.matchAll(/^## (\d+)\. (.+)$/gm)].map(
  (match, index, matches) => {
    const start = match.index! + match[0].length;
    const end = matches[index + 1]?.index ?? termsText.length;
    return {
      number: match[1],
      heading: match[2],
      body: termsText.slice(start, end).trim(),
      id: `secao-${match[1]}`,
    };
  },
);

const updatedDate = introductionSource.match(
  /\*\*Última atualização: (.+)\*\*/,
)?.[1] ?? '';
const introduction = introductionSource
  .replace(/^# .*\n+/m, '')
  .replace(/^\*\*Última atualização: .*\*\*\n*/m, '')
  .trim();

function renderInline(text: string): ReactNode[] {
  return text.split(/(\*\*.*?\*\*)/g).map((part, index) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <strong key={index} className="font-semibold text-foreground">
        {part.slice(2, -2)}
      </strong>
    ) : part === '[Política de Privacidade](/politica-de-privacidade)' ? (
      <Link key={index} href="/politica-de-privacidade" className="font-medium text-sky-700 underline underline-offset-4 hover:text-sky-900">
        Política de Privacidade
      </Link>
    ) : part === 'contato@monitorame.tech' || part === 'privacidade@monitorame.tech' ? (
      <a
        key={index}
        href={`mailto:${part}`}
        className="font-medium text-sky-700 underline underline-offset-4 hover:text-sky-900"
      >
        {part}
      </a>
    ) : part === 'Portal Nacional de Contratações Públicas (PNCP)' ? (
      <a
        key={index}
        href="https://www.gov.br/pncp/pt-br"
        target="_blank"
        rel="noreferrer"
        className="font-medium text-sky-700 underline underline-offset-4 hover:text-sky-900"
      >
        {part}
      </a>
    ) : (
      <span key={index}>{part}</span>
    ),
  );
}

function renderBody(body: string) {
  const blocks = body.trim().split(/\n\s*\n/);
  const elements: ReactNode[] = [];

  for (let index = 0; index < blocks.length; index += 1) {
    const block = blocks[index].trim();
    if (!block) continue;

    if (block.startsWith('### ')) {
      elements.push(
        <h3
          key={`h3-${index}`}
          className="mt-8 mb-3 text-xl font-semibold tracking-tight text-foreground"
        >
          {renderInline(block.slice(4))}
        </h3>,
      );
      continue;
    }

    if (block.startsWith('- ')) {
      const items = [...block.matchAll(/^- (.+)$/gm)];
      elements.push(
        <ul
          key={`list-${index}`}
          className="mb-5 list-disc space-y-2 pl-6 text-base leading-7 text-slate-600 marker:text-slate-400"
        >
          {items.map((item, itemIndex) => (
            <li key={itemIndex} className="pl-1">
              {renderInline(item[1])}
            </li>
          ))}
        </ul>,
      );
      continue;
    }

    elements.push(
      <p key={`p-${index}`} className="mb-5 text-base leading-7 text-slate-600">
        {renderInline(block.replace(/\n/g, ' '))}
      </p>,
    );
  }

  return elements;
}

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-background px-5 pb-20 pt-6 text-foreground sm:px-8 lg:px-16">
      <nav aria-label="Navegação" className="mx-auto w-full max-w-7xl">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-2 text-base text-slate-600 transition-colors hover:text-sky-700"
        >
          <ArrowLeft aria-hidden="true" size={18} />
          Voltar
        </Link>
      </nav>

      <article className="mx-auto mt-10 w-full max-w-220 sm:mt-14">
        <header className="mb-10">
          <p className="mb-2 text-[13px] font-semibold uppercase tracking-[0.16em] text-sky-700">
            Legal
          </p>
          <h1 className="text-4xl font-bold tracking-[-0.055em] text-foreground sm:text-5xl lg:text-6xl">
            Termos de Uso
          </h1>
          <p className="mt-4 mb-8 text-base text-slate-500">
            Última atualização: {updatedDate}
          </p>
          <div>{renderBody(introduction)}</div>
        </header>

        <nav
          aria-label="Sumário dos termos de uso"
          className="rounded-3xl border border-border bg-card p-5 sm:p-6"
        >
          <h2 className="mb-3 text-sm font-medium uppercase text-foreground">
            Sumário
          </h2>
          <ol className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
            {sections.map(({ number, heading, id }) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  className="text-[15px] leading-6 text-primary underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
                >
                  {number}. {heading}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="mt-14 space-y-12">
          {sections.map(({ number, heading, body, id }) => (
            <section id={id} key={id} className="scroll-mt-6">
              <h2 className="mb-4 text-2xl font-bold leading-tight tracking-[-0.04em] text-foreground sm:text-3xl">
                {number}. {heading}
              </h2>
              <div>{renderBody(body)}</div>
            </section>
          ))}
        </div>
      </article>
    </main>
  );
}
