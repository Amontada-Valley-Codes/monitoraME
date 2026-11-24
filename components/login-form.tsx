"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { Eye, EyeOff, LoaderCircle } from "lucide-react"
import { toast } from "sonner"
import { isRedirectError } from "next/dist/client/components/redirect-error"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

interface LoginFormProps {
  onSubmitAction: (formData: FormData) => void | Promise<void | { success: false; message: string }>
  returnTo?: string
}

export function LoginForm({ onSubmitAction, returnTo = "" }: LoginFormProps) {
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsSubmitting(true)
    try {
      const formData = new FormData(event.currentTarget)
      formData.set("email", email)
      formData.set("password", password)
      const result = await onSubmitAction(formData)
      if (result && !result.success) toast.error(result.message)
    } catch (error) {
      if (isRedirectError(error)) throw error
      toast.error("Não foi possível entrar agora. Tente novamente em instantes.")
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

      <form onSubmit={handleSubmit} className="space-y-4">
        <input type="hidden" name="returnTo" value={returnTo} />
        <div className="space-y-2">
          <label htmlFor="email" className="text-sm font-medium text-foreground">E-mail</label>
          <Input
            id="email"
            name="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            type="email"
            autoComplete="email"
            placeholder="email@exemplo.com"
            required
            className="h-11 rounded-lg bg-[var(--field)]"
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="password" className="text-sm font-medium text-foreground">Senha</label>
          <div className="relative">
            <Input
              id="password"
              name="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Digite sua senha"
              required
              className="h-11 rounded-lg bg-[var(--field)] pr-11"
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
          variant="default"
          disabled={
            isSubmitting}>{isSubmitting ? <><LoaderCircle
              className="size-4 animate-spin" />Entrando...</> : "Entrar"}
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-muted-foreground">
        Ainda não tem uma conta?{" "}
        <Link href="/register" className="font-medium text-primary underline-offset-4 hover:underline">Criar conta</Link>
      </p>
    </div>
  )
}
