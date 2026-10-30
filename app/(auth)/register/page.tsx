import Image from "next/image"
import Link from "next/link"
import { cookies } from "next/headers"
import type { Metadata } from "next"

import { RegisterForm } from "@/components/register-form"
import { apiService, ApiError } from "@/features/auth/services/auth.service"
import type { AuthFormData } from "@/features/auth/schemas/auth.schema"

export const metadata: Metadata = {
  title: "Criar conta | MonitoraME",
  description: "Crie sua conta MonitoraME.",
}

export default function RegisterPage() {
  async function handleRegister(data: AuthFormData) {
    "use server"
    try {
      await apiService.registerPerson({
        name: data.name,
        cpf: data.cpf.replace(/\D/g, ""),
        email: data.email,
        password: data.senha,
      })
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) throw new Error("E-mail ou CPF já cadastrado.")
      if (error instanceof ApiError) throw new Error(error.message)
      throw error
    }

    try {
      const { accessToken, refreshToken } = await apiService.login({ email: data.email, password: data.senha })
      const cookieStore = await cookies()
      const cookieOptions = { httpOnly: true, secure: process.env.NODE_ENV === "production", path: "/", sameSite: "lax" as const }
      cookieStore.set({ name: "access_token", value: accessToken, ...cookieOptions, maxAge: 60 * 15 })
      cookieStore.set({ name: "refresh_token", value: refreshToken, ...cookieOptions, maxAge: 60 * 60 * 24 * 7 })
    } catch {
      return { loginRequired: true }
    }
  }

  return (
    <main className="grid min-h-svh grid-cols-1 overflow-x-hidden bg-background p-4 sm:p-5 lg:h-svh lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-4 lg:overflow-y-auto">
      <section className="flex min-h-[calc(100svh-2rem)] flex-col px-2 py-3 sm:px-6 sm:py-5 lg:min-h-0 lg:px-8 xl:px-12" aria-label="Criar conta no MonitoraME">
        <Link href="/" aria-label="MonitoraME — página inicial" className="mx-auto inline-flex w-fit items-center lg:mx-0">
          <Image src="/brand/default-text-dark.svg" alt="" width={193} height={24} priority className="h-6 w-auto dark:hidden" />
          <Image src="/brand/light-horizontal-logo.svg" alt="" width={193} height={24} priority className="hidden h-6 w-auto dark:block" />
        </Link>
        <div className="flex flex-1 items-center justify-center py-5">
          <RegisterForm onSubmitAction={handleRegister} />
        </div>
        <p className="text-center text-xs text-muted-foreground lg:text-left">Cadastro seguro na plataforma MonitoraME.</p>
      </section>

      <aside className="relative hidden min-h-0 overflow-hidden rounded-xl border border-border bg-muted/40 p-7 sm:p-9 lg:flex lg:flex-col lg:justify-between xl:p-11" aria-label="Visão das compras públicas">
        <div className="relative z-10 flex items-center justify-between">
          <span className="text-xs font-semibold tracking-[0.12em] text-foreground">MONITORAME</span>
          <span className="rounded-full border border-border bg-background/80 px-3 py-1.5 text-xs text-muted-foreground">Ceará</span>
        </div>
        <div className="absolute inset-0 flex items-center justify-center px-5 py-16" aria-hidden="true">
          <svg viewBox="0 0 640 520" fill="none" className="h-full max-h-[min(70vh,34rem)] w-full max-w-[42rem]" role="presentation">
            <path d="M75 365 180 285l82 48 100-142 91 72 112-110" stroke="currentColor" className="text-primary/30" strokeWidth="2" />
            <path d="M75 365 180 285l82 48 100-142 91 72 112-110v213H75V365Z" fill="currentColor" className="text-primary/[0.06]" />
            <path d="M75 397h490M75 345h490M75 293h490M75 241h490" stroke="currentColor" className="text-border" strokeWidth="1" />
            <path d="M118 365v-58h42v58m56 0v-96h42v96m56 0V263h42v102m57 0v-139h42v139m57 0v-78h42v78" fill="currentColor" className="text-primary/15" />
            <path d="M139 307v58m78-96v96m78-102v102m78-139v139m78-78v78" stroke="currentColor" className="text-primary/50" strokeWidth="2" />
            <circle cx="180" cy="285" r="6" fill="currentColor" className="text-primary" /><circle cx="262" cy="333" r="6" fill="currentColor" className="text-primary" /><circle cx="362" cy="191" r="6" fill="currentColor" className="text-primary" /><circle cx="453" cy="263" r="6" fill="currentColor" className="text-primary" /><circle cx="565" cy="153" r="6" fill="currentColor" className="text-primary" />
            <rect x="82" y="105" width="176" height="84" rx="12" fill="var(--background)" stroke="var(--border)" /><path d="M102 130h66m-66 15h112" stroke="currentColor" className="text-muted-foreground/35" strokeWidth="5" strokeLinecap="round" /><path d="M102 169h29" stroke="currentColor" className="text-primary" strokeWidth="8" strokeLinecap="round" />
            <rect x="393" y="330" width="171" height="78" rx="12" fill="var(--background)" stroke="var(--border)" /><circle cx="419" cy="369" r="14" fill="currentColor" className="text-primary/15" /><path d="M445 361h95m-95 15h67" stroke="currentColor" className="text-muted-foreground/35" strokeWidth="5" strokeLinecap="round" />
          </svg>
        </div>
        <div className="relative z-10 max-w-sm">
          <p className="text-sm font-medium text-foreground">Transparência que aproxima.</p>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">Dados de compras públicas para revelar oportunidades e fortalecer negócios locais.</p>
        </div>
      </aside>
    </main>
  )
}
