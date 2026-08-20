import UserInfo from "@/components/user-info"


export const metadata = { title: "메인화면" }

export default function DashboardPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <UserInfo/>
    </main>
  )
}
