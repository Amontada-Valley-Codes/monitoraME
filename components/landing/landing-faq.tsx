'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { gsap } from '@/lib/gsap-scroll-trigger';
import { Button } from '@/components/ui/button';

const faqGroups = [
  {
    id: 'gerais',
    label: 'Dúvidas gerais',
    questions: [
      {
        question: 'O que é o MonitoraME?',
        answer:
          'O MonitoraME transforma dados públicos de compras governamentais em informações para ajudar micro e pequenas empresas a encontrar oportunidades e acompanhar sua participação nas compras públicas. A plataforma também oferece análises para apoiar a leitura de gastos e resultados por município e território.',
      },
      {
        question: 'Para quem o MonitoraME foi desenvolvido?',
        answer:
          'A plataforma atende empresas, especialmente MEIs, microempresas e empresas de pequeno porte, que buscam oportunidades de contratação pública. Também oferece recursos de análise para gestores públicos e equipes que acompanham compras e despesas.',
      },
      {
        question: 'O MonitoraME é um portal oficial ou envia propostas?',
        answer:
          'Não. O MonitoraME é uma plataforma independente de monitoramento e análise. Ele não substitui o PNCP nem os portais oficiais, não recebe propostas e não participa do processo de contratação. Consulte o edital e use o canal oficial indicado pelo órgão para confirmar as regras e participar.',
      },
      {
        question: 'Quais fontes de dados são usadas?',
        answer:
          'As principais fontes incluem o PNCP, para informações sobre contratações e oportunidades; o TCE-CE, para dados de despesas públicas; a Receita Federal, para informações cadastrais de empresas; e o IBGE, para referências territoriais. Os dados são organizados e relacionados para facilitar a consulta.',
      },
      {
        question: 'Com que frequência os dados são atualizados?',
        answer:
          'A atualização depende da publicação pela fonte oficial e da sincronização pelo MonitoraME. Pode haver um intervalo entre a divulgação de uma informação e sua exibição na plataforma. Confira a data de atualização indicada e valide prazos e condições nos canais oficiais.',
      },
      {
        question: 'O MonitoraME garante que uma oportunidade é adequada para minha empresa?',
        answer:
          'Não. Os recursos de busca e compatibilidade ajudam a localizar oportunidades que podem interessar à empresa. A análise de requisitos, documentos, prazos e elegibilidade é responsabilidade da empresa e deve ser feita com base no edital e nas informações oficiais.',
      },
    ],
  },
  {
    id: 'conta-seguranca',
    label: 'Conta e segurança',
    questions: [
      {
        question: 'Preciso de uma conta para usar a plataforma?',
        answer:
          'Algumas informações podem ser consultadas publicamente. Para usar recursos vinculados à empresa, como buscas salvas, alertas e acompanhamento de oportunidades, pode ser necessário criar uma conta e, conforme o recurso, ter uma assinatura ativa.',
      },
      {
        question: 'Como funciona o cadastro da empresa?',
        answer:
          'O responsável cria ou vincula o perfil da empresa e informa os dados necessários para configurar os recursos da plataforma. O cartão CNPJ pode ser solicitado como documento de comprovação e verificação cadastral. A assinatura e o acesso aos recursos dependem do plano contratado.',
      },
      {
        question: 'Por que o MonitoraME solicita o cartão CNPJ?',
        answer:
          'O cartão CNPJ pode ser usado para conferir se os dados da empresa correspondem ao cadastro associado à conta. A administração também pode analisar divergências e, quando necessário, revogar o acesso conforme as regras da plataforma.',
      },
      {
        question: 'Quem pode acessar as informações da minha empresa?',
        answer:
          'O acesso depende do perfil da conta e das permissões disponíveis. Em um workspace, os recursos de colaboração e os dados compartilhados dependem das permissões atribuídas aos usuários. Somente pessoas autorizadas devem ter acesso às informações restritas.',
      },
      {
        question: 'Como meus dados pessoais e a privacidade da empresa são tratados?',
        answer:
          'O MonitoraME deve tratar dados pessoais e informações empresariais conforme sua finalidade de uso e as regras de proteção de dados aplicáveis. Dados públicos de empresas não tornam públicos os dados pessoais de seus representantes ou usuários. A exibição de informações depende das permissões e dos controles da plataforma.',
      },
      {
        question: 'Como corrigir um dado cadastral que aparece incorreto?',
        answer:
          'Se o dado estiver incorreto na fonte oficial, solicite a correção ao órgão responsável por essa base. O MonitoraME organiza e sincroniza as informações disponíveis, mas não altera os registros oficiais de origem. Se o erro estiver no perfil da plataforma, use o canal de suporte disponível.',
      },
    ],
  },
  {
    id: 'oportunidades',
    label: 'Oportunidades e acompanhamento',
    questions: [
      {
        question: 'Como encontro oportunidades relacionadas ao meu negócio?',
        answer:
          'O MonitoraME pode relacionar oportunidades ao porte, aos CNAEs e às regiões de interesse informados no perfil da empresa. A plataforma também pode apresentar o motivo da compatibilidade para ajudar você a avaliar o resultado.',
      },
      {
        question: 'Como devo interpretar a compatibilidade de uma oportunidade?',
        answer:
          'A compatibilidade é um recurso de apoio à busca. Ela indica que determinados dados da oportunidade podem corresponder ao perfil da empresa, mas não confirma que a empresa está habilitada a participar. Verifique todos os requisitos e critérios no edital.',
      },
      {
        question: 'Posso enviar uma proposta pelo MonitoraME?',
        answer:
          'Não. O MonitoraME não recebe nem envia propostas. A participação deve ser realizada no sistema ou canal oficial indicado no edital.',
      },
      {
        question: 'Posso salvar oportunidades e receber alertas?',
        answer:
          'Recursos como buscas salvas, alertas, calendário e carteira de oportunidades podem estar disponíveis conforme o plano e o nível de acesso da conta. Quando habilitados, eles ajudam a acompanhar novas oportunidades, mudanças e prazos.',
      },
      {
        question: 'O que posso acompanhar depois de encontrar uma oportunidade?',
        answer:
          'A empresa pode organizar internamente o andamento de cada oportunidade, como análise, preparação de documentos, confirmação de participação e acompanhamento do resultado. Esse controle é interno e não substitui as etapas ou os registros do sistema oficial.',
      },
      {
        question: 'Como sei se um edital foi alterado, suspenso ou revogado?',
        answer:
          'O MonitoraME pode sincronizar atualizações publicadas pelas fontes oficiais e indicar alterações disponíveis. Como a atualização pode levar algum tempo, confirme sempre a situação, os prazos e os documentos na página oficial da contratação.',
      },
      {
        question: 'Onde encontro os anexos e documentos oficiais?',
        answer:
          'Quando disponíveis na fonte, os anexos podem ser consultados pela oportunidade no MonitoraME. Use também o link para a publicação oficial e confira se há documentos ou atualizações mais recentes no portal responsável.',
      },
    ],
  },
  {
    id: 'analises',
    label: 'Análises e dados públicos',
    questions: [
      {
        question: 'Quais análises posso consultar?',
        answer:
          'O módulo analítico reúne visões sobre municípios, território, comparação de resultados e despesas empenhadas. Os indicadores disponíveis dependem dos dados, do período e dos filtros aplicados.',
      },
      {
        question: 'Posso filtrar os dados por município?',
        answer:
          'Sim. As consultas territoriais permitem explorar dados por município. A identificação considera o código IBGE junto à UF, o que ajuda a diferenciar localidades com nomes iguais.',
      },
      {
        question: 'O que significa “despesas empenhadas”?',
        answer:
          'Despesas empenhadas são valores que o poder público reservou para cumprir uma obrigação de pagamento, conforme os registros da fonte de dados. O empenho não significa necessariamente que o pagamento já foi realizado.',
      },
      {
        question: 'Os indicadores representam todas as compras públicas do Brasil?',
        answer:
          'A cobertura depende das fontes integradas e dos filtros disponíveis em cada módulo. Parte das análises pode ter recorte específico, como os dados do TCE-CE para municípios do Ceará. Consulte a origem, o período e a abrangência informados junto a cada indicador.',
      },
      {
        question: 'Por que os valores do MonitoraME podem diferir de outros portais?',
        answer:
          'Diferenças podem ocorrer por causa do período consultado, dos filtros, dos critérios de classificação, da atualização das bases ou da abrangência dos dados. Para conferir um valor específico, compare os mesmos critérios e consulte a fonte oficial.',
      },
    ],
  },
  {
    id: 'planos-suporte',
    label: 'Planos e suporte',
    questions: [
      {
        question: 'Quais recursos estão incluídos na assinatura?',
        answer:
          'Os recursos variam conforme o plano. Podem incluir alertas, buscas salvas, acompanhamento de oportunidades, inteligência de mercado, exportações e ferramentas de colaboração. Consulte a página de planos para verificar os recursos e limites vigentes.',
      },
      {
        question: 'O que é um workspace?',
        answer:
          'Workspace é um espaço de trabalho compartilhado para uma empresa. Conforme o plano, pode permitir a participação de vários usuários, a atribuição de responsáveis, o gerenciamento de permissões e a consulta de informações consolidadas.',
      },
      {
        question: 'Como cancelar ou alterar minha assinatura?',
        answer:
          'As opções de gerenciamento da assinatura ficam disponíveis na área da conta, de acordo com o plano e as condições contratadas. Consulte essa área para verificar as condições de alteração ou cancelamento.',
      },
      {
        question: 'Como entro em contato com o suporte?',
        answer:
          'Use os canais de atendimento disponibilizados pelo MonitoraME na plataforma ou na página de contato. Ao relatar um problema, informe a tela ou oportunidade envolvida e evite enviar dados pessoais desnecessários.',
      },
    ],
  },
];

