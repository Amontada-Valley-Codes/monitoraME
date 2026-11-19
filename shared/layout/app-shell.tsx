'use client';

import { useEffect, useState, type ReactNode, type CSSProperties } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  MapPinned,
  ReceiptText,
  Building2,
  ArrowLeftRight,
  Search,
  ChevronRight,
  Share2,
  House,
  User,
  Settings,
  LogIn,
  LogOut,
  Shield,
  UserPlus,
  Palette,
  MailIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Sidebar,
  SidebarProvider,
  SidebarHeader,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
  SidebarInset,
  SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Separator } from '@/components/ui/separator';
import { ThemeCustomizerDialog } from '@/components/theme-customizer';
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
} from '@/components/ui/command';
import { useAnalytics } from '@/features/analytics/data/context';
import { MUNICIPALITIES, SUPPLIERS } from '@/features/analytics/data/fixtures';
import { TCE_MUNICIPALITIES } from '@/features/analytics/pipeline/municipalities';
import { useProtectedNavigate } from '@/shared/auth/protected-navigation';
import { LoadingState } from '@/shared/components/states';

const normalizeMunicipality = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();

export const NAV = [
  { path: '/analitico', label: 'Visão geral', icon: LayoutDashboard },
  { path: '/analitico/municipios', label: 'Municípios', icon: MapPinned },
  { path: '/analitico/empenhos', label: 'Despesas', icon: ReceiptText },
  { path: '/analitico/fornecedores', label: 'Fornecedores', icon: Building2 },
  // { path: '/analitico/territorio', label: 'Análise territorial', icon: Globe },
  { path: '/analitico/comparar', label: 'Comparação', icon: ArrowLeftRight },
  // { path: '/analitico/relatorios', label: 'Relatórios', icon: Files },
  // { path: '/analitico/qualidade', label: 'Qualidade da base', icon: Database },
  // { path: '/analitico/metodologia', label: 'Metodologia e fontes', icon: BookOpen },
];

const PLANS_PAGE = {
  path: '/analitico/planos',
  label: 'Planos',
};

