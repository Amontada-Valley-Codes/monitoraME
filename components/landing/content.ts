export const testeContent = {
  // notice: "Página de demonstração · conteúdo provisório",
  nav: [
    { label: "Início", href: "#inicio" },
    { label: "Sobre", href: "#sobre" },
    { label: "Soluções", href: "#solucoes", dropdown: true },
    { label: "Contato", href: "#contato" },
    { label: "Criar conta", href: "#criar-conta" },
  ],
  headerCta: "Ver compras públicas",
  hero: {
    // eyebrow: "INTELIGÊNCIA  NEGÓCIOS",
    title: "Seu negócio pode ir mais longe com dados públicos.",
    description: "Descubra oportunidades de compras públicas e entenda o mercado da sua região em um só lugar.",
    cta: "Explorar oportunidades",
    play: "Conhecer a plataforma",
    chartLabel: "Ilustração",
  },
  social: {
    logos: ["EMPRESAS", "PREFEITURAS", "DADOS PÚBLICOS", "OPORTUNIDADES", "MUNICÍPIOS", "TRANSPARÊNCIA"],
    municipality: {
      label: "Município do Ceará",
      placeholder: "Selecione um município",
      searchPlaceholder: "Pesquisar por nome ou código...",
      empty: "Município não encontrado.",
      group: "Municípios do Ceará",
      submit: "Ver dados do município",
      error: "Selecione um município válido do Ceará.",
    },
  },
  about: {
    eyebrow: "QUEM SOMOS",
    title: "Dados claros. Decisões melhores.",
    description: "O MonitoraME aproxima pequenos negócios das informações que ajudam a encontrar caminhos no mercado público.",
    items: [
      { title: "Compras públicas", description: "Explore editais e acompanhe oportunidades com mais contexto." },
      { title: "Inteligência territorial", description: "Observe tendências e conheça melhor sua região." },
    ],
  },
  services: {
    eyebrow: "SOLUÇÕES EM DESTAQUE",
    title: "Mais clareza para descobrir novos caminhos",
    items: [
      { title: "Oportunidades", description: "Encontre editais e veja informações relevantes para o seu negócio.", icon: "search" },
      { title: "Análise regional", description: "Explore dados de compras públicas por município e território.", icon: "chart" },
      { title: "Comparativos", description: "Visualize recortes e acompanhe mudanças ao longo do tempo.", icon: "layers" },
      { title: "Acompanhamento", description: "Organize descobertas e mantenha oportunidades à vista.", icon: "users" },
    ],
  },
  analytics: {
    eyebrow: "MÓDULO ANALÍTICO",
    title: "Entenda como o dinheiro público movimenta o seu território.",
    description: "Explore indicadores de compras governamentais por município, período e perfil de fornecedor. Compare cenários e acompanhe despesas empenhadas com origem e atualização dos dados sempre visíveis.",
    cta: "Explorar poder público",
    source: "Dados públicos consolidados · Consulte a fonte oficial",
    highlights: [
      { title: "Leitura territorial", description: "Indicadores por município, período e perfil de fornecedor." },
      { title: "Comparações objetivas", description: "Cenários lado a lado e despesas empenhadas em detalhe." },
    ],
  },
  footer: {
    groups: [
      { title: "Plataforma", links: [{ label: "Início", href: "#inicio" }, { label: "Soluções", href: "#solucoes" }] },
      { title: "Conheça", links: [{ label: "Sobre", href: "#sobre" }, { label: "Criar conta", href: "#criar-conta" }] },
      { title: "Acessar", links: [{ label: "Entrar", href: "/login" }, { label: "Criar conta", href: "#criar-conta" }] },
    ],
    copyright: "© MonitoraME. Página conceitual de demonstração.",
  },
} as const;
