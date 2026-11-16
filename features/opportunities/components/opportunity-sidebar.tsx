'use client';

import { useCallback, useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { apiRequest } from '@/lib/http/api-client';
import { useSession } from '@/shared/auth/session-context';
import { OpportunityAccessSummary } from './opportunity-access-summary';
import {
  ArrowLeft,
  BarChart3,
  Bell,
  Bookmark,
  CalendarDays,
  ChevronRight,
  ChevronsUpDown,
  Columns3,
  FolderKanban,
  CircleHelp,
  LayoutDashboard,
  List,
  LogOut,
  Mic,
  MicOff,
  Palette,
  Search,
  Sparkles,
  UserRound,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarSeparator,
  SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar';
import { NotificationBell } from './notification-bell';
import { companyDemoFixture } from '../demo-fixture';
import { useSpeechTranscription } from '../use-speech-transcription';
import { findVoiceCommandSuggestion } from '../voice-command-suggestions';
import { ThemeCustomizerDialog } from '@/components/theme-customizer';
import { InputSearchIconDemo } from '@/components/shadcn-studio/input/input-38';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from '@/components/ui/command';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const overviewNavigation = [
  {
    href: '/oportunidades',
    label: 'Encontrar editais',
    icon: LayoutDashboard,
    exact: true,
  },
] as const;

const workspaceNavigation = [
  {
    href: '/oportunidades/compativeis',
    label: 'Editais compatíveis',
    icon: Sparkles,
  },
  {
    href: '/oportunidades/carteira',
    label: 'Minhas oportunidades',
    icon: FolderKanban,
  },
] as const;

const supportNavigation = [
  { href: '/oportunidades/ajuda', label: 'Perguntas e ajuda', icon: CircleHelp },
] as const;

const savedOpportunityViews = [
  {
    href: '/oportunidades/salvos?visualizacao=agenda',
    view: 'agenda',
    label: 'Agenda',
    icon: List,
  },
  {
    href: '/oportunidades/salvos?visualizacao=calendar',
    view: 'calendar',
    label: 'Calendário',
    icon: CalendarDays,
  },
  {
    href: '/oportunidades/salvos?visualizacao=kanban',
    view: 'kanban',
    label: 'Kanban',
    icon: Columns3,
  },
] as const;

const intelligence = [
  {
    href: '/analitico',
    label: 'Inteligência de mercado',
    icon: BarChart3,
  },
];

const opportunitySections = new Set(['salvos', 'notificacoes', 'perfil', 'compativeis', 'carteira', 'ajuda']);

const isOpportunityDetail = (pathname: string) => {
  const match = pathname.match(/^\/oportunidades\/([^/]+)$/);
  return match !== null && !opportunitySections.has(match[1]);
};

const isCurrent = (pathname: string, href: string, exact?: boolean) =>
  exact
    ? pathname === href || isOpportunityDetail(pathname)
    : pathname === href || pathname.startsWith(`${href}/`);

function OpportunityNavigation({
  onOpenSearch,
}: {
  onOpenSearch?: () => void;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { isMobile, setOpen, setOpenMobile, state } = useSidebar();
  const router = useRouter();
  const { account } = useSession();
  const [loggingOut, setLoggingOut] = useState(false);
  const [themeCustomizerOpen, setThemeCustomizerOpen] = useState(false);
  const company = companyDemoFixture.company;
  const accountLabel = account?.name ?? company.tradeName;
  const accountEmail = account?.email ?? company.email;
  const accountInitials = account?.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase() ?? 'NC';
  const isSavedOpportunities = pathname === '/oportunidades/salvos';
  const [savedMenuOpen, setSavedMenuOpen] = useState(isSavedOpportunities);
  const savedView = searchParams.get('visualizacao') ?? 'calendar';

  const closeMobile = () => {
    if (isMobile) setOpenMobile(false);
  };

  const logout = async () => {
    setLoggingOut(true);

    try {
      await apiRequest<void>('/api/session/current', { method: 'DELETE' });
      router.replace('/login');
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Não foi possível encerrar a sessão.');
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <>
      <Sidebar collapsible="icon" className="opportunity-navigation border-r border-sidebar-border bg-sidebar">
        <SidebarHeader className="flex h-(--header-height) items-center border-b border-sidebar-border py-4 px-4 group-data-[collapsible=icon]:px-0">
          <div className="flex w-full items-center gap-2 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
            <Link
              href="/"
              onClick={closeMobile}
              className="flex min-w-0 flex-1 translate-y-1.5 items-center justify-start group-data-[collapsible=icon]:flex-none group-data-[collapsible=icon]:justify-center"
              aria-label="MonitoraME — início"
            >
              {isMobile || state === 'expanded' ? (
                <>
                  <Image
                    src="/brand/default-text-dark.svg"
                    alt="MonitoraME"
                    width={613}
                    height={100}
                    priority
                    className="h-6 w-auto max-w-full dark:hidden"
                  />
                  <Image
                    src="/brand/light-horizontal-logo.svg"
                    alt="MonitoraME"
                    width={613}
                    height={100}
                    priority
                    className="hidden h-6 w-auto max-w-full dark:block"
                  />
                </>
              ) : (
                <Image
                  src="/brand/default-vertical-icon.svg"
                  alt="MonitoraME"
                  width={100}
                  height={100}
                  priority
                  className="size-7 shrink-0"
                />
              )}
            </Link>

            {isMobile && (
              <SidebarTrigger
                className="size-9 shrink-0"
                aria-label="Fechar menu"
              />
            )}
          </div>
        </SidebarHeader>

        <SidebarContent data-native-scroll data-lenis-prevent className="opportunity-navigation-content scrollbar-none gap-0 overflow-x-hidden overflow-y-auto px-2 py-2">
          <SidebarGroup className="pb-1 pt-0 group-data-[collapsible=icon]:px-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                closeMobile();
                onOpenSearch?.();
              }}
              aria-label="Busca rápida"
              className="flex h-10 w-full items-center justify-start gap-3 overflow-hidden bg-background px-3 font-normal text-muted-foreground shadow-none group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:size-9 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:gap-0 group-data-[collapsible=icon]:p-0"
            >
              <Search className="size-4 shrink-0" />

              <span className="truncate group-data-[collapsible=icon]:hidden">
                Busca rápida
              </span>

              <span className="ml-auto shrink-0 rounded border bg-muted px-1.5 py-0.5 text-[10px] group-data-[collapsible=icon]:hidden">
                Ctrl K
              </span>
            </Button>
          </SidebarGroup>



          <SidebarGroup className="py-1">
            <SidebarGroupLabel className="h-6">Visão geral</SidebarGroupLabel>

            <SidebarMenu>
              {overviewNavigation.map(({ href, label, icon: Icon, exact }) => (
                <SidebarMenuItem key={href}>
                  <SidebarMenuButton
                    asChild
                    tooltip={label}
                    isActive={isCurrent(pathname, href, exact)}
                    className="h-10 gap-3 px-2.5 text-muted-foreground hover:bg-brand/5 hover:text-brand data-[active=true]:bg-brand/10 data-[active=true]:font-semibold data-[active=true]:text-brand data-[active=true]:[&_svg]:text-brand"
                  >
                    <Link href={href} onClick={closeMobile}>
                      <Icon />
                      <span>{label}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>



          <SidebarGroup className="py-1">
            <SidebarGroupLabel className="h-6">Gestão e inteligência</SidebarGroupLabel>

            <SidebarMenu>
              {intelligence.map(({ href, label, icon: Icon }) => (
                <SidebarMenuItem key={href}>
                  <SidebarMenuButton
                    asChild
                    tooltip={label}
                    isActive={isCurrent(pathname, href)}
                    className="h-10 gap-3 px-2.5 data-[active=true]:font-semibold"
                  >
                    <Link href={href} onClick={closeMobile}>
                      <Icon />
                      <span>{label}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>



          <SidebarGroup className="py-1">
            <SidebarGroupLabel className="h-6">Workspace</SidebarGroupLabel>

            <SidebarMenu>
              <Collapsible
                asChild
                open={savedMenuOpen}
                onOpenChange={setSavedMenuOpen}
              >
                <SidebarMenuItem>
                  <CollapsibleTrigger asChild>
                    <SidebarMenuButton
                      tooltip="Expandir editais salvos"
                      isActive={isSavedOpportunities}
                      onClick={() => {
                        if (!isMobile && state === 'collapsed') setOpen(true);
                      }}
                      className="h-10 gap-3 px-2.5 data-[active=true]:font-semibold"
                    >
                      <Bookmark />
                      <span>Editais salvos</span>
                      <ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/menu-item:rotate-90" />
                    </SidebarMenuButton>
                  </CollapsibleTrigger>

                  <CollapsibleContent>
                    <SidebarMenuSub className="gap-0.5 ">
                      {savedOpportunityViews.map(({ href, view, label, icon: Icon }) => (
                        <SidebarMenuSubItem key={view}>
                          <SidebarMenuSubButton
                            asChild
                            isActive={isSavedOpportunities && savedView === view}
                            className="h-8 gap-2.5 rounded-md"
                          >
                            <Link href={href} onClick={closeMobile}>
                              <Icon />
                              <span>{label}</span>
                            </Link>
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                      ))}
                    </SidebarMenuSub>
                  </CollapsibleContent>
                </SidebarMenuItem>
              </Collapsible>

              {workspaceNavigation.map(({ href, label, icon: Icon }) => (
                <SidebarMenuItem key={href}>
                  <SidebarMenuButton
                    asChild
                    tooltip={label}
                    isActive={isCurrent(pathname, href)}
                    className="h-10 gap-3 px-2.5 data-[active=true]:font-semibold"
                  >
                    <Link href={href} onClick={closeMobile}>
                      <Icon />
                      <span>{label}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>



          <SidebarGroup className="py-1">
            <SidebarGroupLabel className="h-6">Ajuda</SidebarGroupLabel>
            <SidebarMenu>
              {supportNavigation.map(({ href, label, icon: Icon }) => (
                <SidebarMenuItem key={href}>
                  <SidebarMenuButton asChild tooltip={label} isActive={isCurrent(pathname, href)} className="h-10 gap-3 px-2.5 data-[active=true]:font-semibold">
                    <Link href={href} onClick={closeMobile}><Icon /><span>{label}</span></Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>

        </SidebarContent>

        <SidebarFooter className="gap-2 border-t border-sidebar-border p-2">
          <OpportunityAccessSummary />

          <SidebarMenu>
            <SidebarMenuItem>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <SidebarMenuButton
                    size="lg"
                    tooltip="Menu da conta"
                    aria-label="Abrir menu da conta"
                    className="data-[state=open]:bg-sidebar-accent"
                  >
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand text-[11px] font-bold text-brand-ink">
                      NC
                    </span>

                    <span className="min-w-0 flex-1 leading-tight">
                      <span className="block truncate text-xs font-semibold">
                        {accountLabel}
                      </span>
                      <span className="block truncate text-[10px] text-muted-foreground">
                        {account ? 'Conta autenticada' : 'Conta demonstrativa'}
                      </span>
                    </span>

                    <ChevronsUpDown className="ml-auto text-muted-foreground" />
                  </SidebarMenuButton>
                </DropdownMenuTrigger>

                <DropdownMenuContent
                  side={isMobile ? 'top' : 'right'}
                  align="end"
                  sideOffset={8}
                  className="w-72"
                >
                  <DropdownMenuLabel className="p-2 font-normal">
                    <span className="flex items-center gap-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand text-xs font-bold text-brand-ink">
                        {accountInitials}
                      </span>
                      <span className="min-w-0 leading-tight">
                        <span className="block truncate text-sm font-semibold">
                          {accountLabel}
                        </span>
                        <span className="mt-1 block break-all text-xs font-normal text-muted-foreground">
                          {accountEmail}
                        </span>
                      </span>
                    </span>
                  </DropdownMenuLabel>

                  <DropdownMenuSeparator />

                  <DropdownMenuItem asChild>
                    <Link href="/oportunidades/perfil" onClick={closeMobile}>
                      <UserRound />
                      Perfil da empresa
                    </Link>
                  </DropdownMenuItem>

                  <DropdownMenuItem onSelect={() => setThemeCustomizerOpen(true)}>
                    <Palette />
                    Temas
                  </DropdownMenuItem>

                  <DropdownMenuSeparator />

                  <DropdownMenuItem
                    variant="destructive"
                    disabled={loggingOut}
                    onSelect={logout}
                  >
                    <LogOut />
                    {loggingOut ? 'Saindo…' : 'Sair'}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>

        <SidebarRail />
      </Sidebar>
      <ThemeCustomizerDialog open={themeCustomizerOpen} onOpenChange={setThemeCustomizerOpen} />
    </>
  );
}

export function OpportunitySidebar() {
  return <OpportunityNavigation />;
}

function OpportunityShellContent({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const [speechTranscript, setSpeechTranscript] = useState('');
  const applyTranscript = useCallback((value: string) => {
    setSpeechTranscript(value);
    setSearchValue(value);
  }, []);
  const {
    supported: speechSupported,
    listening,
    speaking,
    error: speechError,
    start: toggleListening,
    stop: stopListening,
    clearError: clearSpeechError,
  } = useSpeechTranscription(applyTranscript);

  const current = [...overviewNavigation, ...workspaceNavigation, ...intelligence].find((item) =>
    item.href === '/oportunidades'
      ? pathname === item.href
      : pathname === item.href || pathname.startsWith(`${item.href}/`),
  );
  const currentLabel = pathname === '/oportunidades/salvos'
    ? 'Editais salvos'
    : pathname === '/oportunidades/perfil'
      ? 'Perfil da empresa'
      : pathname === '/oportunidades/ajuda'
        ? 'Perguntas e ajuda'
        : current?.label ?? 'Detalhes do edital';

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen((open) => {
          if (open) stopListening();
          return !open;
        });
      }
    };

    window.addEventListener('keydown', handleShortcut);

    return () => window.removeEventListener('keydown', handleShortcut);
  }, [stopListening]);

  const goTo = (href: string) => {
    stopListening();
    setSearchOpen(false);
    router.push(href);
  };

  const handleSearchOpenChange = (open: boolean) => {
    if (!open) {
      stopListening();
      clearSpeechError();
    }
    setSearchOpen(open);
  };

  const handleVoiceSearch = () => {
    if (!listening) setSpeechTranscript('');
    toggleListening();
  };
  const voiceSuggestion = findVoiceCommandSuggestion(speechTranscript);

  return (
    <>
      <OpportunityNavigation onOpenSearch={() => setSearchOpen(true)} />

      <SidebarInset className="h-dvh min-h-0 min-w-0 overflow-hidden bg-background">
        <header className="z-30 flex h-(--header-height) shrink-0 items-center gap-2 border-b border-sidebar-border bg-sidebar px-3 text-sidebar-foreground sm:px-5">
          <SidebarTrigger
            className="size-9 text-muted-foreground"
            aria-label="Alternar menu lateral"
          />

          <div className="mx-1 h-5 w-px bg-border" aria-hidden="true" />

          <div className="min-w-0">
            <p className="hidden text-[11px] text-muted-foreground sm:block">
              Área da empresa
            </p>
            <p className="truncate text-sm font-semibold">
              {currentLabel}
            </p>
          </div>

          <div className="ml-auto flex items-center gap-1">
            <NotificationBell />
          </div>
        </header>

        <div
          id="main-content"
          tabIndex={-1}
          data-native-scroll
          data-lenis-prevent
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain outline-none"
        >
          {children}
        </div>
      </SidebarInset>

      <CommandDialog
        open={searchOpen}
        onOpenChange={handleSearchOpenChange}
        title="Navegar no MonitoraME"
        description="Busque páginas e funcionalidades da plataforma."
        showCloseButton={false}
        className={cn('w-[min(42rem,calc(100vw-2rem))] sm:max-w-xl', listening && 'top-1/2 h-[min(36rem,calc(100dvh-2rem))] -translate-y-1/2 bg-background shadow-2xl sm:max-w-lg')}
        commandClassName={cn(
          'rounded-lg bg-background text-foreground',
          listening && 'flex h-full min-h-0',
          !listening && '[&_[data-slot=command-list]]:max-h-72 [&_[data-slot=command-list]]:overflow-y-auto [&_[data-slot=command-list]]:pt-2 [&_[data-slot=command-item]]:py-2.5 [&_[data-slot=command-group]]:space-y-1',
        )}
        overlayClassName={listening ? 'bg-black/70' : undefined}
      >
        {listening ? (
          <VoiceListeningPanel
            transcript={speechTranscript}
            speaking={speaking}
            suggestion={voiceSuggestion}
            onSelectSuggestion={(href) => goTo(href)}
            onStop={stopListening}
            onClose={() => handleSearchOpenChange(false)}
          />
        ) : (
          <>
            <div className="relative">
              <InputSearchIconDemo
                value={searchValue}
                onValueChange={setSearchValue}
                onVoiceClick={handleVoiceSearch}
                onCloseClick={() => handleSearchOpenChange(false)}
                placeholder="Buscar calendário, editais, indicadores..."
                voiceDisabled={speechSupported === false}
                voiceActive={listening}
                className="px-3 pt-3"
              />
              <CommandInput
                className="sr-only"
                outerClassName="hidden"
                value={searchValue}
                onValueChange={setSearchValue}
                placeholder="Buscar calendário, editais, indicadores..."
                aria-describedby={speechError ? 'voice-search-status' : undefined}
              />
            </div>

            {speechError && (
              <p
                id="voice-search-status"
                role="alert"
                aria-live="polite"
                className="border-b px-4 py-2 text-xs text-destructive"
              >
                {speechError}
              </p>
            )}

            <CommandList>
              <CommandEmpty>Nenhuma funcionalidade encontrada.</CommandEmpty>

              <CommandGroup heading="Oportunidades">
                <CommandItem keywords={['buscar editais', 'procurar editais', 'licitações', 'oportunidades abertas']} onSelect={() => goTo('/oportunidades')}>
                  <LayoutDashboard />
                  <span>Encontrar editais</span>
                  <CommandShortcut>Oportunidades</CommandShortcut>
                </CommandItem>

                <CommandItem keywords={['compatíveis', 'matching', 'compatibilidade', 'perfil da empresa']} onSelect={() => goTo('/oportunidades/compativeis')}>
                  <Sparkles />
                  <span>Editais compatíveis</span>
                  <CommandShortcut>Match</CommandShortcut>
                </CommandItem>

                <CommandItem keywords={['salvos', 'favoritos', 'oportunidades salvas']} onSelect={() => goTo('/oportunidades/salvos')}>
                  <Bookmark />
                  <span>Editais salvos</span>
                </CommandItem>

                <CommandItem
                  keywords={['notificações', 'alertas', 'minhas notificações']}
                  onSelect={() => goTo('/oportunidades/notificacoes')}
                >
                  <Bell />
                  <span>Central de notificações</span>
                </CommandItem>
                <CommandItem keywords={['ajuda', 'perguntas', 'dúvidas', 'suporte', 'faq']} onSelect={() => goTo('/oportunidades/ajuda')}>
                  <CircleHelp />
                  <span>Perguntas e ajuda</span>
                </CommandItem>
              </CommandGroup>

              <CommandSeparator />

              <CommandGroup heading="Organização">
                <CommandItem
                  keywords={['calendário', 'prazos', 'datas']}
                  onSelect={() =>
                    goTo('/oportunidades/salvos?visualizacao=calendar')
                  }
                >
                  <CalendarDays />
                  <span>Calendário de prazos</span>
                  <CommandShortcut>Salvos</CommandShortcut>
                </CommandItem>

                <CommandItem
                  keywords={['agenda', 'compromissos']}
                  onSelect={() =>
                    goTo('/oportunidades/salvos?visualizacao=agenda')
                  }
                >
                  <List />
                  <span>Agenda de oportunidades</span>
                  <CommandShortcut>Salvos</CommandShortcut>
                </CommandItem>

                <CommandItem
                  keywords={['kanban', 'pipeline', 'quadro']}
                  onSelect={() =>
                    goTo('/oportunidades/salvos?visualizacao=kanban')
                  }
                >
                  <Columns3 />
                  <span>Pipeline Kanban</span>
                  <CommandShortcut>Salvos</CommandShortcut>
                </CommandItem>
              </CommandGroup>

              <CommandSeparator />

              <CommandGroup heading="Inteligência e conta">
                <CommandItem keywords={['indicadores', 'mercado', 'análises']} onSelect={() => goTo('/analitico')}>
                  <BarChart3 />
                  <span>Inteligência de mercado</span>
                </CommandItem>

                <CommandItem keywords={['meu perfil', 'empresa', 'cadastro']} onSelect={() => goTo('/oportunidades/perfil')}>
                  <UserRound />
                  <span>Perfil da empresa</span>
                </CommandItem>
              </CommandGroup>
            </CommandList>
          </>
        )}
      </CommandDialog>
    </>
  );
}

function VoiceListeningPanel({ transcript, speaking, suggestion, onSelectSuggestion, onStop, onClose }: { transcript: string; speaking: boolean; suggestion: ReturnType<typeof findVoiceCommandSuggestion>; onSelectSuggestion: (href: string) => void; onStop: () => void; onClose: () => void }) {
  const barHeights = [8, 12, 16, 10, 20, 14, 24, 12, 18, 26, 16, 22, 30, 18, 24, 14, 28, 16, 22, 12, 20, 10, 16, 12, 8];

  return (
    <section className="relative flex h-full min-h-0 flex-col overflow-hidden bg-background px-6 py-5 text-foreground" aria-labelledby="voice-listening-title">
      <header className="flex items-center justify-between">
        <Button variant="ghost" size="icon" className="text-muted-foreground" onClick={onClose} aria-label="Fechar transcrição"><ArrowLeft /></Button>
        <div className="flex items-center gap-2 text-sm font-semibold"><span className="grid size-8 place-items-center rounded-lg bg-brand text-brand-ink"><Search className="size-4" /></span><span>MonitoraME</span></div>
        <span className="size-9" aria-hidden />
      </header>

      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <div className="mb-7 grid size-16 place-items-center rounded-xl bg-brand/10 text-brand ring-1 ring-brand/20">
          <Mic className="size-7" aria-hidden />
        </div>
        <h2 id="voice-listening-title" className="text-2xl font-semibold tracking-tight">Ouvindo…</h2>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">Fale o título de um edital, município, órgão ou funcionalidade.</p>

        <div className="mt-8 flex h-10 w-full max-w-sm items-center justify-center gap-1" aria-label={speaking ? 'Fala detectada' : 'Aguardando fala'}>
          {barHeights.map((height, index) => (
            <span
              key={`${height}-${index}`}
              className={speaking ? 'voice-level-bar w-0.5 rounded-full bg-brand' : 'w-0.5 rounded-full bg-brand/35'}
              style={{ height, '--voice-bar-delay': `${(index % 7) * -55}ms` } as CSSProperties}
              aria-hidden
            />
          ))}
        </div>

        <div className="mt-7 min-h-18 w-full max-w-md rounded-lg border bg-muted/40 px-4 py-3 text-left" aria-live="polite">
          <p className="text-xs font-medium text-muted-foreground">Transcrição</p>
          <p className="mt-1 min-h-6 text-base text-foreground">{transcript || 'Sua fala aparecerá aqui…'}</p>
        </div>

        {suggestion && (
          <Button
            type="button"
            variant="outline"
            className="mt-3 h-auto w-full max-w-md justify-start rounded-lg px-4 py-3 text-left"
            onClick={() => onSelectSuggestion(suggestion.href)}
          >
            <Search className="size-4 shrink-0 text-brand" />
            <span className="min-w-0">
              <span className="block text-xs font-normal text-muted-foreground">Sugestão</span>
              <span className="block truncate text-sm font-medium">{suggestion.label}</span>
            </span>
          </Button>
        )}
      </div>

      <footer className="flex flex-col items-center gap-3 pb-2">
        <Button size="lg" className="min-w-56 rounded-lg" onClick={onStop}><MicOff />Parar e pesquisar</Button>
        <p className="text-xs text-muted-foreground">O áudio é processado pelo recurso de voz do navegador.</p>
      </footer>
    </section>
  );
}

export function OpportunityShell({ children }: { children: ReactNode }) {
  return (
    <>
      <a className="skip-link" href="#main-content">
        Pular para o conteúdo
      </a>

      <SidebarProvider
        className="h-dvh min-h-0 overflow-hidden"
        style={
          {
            '--sidebar-width': '16rem',
            '--sidebar-width-icon': '4rem',
            '--sidebar-height': '100dvh',
          } as CSSProperties
        }
      >
        <OpportunityShellContent>{children}</OpportunityShellContent>
      </SidebarProvider>
    </>
  );
}
