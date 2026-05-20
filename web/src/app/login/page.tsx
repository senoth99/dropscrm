import LoginForm from './LoginForm'

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-6">
      <img src="/optimize.gif" alt="CASHER" className="mb-10 h-16 object-contain" />
      <div className="card w-full max-w-sm p-8">
        <p className="label-caps mb-6 text-center">Панель управления дропами</p>
        <LoginForm />
      </div>
    </div>
  )
}