function Navigation({
  profileHref,
  settingsHref,
  userName,
  userEmail,
  userAvatarUrl,
  userInitials,
  isAdmin,
  isVisitor,
  loginHref,
  isLoggingOut,
  onOpenThemes,
  onLogout,
  onLogoutAll,
}: {
  profileHref: string;
  settingsHref: string;
  userName: string;
  userEmail: string;
  userAvatarUrl?: string;
  userInitials: string;
  isAdmin: boolean;
  isVisitor: boolean;
  loginHref: string;
  isLoggingOut: boolean;
  onOpenThemes: () => void;
  onLogout: (scope: 'current' | 'all') => void;
  onLogoutAll: () => void;
}) {
  const path = usePathname();
  const router = useRouter();
  const { navigate, state: loadState } = useAnalytics();
  const { state, isMobile, setOpenMobile } = useSidebar();
  const protectedNavigate = useProtectedNavigate();
  const isCommitmentDetail = path.startsWith('/analytics/empenhos/');
  const isSupplierDetail = path.startsWith('/analytics/fornecedores/');

  const openProfile = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    if (isVisitor) {
      router.push(profileHref);
    } else {
      const destination = new URL(profileHref, window.location.origin);
      destination.searchParams.set('returnTo', `${window.location.pathname}${window.location.search}`);
      router.push(`${destination.pathname}${destination.search}`);
    }
    setOpenMobile(false);
  };

  return (
    <Sidebar collapsible="icon" className="analytics-navigation">
      <SidebarHeader className="analytics-navigation-header h-(--header-height) justify-center px-3 group-data-[collapsible=icon]:px-1">
        <div className="analytics-navigation-brand-row flex w-full items-center gap-2 group-data-[collapsible=icon]:gap-1">
          <Button
            variant="ghost"
            disabled={loadState === 'loading'}
            onClick={() => {
              navigate('/');
              setOpenMobile(false);
            }}
            className="analytics-navigation-brand min-w-0 justify-start p-0 hover:bg-transparent"
            aria-label="MonitoraME início"
          >
            {state === 'collapsed' && !isMobile ? (
              <Image src="/brand/monochrome-default.svg" alt="" aria-hidden="true" width={32} height={32} className="analytics-navigation-logo" />
            ) : (
              <>
                <Image src="/brand/default-text-dark.svg" alt="" aria-hidden="true" width={160} height={24} className="analytics-navigation-logo analytics-logo-light" />
                <Image src="/brand/light-horizontal-logo.svg" alt="" aria-hidden="true" width={160} height={24} className="analytics-navigation-logo analytics-logo-dark" />
              </>
            )}
          </Button>
        </div>
      </SidebarHeader>

      <SidebarContent className="px-2">
        <SidebarGroup className="pt-5">
          <SidebarGroupLabel className="sr-only">
            Poder Público
          </SidebarGroupLabel>
          <SidebarMenu className="gap-1">
            {NAV.slice(0, 6).map((item) => (
              <SidebarMenuItem key={item.path}>
                <SidebarMenuButton
                  tooltip={item.label}
                  aria-label={item.label}
                  isActive={
                    item.path === '/analitico/empenhos' && isCommitmentDetail
                      ? true
                      : item.path === '/analitico/fornecedores' && isSupplierDetail
                      ? true
                      : item.path === '/analitico'
                      ? path === item.path
                      : path === item.path || path.startsWith(`${item.path}/`)
                  }
                  onClick={() => {
                    if (loadState === 'loading') return;
                    if (item.path === '/analitico/municipios') void protectedNavigate(item.path);
                    else navigate(item.path);
                    setOpenMobile(false);
                  }}
                  className="analytics-navigation-link relative min-h-12 gap-3 rounded-xl px-3 text-base transition-colors data-[active=true]:font-semibold"
                >
                  <item.icon className="size-5" />
                  <span>{item.label}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
        <SidebarGroup className="pt-2 md:hidden">
          <SidebarGroupLabel>Início</SidebarGroupLabel>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                tooltip="Início"
                aria-label="Ir para o início"
                onClick={() => {
                  navigate('/');
                  setOpenMobile(false);
                }}
                className="analytics-navigation-link min-h-12 gap-3 rounded-xl px-3 text-base"
              >
                <House className="size-5" />
                <span>Início</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="px-2 pb-3 md:hidden">
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton className="analytics-navigation-link min-h-12 gap-3 rounded-xl px-3 text-base" aria-label={`Abrir opções do perfil de ${userName}`}>
                  <Avatar className="size-8 shrink-0 border border-slate-200 dark:border-white/15">
                    {userAvatarUrl && <AvatarImage src={userAvatarUrl} alt={userName} />}
                    <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">{userInitials}</AvatarFallback>
                  </Avatar>
                  <span className="truncate">{userName}</span>
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent side="top" align="start" sideOffset={8} className="w-64 rounded-xl border border-slate-200 bg-white p-1.5 text-slate-800 shadow-md dark:border-white/10 dark:bg-popover dark:text-slate-100">
                <DropdownMenuLabel className="px-3 py-2 font-normal">
                  <span className="block truncate text-sm font-bold">{userName}</span>
                  <span className="mt-0.5 block truncate text-xs text-muted-foreground">{userEmail}</span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="my-1 bg-slate-200/80 dark:bg-white/10" />
                {isVisitor ? (
                  <DropdownMenuGroup>
                    <DropdownMenuItem asChild className="cursor-pointer rounded-lg px-3 py-2">
                      <Link href={loginHref} onClick={() => setOpenMobile(false)}><LogIn className="size-4" /><span>Entrar</span></Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild className="cursor-pointer rounded-lg px-3 py-2">
                      <Link href="/register" onClick={() => setOpenMobile(false)}><UserPlus className="size-4" /><span>Criar conta</span></Link>
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                ) : (
                  <DropdownMenuGroup>
                    <DropdownMenuItem asChild className="cursor-pointer rounded-lg px-3 py-2">
                      <Link href={profileHref} onClick={openProfile}><User className="size-4" /><span>Meu Perfil</span></Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={onOpenThemes} className="cursor-pointer rounded-lg px-3 py-2">
                      <Palette className="size-4" /><span>Temas</span>
                    </DropdownMenuItem>
                    {isAdmin && (
                      <DropdownMenuItem asChild className="cursor-pointer rounded-lg px-3 py-2 text-blue-600 dark:text-blue-300">
                        <Link href="/admin" onClick={() => setOpenMobile(false)}><Shield className="size-4" /><span>Painel Administrativo</span></Link>
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem asChild className="cursor-pointer rounded-lg px-3 py-2">
                      <Link href={settingsHref} onClick={() => setOpenMobile(false)}><Settings className="size-4" /><span>Configurações</span></Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator className="my-1 bg-slate-200/80 dark:bg-white/10" />
                    <DropdownMenuItem disabled={isLoggingOut} onSelect={() => onLogout('current')} className="cursor-pointer rounded-lg px-3 py-2 text-red-600">
                      <LogOut className="size-4" /><span>{isLoggingOut ? 'Saindo...' : 'Sair'}</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem disabled={isLoggingOut} onSelect={onLogoutAll} className="cursor-pointer rounded-lg px-3 py-2 text-red-600">
                      <LogOut className="size-4" /><span>Sair de todos os dispositivos</span>
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export interface ShellUserProps {
  userName?: string;
  userEmail?: string;
  userAvatarUrl?: string;
  profileHref?: string;
  settingsHref?: string;
  isAdmin?: boolean;
}

type AccountProfileState =
  | { status: 'loading' }
  | { status: 'authenticated'; name: string; email: string }
  | { status: 'visitor' }
  | { status: 'error' };

function ShellContent({
  children,
  userName,
  userEmail,
  userAvatarUrl,
  profileHref = '/perfil',
  settingsHref = '/perfil',
  isAdmin = false,
}: { children: ReactNode } & ShellUserProps) {
  const path = usePathname();
  const router = useRouter();
  const { navigate, state, filters } = useAnalytics();
  const protectedNavigate = useProtectedNavigate();
  const [search, setSearch] = useState(false);
  const [themeDialogOpen, setThemeDialogOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [revokeAllDialogOpen, setRevokeAllDialogOpen] = useState(false);
  const [accountProfile, setAccountProfile] = useState<AccountProfileState>({ status: 'loading' });
  const { state: sidebarState, isMobile, openMobile, setOpenMobile } = useSidebar();
  const isOverview = path === '/analitico';

  useEffect(() => {
    let active = true;
    fetch('/api/accounts/me', { cache: 'no-store' })
      .then(async (response) => {
        if (response.status === 401) return { status: 'visitor' } as const;
        if (!response.ok) throw new Error('Perfil indisponível');
        const data = await response.json() as { name?: unknown; email?: unknown };
        if (typeof data.name !== 'string' || typeof data.email !== 'string') throw new Error('Resposta de perfil inválida');
        return { status: 'authenticated', name: data.name, email: data.email } as const;
      })
      .then((profile) => { if (active) setAccountProfile(profile); })
      .catch(() => { if (active) setAccountProfile({ status: 'error' }); });
    
    return () => { active = false; };
  }, []);

  const resolvedName = userName ?? (accountProfile.status === 'authenticated'
    ? accountProfile.name
    : accountProfile.status === 'loading' ? 'Carregando perfil...' : accountProfile.status === 'visitor' ? 'Visitante' : 'Perfil indisponível');
  const resolvedEmail = userEmail ?? (accountProfile.status === 'authenticated'
    ? accountProfile.email
    : accountProfile.status === 'loading' ? 'Carregando...' : accountProfile.status === 'visitor' ? 'Acesso público' : 'Não foi possível carregar');
  const userInitials = getInitials(resolvedName);
  // Sem sessão, o menu oferece entrar ou criar conta em vez de opções de quem está logado.
  const isVisitor = !userName && accountProfile.status === 'visitor';
  const loginHref = `/login?returnTo=${encodeURIComponent(path)}`;
  const openProfileFromShell = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    const destination = new URL(profileHref, window.location.origin);
    destination.searchParams.set('returnTo', `${window.location.pathname}${window.location.search}`);
    router.push(`${destination.pathname}${destination.search}`);
  };

  const handleLogout = async (scope: 'current' | 'all') => {
    setIsLoggingOut(true);
    try {
      const response = await fetch(`/api/session/${scope}`, { method: 'DELETE', cache: 'no-store' });
      if (!response.ok) {
        const body = await response.json().catch(() => null) as { message?: unknown } | null;
        throw new Error(typeof body?.message === 'string' ? body.message : 'Não foi possível encerrar a sessão. Tente novamente.');
      }
      setRevokeAllDialogOpen(false);
      router.replace('/login');
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Não foi possível encerrar a sessão. Tente novamente.');
    } finally {
      setIsLoggingOut(false);
    }
  };

  const current = path.startsWith('/analytics/empenhos/')
    ? NAV.find((item) => item.path === '/analitico/empenhos')!
    : path.startsWith('/analytics/fornecedores/')
    ? NAV.find((item) => item.path === '/analitico/fornecedores')!
    : path.startsWith(PLANS_PAGE.path)
    ? PLANS_PAGE
    : NAV.find((item) => item.path === '/analitico' ? path === item.path : path.startsWith(item.path)) ?? NAV[0];

  useEffect(() => {
    const listener = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        if (state === 'loading') return;
        setSearch((v) => !v);
      }
    };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, [state]);

  const go = (path: string) => {
    if (state === 'loading') return;
    navigate(path);
    setSearch(false);
  };

  const openMunicipality = (name: string) => {
    if (state === 'loading') return;
    const code = TCE_MUNICIPALITIES.find((item) => normalizeMunicipality(item.name) === normalizeMunicipality(name))?.code;
    if (!code) return;
    const params = new URLSearchParams({ municipality_tce_code: code, start_date: filters.start, end_date: filters.end });
    void protectedNavigate(`/analitico/municipios?${params}`);
    setSearch(false);
  };

  return (
    <>
      <Navigation
        profileHref={isVisitor ? loginHref : profileHref}
        settingsHref={settingsHref}
        userName={resolvedName}
        userEmail={resolvedEmail}
        userAvatarUrl={userAvatarUrl}
        userInitials={userInitials}
        isAdmin={isAdmin}
        isVisitor={isVisitor}
        loginHref={loginHref}
        isLoggingOut={isLoggingOut}
        onOpenThemes={() => { setOpenMobile(false); setThemeDialogOpen(true); }}
        onLogout={(scope) => { setOpenMobile(false); void handleLogout(scope); }}
        onLogoutAll={() => { setOpenMobile(false); setRevokeAllDialogOpen(true); }}
      />
      <SidebarInset className="analytics-main-panel min-w-0 overflow-clip">
        <header className={`analytics-topbar ${isOverview ? 'analytics-topbar-overview' : ''} sticky top-0 z-20 flex min-h-(--header-height) flex-wrap items-center gap-3 px-4 py-3 sm:px-6`}>
          <SidebarTrigger
            aria-label={isMobile
              ? openMobile ? 'Fechar navegação' : 'Abrir navegação'
              : sidebarState === 'expanded' ? 'Recolher navegação' : 'Expandir navegação'}
            title={isMobile
              ? openMobile ? 'Fechar navegação (Ctrl+B)' : 'Abrir navegação (Ctrl+B)'
              : sidebarState === 'expanded' ? 'Recolher navegação (Ctrl+B)' : 'Expandir navegação (Ctrl+B)'}
            className="size-10 shrink-0 rounded-lg border border-border bg-muted text-foreground md:hidden"
          />
          <Separator orientation="vertical" className="h-5! md:hidden" />
          <Link href="/" className="analytics-topbar-brand flex min-w-0 items-center md:hidden" aria-label="MonitoraME início">
            <Image src="/brand/default-text-dark.svg" alt="MonitoraME" width={144} height={24} className="analytics-topbar-logo analytics-logo-light" />
            <Image src="/brand/light-horizontal-logo.svg" alt="MonitoraME" width={144} height={24} className="analytics-topbar-logo analytics-logo-dark" />
          </Link>
          <SidebarTrigger
            aria-label={sidebarState === 'expanded' ? 'Recolher navegação' : 'Expandir navegação'}
            title="Alternar navegação (Ctrl+B)"
            className="hidden size-9 shrink-0 rounded-lg border border-border bg-background text-foreground md:inline-flex"
          />
          <div className="analytics-breadcrumb hidden min-w-0 flex-col gap-0.5 md:flex">
            <div className="flex items-center gap-2 text-sm">
              <span className="text-muted-foreground">Análises públicas</span>
              <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />
              <strong className="truncate text-foreground/80">{current.label}</strong>
            </div>
          </div>

          <div className="analytics-topbar-actions flex items-center gap-3">
            {path === '/analitico' && (
              <>
                <Button variant="outline" size="icon" className="analytics-top-action size-11" aria-label="Compartilhar recorte" title="Compartilhar recorte" onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(window.location.href);
                    toast.success('Link com o recorte copiado.');
                  } catch {
                    toast.error('Não foi possível copiar o link.');
                  }
                }}>
                  <Share2 className="size-4" />
                </Button>
              </>
            )}
            <Button asChild variant="outline" size="icon" className="analytics-home-action hidden size-11 md:inline-flex">
              <Link href="/" aria-label="Voltar ao início" title="Voltar ao início">
                <House className="size-4 text-muted-foreground" aria-hidden="true" />
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Buscar no MonitoraME"
              title="Buscar no MonitoraME"
              className="analytics-top-action size-11 border border-border bg-muted"
              disabled={state === 'loading'}
              onClick={() => setSearch(true)}
            >
              <Search className="size-4" />
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Abrir menu do perfil do usuário"
                  className="hidden items-center gap-2.5 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 focus-visible:outline-none data-[state=open]:bg-slate-100 dark:hover:bg-white/10 dark:focus-visible:ring-blue-400 dark:focus-visible:ring-offset-background dark:data-[state=open]:bg-white/10 md:flex"
                >
                  <Avatar className="size-9 border border-slate-200 dark:border-white/15">
                    {userAvatarUrl && <AvatarImage src={userAvatarUrl} alt={resolvedName} />}
                    <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                      {userInitials}
                    </AvatarFallback>
                  </Avatar>

                  <div className="hidden flex-col leading-tight xl:flex">
                    <span className="max-w-40 truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                      {resolvedName}
                    </span>
                    <span className="max-w-40 truncate text-xs text-slate-500 dark:text-slate-400">
                      {resolvedEmail}
                    </span>
                  </div>
                </button>
              </DropdownMenuTrigger>

              <DropdownMenuContent
                align="end"
                sideOffset={8}
                className="w-60 rounded-xl border border-slate-200 bg-white p-1.5 text-slate-800 shadow-md dark:border-white/10 dark:bg-popover dark:text-slate-100"
              >
                <DropdownMenuLabel className="px-3 py-2 font-normal">
                  <div className="flex flex-col space-y-0.5">
                    <p className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                      {resolvedName}
                    </p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {resolvedEmail}
                    </p>
                  </div>
                </DropdownMenuLabel>

                <DropdownMenuSeparator className="my-1 bg-slate-200/80 dark:bg-white/10" />

                {isVisitor ? (
                  <DropdownMenuGroup>
                    <DropdownMenuItem
                      asChild
                      className="cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-blue-600 focus:bg-blue-50 focus:text-blue-700 dark:text-blue-300 dark:focus:bg-blue-500/15 dark:focus:text-blue-200"
                    >
                      <Link href={loginHref}>
                        <LogIn className="h-4 w-4 text-blue-600 dark:text-blue-300" aria-hidden="true" />
                        <span>Entrar</span>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      asChild
                      className="cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-slate-700 focus:bg-slate-100 focus:text-slate-900 dark:text-slate-200 dark:focus:bg-white/10 dark:focus:text-slate-50"
                    >
                      <Link href="/register">
                        <UserPlus className="h-4 w-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                        <span>Criar conta</span>
                      </Link>
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                ) : (
                <>
                <DropdownMenuGroup>
                  <DropdownMenuItem
                    asChild
                    className="cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-slate-700 focus:bg-slate-100 focus:text-slate-900 dark:text-slate-200 dark:focus:bg-white/10 dark:focus:text-slate-50"
                  >
                    <Link href={profileHref} onClick={openProfileFromShell}>
                      <User className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                      <span>Meu Perfil</span>
                    </Link>
                  </DropdownMenuItem>

                  <DropdownMenuItem
                    onSelect={() => setThemeDialogOpen(true)}
                    className="cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-slate-700 focus:bg-slate-100 focus:text-slate-900 dark:text-slate-200 dark:focus:bg-white/10 dark:focus:text-slate-50"
                  >
                    <Palette className="h-4 w-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                    <span>Temas</span>
                  </DropdownMenuItem>

                  {isAdmin && (
                    <DropdownMenuItem
                      asChild
                      className="cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-blue-600 focus:bg-blue-50 focus:text-blue-700 dark:text-blue-300 dark:focus:bg-blue-500/15 dark:focus:text-blue-200"
                    >
                      <Link href="/admin">
                        <Shield className="h-4 w-4 text-blue-600 dark:text-blue-300" aria-hidden="true" />
                        <span>Painel Administrativo</span>
                      </Link>
                    </DropdownMenuItem>
                  )}

                  <DropdownMenuItem
                    asChild
                    className="cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-slate-700 focus:bg-slate-100 focus:text-slate-900 dark:text-slate-200 dark:focus:bg-white/10 dark:focus:text-slate-50"
                  >
                    <Link href={settingsHref}>
                      <Settings className="h-4 w-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                      <span>Configurações</span>
                    </Link>
                  </DropdownMenuItem>
                </DropdownMenuGroup>

                <DropdownMenuSeparator className="my-1 bg-slate-200/80 dark:bg-white/10" />

                <DropdownMenuItem
                  disabled={isLoggingOut}
                  onSelect={() => void handleLogout('current')}
                  className="cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:text-red-700 focus:bg-red-50 focus:text-red-700 [&_svg]:text-red-600!"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>{isLoggingOut ? 'Saindo...' : 'Sair'}</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  disabled={isLoggingOut}
                  onSelect={() => setRevokeAllDialogOpen(true)}
                  className="cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:text-red-700 focus:bg-red-50 focus:text-red-700 [&_svg]:text-red-600!"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>Sair de todos os dispositivos</span>
                </DropdownMenuItem>
                </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <div id="main-content" tabIndex={-1} className="analytics-page-content page-content flex flex-col outline-none">
          {children}
          <footer className="analytics-footer mt-auto pt-10 text-sm text-muted-foreground">
            <div className="flex flex-col gap-4 border-t py-5 lg:flex-row lg:items-center lg:justify-between">
              <nav aria-label="Navegação do rodapé" className="flex flex-wrap items-center gap-x-5 gap-y-2">
                {[['Visão geral', '/analitico'], ['Despesas', '/analitico/empenhos'], ['Fornecedores', '/analitico/fornecedores'], ['Metodologia', '/analitico/metodologia']].map(([label, href]) => <Button key={href} variant="link" disabled={state === 'loading'} className="min-h-11 p-0 text-sm font-normal text-muted-foreground hover:text-primary" onClick={() => navigate(href)}>{label}</Button>)}
              </nav>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <span className="font-medium text-foreground">Fontes:</span>
                <a href="https://www.tce.ce.gov.br/" target="_blank" rel="noreferrer" className="transition-colors hover:text-primary">TCE Ceará</a>
                <a href="https://pncp.gov.br/app/" target="_blank" rel="noreferrer" className="transition-colors hover:text-primary">PNCP</a>
                <a href="https://www.gov.br/receitafederal/pt-br" target="_blank" rel="noreferrer" className="transition-colors hover:text-primary">Receita Federal</a>
                <span className="hidden h-4 w-px bg-border sm:block" aria-hidden />
                <a href="mailto:contato@monitorame.tech" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 transition-colors hover:text-primary"><MailIcon className="size-3.5" />Contato</a>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t py-4 text-sm text-muted-foreground">
              <span>© {new Date().getFullYear()} MonitoraME</span>
              <span>Ceará, Brasil · Dados públicos de fontes oficiais</span>
            </div>
          </footer>
        </div>
      </SidebarInset>

      {state === 'loading' && <LoadingState label="Carregando módulo analítico" />}

      <CommandDialog
        open={search}
        onOpenChange={setSearch}
        title="Buscar no MonitoraME"
        description="Encontre telas, municípios e fornecedores da demonstração."
      >
        <CommandInput placeholder="Buscar tela, município ou fornecedor..." />
        <CommandList>
          <CommandEmpty>Nenhum resultado encontrado.</CommandEmpty>
          <CommandGroup heading="Navegação">
            {NAV.map((n) => (
              <CommandItem key={n.path} onSelect={() => go(n.path)}>
                <n.icon className="size-4" />
                {n.label}
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Municípios">
            {MUNICIPALITIES.map((m) => (
              <CommandItem
                key={m.id}
                value={m.name + ' ' + m.id}
                onSelect={() => openMunicipality(m.name)}
              >
                <MapPinned className="size-4" />
                {m.name}
                <span className="text-xs text-muted-foreground ml-auto">CE</span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Fornecedores">
            {SUPPLIERS.map((s) => (
              <CommandItem
                key={s.id}
                value={s.id + ' ' + s.name + ' ' + s.cnpj}
                onSelect={() => go('/analitico/fornecedores/' + s.id)}
              >
                <Building2 className="size-4" />
                {s.name}
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>

      <ThemeCustomizerDialog open={themeDialogOpen} onOpenChange={setThemeDialogOpen} />

      <AlertDialog open={revokeAllDialogOpen} onOpenChange={(open) => { if (!isLoggingOut) setRevokeAllDialogOpen(open); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Sair de todos os dispositivos?</AlertDialogTitle>
            <AlertDialogDescription>
              Sua conta será desconectada deste e de todos os outros aparelhos em que você entrou, como celular ou outro computador. Use se perdeu um aparelho ou entrou em um computador compartilhado.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isLoggingOut}>Cancelar</AlertDialogCancel>
            <Button variant="destructive" disabled={isLoggingOut} onClick={() => void handleLogout('all')}>
              {isLoggingOut ? 'Saindo...' : 'Sair de todos'}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

    </>
  );
}

export function AppShell({ children, ...userProps }: { children: ReactNode } & ShellUserProps) {
  return (
    <>
      <a className="skip-link" href="#main-content">
        Pular para o conteúdo
      </a>
      <div className="analytics-stage"><SidebarProvider
        className="analytics-shell-scale analytics-window"
        style={
          {
            '--sidebar-width': 'var(--sidebar-size)',
            '--sidebar-width-icon': 'var(--rail-size)',
            '--sidebar-height': '100svh',
          } as CSSProperties
        }
      >
        <ShellContent {...userProps}>{children}</ShellContent>
      </SidebarProvider></div>
    </>
  );
}
