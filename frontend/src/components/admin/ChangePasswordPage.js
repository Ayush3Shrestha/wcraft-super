import { useState } from "react"
import { Check, Eye, EyeOff, KeyRound, Loader2 } from "lucide-react"
import { Button } from "../ui/button"
import { Input } from "../ui/input"
import ApiService from "../../services/apiService"
import { getAdminUser, saveAdminSession } from "../../services/adminAuth"
import { Alert, PageHeader } from "./adminUi"

const MIN_LENGTH = 10

// Same checks the server makes, shown as a live checklist
function checks(password, current, username) {
  const lower = password.toLowerCase()
  return [
    { ok: password.length >= MIN_LENGTH, text: `At least ${MIN_LENGTH} characters` },
    { ok: password.length > 0 && password !== current, text: "Different from your current password" },
    { ok: password.length > 0 && !(username && lower.includes(username.toLowerCase())), text: "Doesn't contain your username" },
    { ok: /[a-zA-Z]/.test(password) && /[^a-zA-Z]/.test(password), text: "Mixes letters with numbers or symbols (recommended)", optional: true },
  ]
}

function PasswordField({ id, label, value, onChange, autoComplete, error }) {
  const [shown, setShown] = useState(false)
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-gray-700">
        {label}
      </label>
      <div className="relative">
        <Input
          id={id}
          type={shown ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          className="pr-10"
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        <button
          type="button"
          onClick={() => setShown((s) => !s)}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-gray-500 hover:text-gray-900"
          aria-label={shown ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
        >
          {shown ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-1 text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  )
}

export default function ChangePasswordPage() {
  const admin = getAdminUser() || {}
  const [current, setCurrent] = useState("")
  const [next, setNext] = useState("")
  const [confirm, setConfirm] = useState("")
  const [errors, setErrors] = useState({})
  const [error, setError] = useState("")
  const [done, setDone] = useState("")
  const [saving, setSaving] = useState(false)

  const list = checks(next, current, admin.username)
  const required = list.filter((c) => !c.optional)

  async function submit(e) {
    e.preventDefault()
    const found = {}
    if (!current) found.current = "Enter your current password"
    if (!required.every((c) => c.ok)) found.next = "The new password doesn't meet the rules below"
    if (next !== confirm) found.confirm = "The two new passwords don't match"
    setErrors(found)
    setError("")
    if (Object.keys(found).length) return

    setSaving(true)
    try {
      const res = await ApiService.changeAdminPassword(current, next)
      // Stay signed in here with the new login; other devices are signed out
      saveAdminSession(res.token, admin)
      setDone(res.message)
      setCurrent("")
      setNext("")
      setConfirm("")
    } catch (err) {
      if (err.status === 400 && /current password/i.test(err.message)) setErrors({ current: err.message })
      else setError(err.message || "Couldn't change the password")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-8 sm:px-6">
      <PageHeader title="Change Password" description={`Signed in as ${admin.username || "admin"}. Changing your password signs out every other device.`} />
      <Alert type="success" onClose={() => setDone("")}>{done}</Alert>
      <Alert onClose={() => setError("")}>{error}</Alert>

      <form onSubmit={submit} noValidate className="space-y-5 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <PasswordField id="current-password" label="Current password" value={current} onChange={setCurrent} autoComplete="current-password" error={errors.current} />
        <PasswordField id="new-password" label="New password" value={next} onChange={setNext} autoComplete="new-password" error={errors.next} />

        <ul className="space-y-1 text-sm" aria-label="Password rules">
          {list.map((c) => (
            <li key={c.text} className={`flex items-center gap-2 ${c.ok ? "text-green-700" : "text-gray-500"}`}>
              <Check className={`h-4 w-4 ${c.ok ? "" : "opacity-30"}`} aria-hidden="true" />
              {c.text}
              <span className="sr-only">{c.ok ? "(done)" : "(not yet)"}</span>
            </li>
          ))}
        </ul>

        <PasswordField id="confirm-password" label="New password again" value={confirm} onChange={setConfirm} autoComplete="new-password" error={errors.confirm} />

        <Button type="submit" disabled={saving} className="w-full">
          {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <KeyRound className="mr-2 h-4 w-4" />}
          Change password
        </Button>
        <p className="text-xs text-gray-500">
          Tip: a short sentence you'll remember, like three or four unrelated words, is both strong and easy to type.
        </p>
      </form>
    </div>
  )
}
