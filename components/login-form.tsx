"use client"

import { useState } from "react"
import Link from "next/link"
import { Eye, EyeOff, LoaderCircle } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

interface LoginFormProps {
  onSubmitAction: (formData: FormData) => void | Promise<void>
  returnTo?: string
}

export function LoginForm({ onSubmitAction, returnTo = "/assinatura" }: LoginFormProps) {
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(formData: FormData) {
    setIsSubmitting(true)
    try {
      await onSubmitAction(formData)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível entrar. Tente novamente.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-100">
      <div className="mb-7 text-center sm:mb-8">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-[1.75rem]">
          Acesse sua conta
        </h1>
        <p className="mt-2 text-sm leading-5 text-muted-foreground">
          Entre para acompanhar oportunidades ou dados públicos.
        </p>
      </div>

      <form action={handleSubmit} className="space-y-4">
        <input type="hidden" name="returnTo" value={returnTo} />
        <div className="space-y-2">
          <label htmlFor="email" className="text-sm font-medium text-foreground">E-mail</label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="email@exemplo.com"
            required
            className="h-11 rounded-lg bg-background"
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="password" className="text-sm font-medium text-foreground">Senha</label>
          <div className="relative">
            <Input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Digite sua senha"
              required
              className="h-11 rounded-lg bg-background pr-11"
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
              className="absolute right-1.5 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </div>

        <Button
          type="submit"
          className="h-11 w-full rounded-lg text-sm font-semibold"
          variant="secondary"
          disabled={
            isSubmitting}>{isSubmitting ? <><LoaderCircle
              className="size-4 animate-spin" />Entrando...</> : "Entrar"}
        </Button>
      </form>

      <div className="my-5 flex items-center gap-3 sm:my-6" aria-hidden="true">
        <span className="h-px flex-1 bg-border" />
        <span className="text-xs text-muted-foreground">ou</span>
        <span className="h-px flex-1 bg-border" />
      </div>

      <Button
        type="button"
        variant="outline"
        className="h-11 w-full gap-3 rounded-lg bg-background text-sm font-medium"
        onClick={() => toast.info("O acesso com Google ainda não está habilitado.")}
      >
        <svg aria-hidden="true" viewBox="0 0 48 48" className="size-4.5">
          <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.8 6.1-15Z" />
          <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.8l-6.6-5.1c-1.8 1.2-4.1 2-6.9 2-5.3 0-9.8-3.6-11.4-8.4H5.8v5.3A20 20 0 0 0 24 44Z" />
          <path fill="#FBBC05" d="M12.6 27.7a12 12 0 0 1 0-7.4V15H5.8a20 20 0 0 0 0 18l6.8-5.3Z" />
          <path fill="#EA4335" d="M24 11.9c3 0 5.7 1 7.8 3.1l5.8-5.8A19.4 19.4 0 0 0 24 4 20 20 0 0 0 5.8 15l6.8 5.3c1.6-4.8 6.1-8.4 11.4-8.4Z" />
        </svg>
        Continuar com Google
      </Button>

      <p className="mt-5 text-center text-sm text-muted-foreground">
        Ainda não tem uma conta?{" "}
        <Link href="/register" className="font-medium text-primary underline-offset-4 hover:underline">Criar conta</Link>
      </p>
    </div>
  )
}
