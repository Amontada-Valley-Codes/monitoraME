'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, CircleHelp, Mail, Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { OpportunityPage, OpportunityPageContent } from '@/features/opportunities/components/opportunity-ui';

const helpTopics = [
  {
    title: 'Conta e acesso',
    questions: [
      ['Preciso de uma conta para usar a plataforma?', 'Algumas informações são públicas. Recursos vinculados à empresa, como alertas e acompanhamento, podem exigir uma conta e um plano compatível.'],
      ['Como atualizo os dados da minha empresa?', 'Acesse Perfil da empresa no menu lateral. Dados oficiais incorretos devem ser corrigidos primeiro junto ao órgão responsável pela fonte.'],
    ],
  },
  {
    title: 'Editais e oportunidades',
    questions: [
      ['O MonitoraME é um portal oficial de licitações?', 'Não. A plataforma organiza informações para ajudar na descoberta e no acompanhamento. Consulte o edital e confirme prazos e condições na fonte oficial.'],
      ['Posso enviar uma proposta pelo MonitoraME?', 'Não. A plataforma não recebe nem envia propostas. A participação deve ocorrer no sistema ou canal oficial informado no edital.'],
      ['Como encontro oportunidades para minha empresa?', 'Use a busca por objeto, CNAE, órgão ou município. A compatibilidade ajuda a localizar oportunidades; confira os requisitos e a elegibilidade diretamente no edital.'],
    ],
  },
  {
    title: 'Dados e indicadores',
    questions: [
      ['De onde vêm os dados?', 'As fontes incluem PNCP para contratações, TCE-CE para despesas, Receita Federal para informações cadastrais e IBGE para referências territoriais.'],
      ['Por que os dados podem diferir de outros portais?', 'Período, filtros, critérios e momento da sincronização podem variar. Confira a origem e a data de atualização e valide informações na fonte oficial.'],
    ],
  },
];

export default function OpportunityHelpCenter() {
  const [query, setQuery] = useState('');
  const filteredTopics = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('pt-BR');
    if (!normalizedQuery) return helpTopics;
    return helpTopics.map((topic) => ({
      ...topic,
      questions: topic.questions.filter(([question, answer]) => `${question} ${answer}`.toLocaleLowerCase('pt-BR').includes(normalizedQuery)),
    })).filter((topic) => topic.questions.length > 0);
  }, [query]);

  return (
    <OpportunityPage className="bg-muted/20 px-4 py-8 sm:px-6 sm:py-10">
      <OpportunityPageContent className="w-full sm:px-10">
        <header className="mb-8">
          <Badge variant="secondary" className="mb-3 gap-1.5"><CircleHelp className="size-3.5" />Central de ajuda</Badge>
          <h1 className="sm:text-3xl font-semibold tracking-tight">Como podemos ajudar?</h1>
          <p className="mt-2 hidden sm:block max-w-2xl text-sm leading-relaxed text-muted-foreground">Encontre respostas sobre sua conta, oportunidades e os dados apresentados no MonitoraME.</p>
          <div className="relative mt-5 max-w-2xl">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input aria-label="Pesquisar perguntas frequentes" placeholder="Pesquise uma dúvida" className="h-11 bg-background pl-9" value={query} onChange={(event) => setQuery(event.target.value)} />
          </div>
        </header>

        <div className="space-y-7">
          {filteredTopics.map((topic) => (
            <section key={topic.title} aria-labelledby={`help-${topic.title}`}>
              <h2 id={`help-${topic.title}`} className="mb-3 text-lg font-semibold">{topic.title}</h2>
              <div className="space-y-2">
                {topic.questions.map(([question, answer]) => (
                  <Card key={question} className="gap-0 overflow-hidden bg-background p-0 shadow-none">
                    <details className="group px-4 sm:px-5">
                      <summary className="cursor-pointer list-none py-4 pr-8 text-sm font-medium marker:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
                        {question}
                        <span aria-hidden="true" className="float-right -mr-6 text-muted-foreground transition-transform group-open:rotate-45">+</span>
                      </summary>
                      <p className="max-w-3xl pb-4 text-sm leading-relaxed text-muted-foreground">{answer}</p>
                    </details>
                  </Card>
                ))}
              </div>
            </section>
          ))}
          {filteredTopics.length === 0 && <p role="status" className="rounded-lg border bg-background p-6 text-sm text-muted-foreground">Nenhuma pergunta encontrada. Tente outros termos ou entre em contato com a equipe.</p>}
        </div>

        <Card className="mt-10 flex flex-col gap-4 border-primary/15 bg-primary/[0.04] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold">Ainda precisa de ajuda?</h2>
            <p className="mt-1 text-sm text-muted-foreground">Fale com a equipe pelos canais de atendimento disponíveis.</p>
          </div>
          <Button asChild variant="outline" className="shrink-0">
            <Link href="/#contato"><Mail />Ir para contato<ArrowUpRight /></Link>
          </Button>
        </Card>
      </OpportunityPageContent>
    </OpportunityPage>
  );
}
