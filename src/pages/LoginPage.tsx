import * as React from "react"
import { LogInIcon } from "lucide-react"
import { Navigate, useLocation } from "react-router-dom"
import { FirebaseError } from "firebase/app"

import { useAuth } from "@/contexts/AuthContext"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldContent, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

function authErrorMessage(error: unknown): string {
  if (error instanceof FirebaseError) {
    if (
      error.code === "auth/invalid-credential" ||
      error.code === "auth/invalid-email" ||
      error.code === "auth/user-not-found" ||
      error.code === "auth/wrong-password"
    ) {
      return "E-mail ou senha inválidos."
    }
  }
  return "Não foi possível entrar. Tente novamente."
}

export function LoginPage() {
  const { user, login } = useAuth()
  const location = useLocation()
  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [error, setError] = React.useState("")
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  if (user) {
    const redirectTo =
      (location.state as { from?: string } | null)?.from ?? "/"
    return <Navigate to={redirectTo} replace />
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    setIsSubmitting(true)
    try {
      await login(email, password)
    } catch (submitError) {
      setError(authErrorMessage(submitError))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-sm flex-1 items-center justify-center px-4 py-8">
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="text-xl">Entrar</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit}>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="email">E-mail</FieldLabel>
                <FieldContent>
                  <Input
                    id="email"
                    type="email"
                    autoComplete="username"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                  />
                </FieldContent>
              </Field>
              <Field data-invalid={!!error}>
                <FieldLabel htmlFor="password">Senha</FieldLabel>
                <FieldContent>
                  <Input
                    id="password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                  />
                  <FieldError>{error}</FieldError>
                </FieldContent>
              </Field>
              <Tooltip>
                <TooltipTrigger
                  render={<Button type="submit" disabled={isSubmitting} />}
                >
                  {isSubmitting ? <Spinner /> : <LogInIcon data-icon="inline-start" />}
                  {isSubmitting ? "Entrando..." : "Entrar"}
                </TooltipTrigger>
                <TooltipContent>Acessar com e-mail e senha</TooltipContent>
              </Tooltip>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
