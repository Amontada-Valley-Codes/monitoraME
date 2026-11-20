"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  ArrowLeft,
  Building2,
  ChevronDown,
  LogOut,
  Menu,
  Settings,
  User,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"

export interface AppHeaderProps {
  userName?: string
  accountType?: string
  userEmail?: string
  profileHref?: string
  settingsHref?: string
}

export function AppHeader({
  userName = "Carlos Silva",
  accountType = "Conta Pessoal",
  userEmail = "carlos.silva@empresa.com.br",
  profileHref = "/perfil",
  settingsHref = "/perfil",
}: AppHeaderProps) {
  const router = useRouter()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  const handleLogout = async () => {
    setIsLoggingOut(true)
    try {
      await fetch("/api/session", { method: "DELETE" })
    } catch {
      // Ignora erro de rede no encerramento local da sessão
    } finally {
      setMobileMenuOpen(false)
      router.replace("/login")
      router.refresh()
    }
  }

  return (
    <header className="sticky top-0 z-50 flex h-16 w-full items-center border-b border-border bg-background/95 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-background/85">
      <div className="mx-auto flex w-full max-w-[1400px] items-center justify-between px-4 sm:px-6">
        {/* Identidade visual / Marca */}
        <Link
          href="/"
          className="flex items-center gap-3 rounded-lg focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
          aria-label="MonitoraME — Página inicial"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary shadow-xs">
            <Building2 className="h-5 w-5 text-white" aria-hidden="true" />
          </div>
          <span className="text-lg font-bold tracking-tight text-foreground">
            MonitoraME
          </span>
        </Link>

        {/* Navegação Desktop */}
        <div className="hidden items-center gap-6 md:flex">
          <Link
            href="/"
            className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Voltar ao MonitoraME
          </Link>

          <div className="border-l border-slate-200 pl-6">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Abrir menu do perfil do usuário"
                  className="group flex items-center gap-3 rounded-xl border border-transparent p-1.5 text-left transition-all hover:border-border hover:bg-muted/80 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none data-[state=open]:border-border data-[state=open]:bg-muted"
                >
                  <div className="text-right">
                    <p className="text-sm font-semibold leading-tight text-foreground">
                      {userName}
                    </p>
                    <p className="text-xs text-muted-foreground">{accountType}</p>
                  </div>

                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-primary/20 bg-primary/10 text-primary transition-colors group-hover:border-primary/30 group-hover:bg-primary/15">
                    <User className="h-5 w-5" aria-hidden="true" />
                  </div>

                  <ChevronDown
                    className="h-4 w-4 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180 group-hover:text-foreground"
                    aria-hidden="true"
                  />
                </button>
              </DropdownMenuTrigger>

              <DropdownMenuContent
                align="end"
                sideOffset={8}
                className="w-64 rounded-xl border-border bg-popover p-1.5 text-popover-foreground shadow-sm"
              >
                <DropdownMenuLabel className="px-3 py-2.5 font-normal">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-primary/20 bg-primary/10 text-primary">
                      <User className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {userName}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {userEmail}
                      </p>
                    </div>
                  </div>
                </DropdownMenuLabel>

                <DropdownMenuSeparator className="my-1 bg-border" />

                <DropdownMenuGroup>
                  <DropdownMenuItem
                    asChild
                    className="cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-foreground focus:bg-accent focus:text-accent-foreground"
                  >
                    <Link href={profileHref}>
                      <User className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                      <span>Meu Perfil</span>
                    </Link>
                  </DropdownMenuItem>

                  <DropdownMenuItem
                    asChild
                    className="cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-foreground focus:bg-accent focus:text-accent-foreground"
                  >
                    <Link href={settingsHref}>
                      <Settings className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                      <span>Configurações e Preferências</span>
                    </Link>
                  </DropdownMenuItem>
                </DropdownMenuGroup>

                <DropdownMenuSeparator className="my-1 bg-border" />

                <DropdownMenuItem
                  variant="destructive"
                  disabled={isLoggingOut}
                  onSelect={handleLogout}
                  className="cursor-pointer rounded-lg px-3 py-2 text-sm font-medium"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>{isLoggingOut ? "Saindo..." : "Encerrar sessão"}</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Navegação Mobile (Menu Hambúrguer) */}
        <div className="flex items-center md:hidden">
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Abrir menu de navegação e perfil"
                className="h-10 w-10 rounded-lg border-border bg-background text-foreground shadow-2xs hover:bg-muted hover:text-foreground"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </Button>
            </SheetTrigger>

            <SheetContent
              side="right"
              className="flex w-full max-w-xs flex-col border-l border-border bg-background p-0 text-foreground"
            >
              <SheetHeader className="border-b border-border px-5 py-4 text-left">
                <SheetTitle className="flex items-center gap-2.5 text-base font-bold text-foreground">
                  <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary">
                    <Building2 className="h-4 w-4 text-white" aria-hidden="true" />
                  </span>
                  MonitoraME
                </SheetTitle>
                <SheetDescription className="text-xs text-muted-foreground">
                  Acesso à sua conta e navegação da plataforma.
                </SheetDescription>
              </SheetHeader>

              <div className="flex flex-1 flex-col justify-between p-4">
                <div className="space-y-4">
                  {/* Resumo do utilizador autenticado */}
                  <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/70 p-3.5 shadow-2xs">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-primary/20 bg-primary/10 text-primary">
                      <User className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {userName}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {accountType}
                      </p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {userEmail}
                      </p>
                    </div>
                  </div>

                  {/* Ações de Perfil e Navegação */}
                  <nav aria-label="Menu do usuário" className="space-y-1">
                    <p className="px-2 pb-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                      Minha Conta
                    </p>

                    <SheetClose asChild>
                      <Link
                        href={profileHref}
                        className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-accent hover:text-accent-foreground active:bg-accent/80"
                      >
                        <User className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                        <span>Meu Perfil</span>
                      </Link>
                    </SheetClose>

                    <SheetClose asChild>
                      <Link
                        href={settingsHref}
                        className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted hover:text-foreground active:bg-muted/80"
                      >
                        <Settings className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                        <span>Configurações e Preferências</span>
                      </Link>
                    </SheetClose>

                    <div className="my-2 h-px bg-border" aria-hidden="true" />

                    <p className="px-2 pt-1 pb-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                      Navegação
                    </p>

                    <SheetClose asChild>
                      <Link
                        href="/"
                        className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:bg-muted/80"
                      >
                        <ArrowLeft className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                        <span>Voltar ao MonitoraME</span>
                      </Link>
                    </SheetClose>
                  </nav>
                </div>

                {/* Rodapé do Menu Mobile */}
                <div className="border-t border-border pt-3">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isLoggingOut}
                    onClick={handleLogout}
                    className="min-h-11 w-full justify-start gap-3 rounded-xl border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span>{isLoggingOut ? "Saindo..." : "Encerrar sessão"}</span>
                  </Button>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}
