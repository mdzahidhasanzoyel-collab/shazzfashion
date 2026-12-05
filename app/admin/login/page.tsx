import LoginForm from "./login-form"

export default function AdminLoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#faf7f8] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-[#eee2e7] bg-white p-8 shadow-xl shadow-[#873b5a]/5">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#873b5a] text-2xl font-bold text-white">
            S
          </div>
          <p className="text-xs font-bold uppercase tracking-[0.28em] text-[#873b5a]">
            SHAZZ FASHION
          </p>
          <h1 className="mt-3 text-2xl font-bold text-gray-950">
            Admin Portal
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Sign in to manage your store
          </p>
        </div>

        <LoginForm />

        <p className="mt-8 text-center text-xs text-gray-400">
          Secure administration · SHAZZ Fashion
        </p>
      </div>
    </main>
  )
}