export function LandingFaq() {
  const rootRef = useRef<HTMLElement>(null);
  const id = useId();
  const [activeGroupIndex, setActiveGroupIndex] = useState(0);
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const activeGroup = faqGroups[activeGroupIndex];

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const media = gsap.matchMedia();
    media.add(
      '(prefers-reduced-motion: no-preference)',
      () => {
        root.querySelectorAll<HTMLElement>('[data-faq-item]').forEach((item) => {
          gsap.fromTo(
            item,
            { y: 18 },
            {
              y: 0,
              duration: 0.65,
              ease: 'power3.out',
              immediateRender: false,
              clearProps: 'transform',
              scrollTrigger: {
                trigger: item,
                start: 'top 90%',
                once: true,
              },
            },
          );
        });
      },
      root,
    );

    return () => media.revert();
  }, [activeGroupIndex]);

  return (
    <section
      ref={rootRef}
      className="landing-faq"
      id="perguntas-frequentes"
      aria-labelledby={`${id}-title`}
    >
      <div className="landing-container landing-faq-layout">
        <div className="landing-faq-intro">
          <h2 id={`${id}-title`}>Dúvidas frequentes</h2>
          <div className="landing-faq-categories" role="group" aria-label="Tipo de pergunta">
            {faqGroups.map((group, index) => {
              const isActive = activeGroupIndex === index;

              return (
                <Button
                  className="landing-faq-category justify-start"
                  type="button"
                  variant={isActive ? "default" : "ghost"}
                  aria-pressed={isActive}
                  aria-controls={`${id}-panel`}
                  key={group.id}
                  onClick={() => {
                    setActiveGroupIndex(index);
                    setOpenIndex(0);
                  }}
                >
                  {group.label}
                </Button>
              );
            })}
          </div>
        </div>

        <div
          className="landing-faq-list"
          id={`${id}-panel`}
          role="region"
          aria-label={activeGroup.label}
        >
          {activeGroup.questions.map(({ question, answer }, index) => {
            const isOpen = openIndex === index;
            const answerId = `${id}-answer-${index}`;

            return (
              <article className="landing-faq-item" data-faq-item key={question}>
                <h3>
                  <Button
                    className="landing-faq-question h-auto w-full justify-between whitespace-normal text-left"
                    type="button"
                    variant="ghost"
                    aria-expanded={isOpen}
                    aria-controls={answerId}
                    onClick={() => setOpenIndex(isOpen ? null : index)}
                  >
                    <span>{question}</span>
                    <span className="landing-faq-icon" aria-hidden="true">
                      {isOpen ? <Minus size={18} /> : <Plus size={18} />}
                    </span>
                  </Button>
                </h3>
                <div
                  className="landing-faq-answer"
                  id={answerId}
                  hidden={!isOpen}
                >
                  <p>{answer}</p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
