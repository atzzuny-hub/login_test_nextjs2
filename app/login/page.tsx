import LoginForm from "@/components/login-form";

export const metadata = { title: "로그인" }

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <LoginForm/>
    </main>
  )
}
