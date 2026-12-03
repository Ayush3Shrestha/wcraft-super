import { useCallback, useEffect, useState } from "react"
import { AlertTriangle, CheckCircle2, Loader2, Link2Off, MessageCircle, Plus, RefreshCw, Send, Smartphone, Trash2 } from "lucide-react"
import { Button } from "../ui/button"
import { Input } from "../ui/input"
import ApiService from "../../services/apiService"
import { Alert, ConfirmDialog, PageHeader } from "./adminUi"

// Check more often while something is changing (a QR code to scan, a reconnect)
const FAST_MS = 3000
const SLOW_MS = 15000

const STATUS = {
  connected: { label: "Connected", tone: "bg-green-100 text-green-800", Icon: CheckCircle2 },
  waiting_for_scan: { label: "Waiting for the bot phone to scan", tone: "bg-amber-100 text-amber-800", Icon: Smartphone },
  connecting: { label: "Connecting...", tone: "bg-blue-100 text-blue-800", Icon: Loader2 },
  reconnecting: { label: "Reconnecting...", tone: "bg-blue-100 text-blue-800", Icon: Loader2 },
  replaced: { label: "Stopped: another backend is using this login", tone: "bg-red-100 text-red-800", Icon: AlertTriangle },
  off: { label: "Turned off", tone: "bg-gray-200 text-gray-700", Icon: Link2Off },
}

const formatNumber = (digits) => (digits?.startsWith("977") ? `+977 ${digits.slice(3)}` : digits ? `+${digits}` : "—")
const since = (date) => {
  const mins = Math.round((Date.now() - new Date(date).getTime()) / 60000)
  if (mins < 1) return "just now"
  if (mins < 60) return `${mins} min ago`
  const hours = Math.round(mins / 60)
  return hours < 48 ? `${hours} h ago` : new Date(date).toLocaleDateString()
}

const blankRow = () => ({ name: "", number: "", key: Math.random().toString(36).slice(2) })

// The owners' numbers that get a WhatsApp message for every new order
function AlertRecipients({ info, onSaved }) {
  const fromServer = () => (info.recipients || []).map((r) => ({ name: r.name, number: formatNumber(r.number), key: r.number }))
  const [rows, setRows] = useState(fromServer)
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [message, setMessage] = useState(null) // { type, text }
  const [results, setResults] = useState(null)

  // Follow the server until the admin starts editing
  useEffect(() => {
    if (!dirty) setRows(fromServer())
  }, [info.recipients]) // eslint-disable-line react-hooks/exhaustive-deps

  const edit = (i, field, value) => {
    setRows((list) => list.map((r, j) => (j === i ? { ...r, [field]: value } : r)))
    setDirty(true)
    setResults(null)
  }
  const add = () => {
    setRows((list) => [...list, blankRow()])
    setDirty(true)
  }
  const remove = (i) => {
    setRows((list) => list.filter((_, j) => j !== i))
    setDirty(true)
    setResults(null)
  }

  async function save() {
    setSaving(true)
    setMessage(null)
    try {
      const list = rows.filter((r) => r.number.trim() || r.name.trim())
      await ApiService.saveWhatsAppRecipients(list.map(({ name, number }) => ({ name, number })))
      setDirty(false)
      setMessage({ type: "success", text: "Saved. New-order alerts go to these numbers." })
      onSaved()
    } catch (err) {
      setMessage({ type: "error", text: err.message || "Couldn't save the numbers" })
    } finally {
      setSaving(false)
    }
  }

  async function test() {
    setTesting(true)
    setMessage(null)
    try {
      const res = await ApiService.testWhatsAppAlert()
      setResults(res.results || [])
    } catch (err) {
      setMessage({ type: "error", text: err.message || "Couldn't send the test" })
    } finally {
      setTesting(false)
    }
  }

  const resultFor = (number) => results?.find((r) => formatNumber(r.number) === number || r.number === number.replace(/\D/g, ""))

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-gray-900" style={{ fontFamily: "var(--wc-font-sans)" }}>
        Who gets new-order alerts
      </h2>
      <p className="mt-1 text-sm text-gray-600">
        Each number below gets a WhatsApp message with the full order whenever a customer orders. Nepali numbers can be typed as 98XXXXXXXX.
      </p>

      {message && (
        <p className={`mt-4 rounded-lg p-3 text-sm ${message.type === "error" ? "bg-red-50 text-red-700" : "bg-green-50 text-green-800"}`}>{message.text}</p>
      )}

      <div className="mt-4 space-y-2">
        {rows.length === 0 && <p className="text-sm italic text-gray-500">No numbers yet. Add the owners who should be told about new orders.</p>}
        {rows.map((r, i) => {
          const res = resultFor(r.number)
          const isBot = info.connectedAs && r.number.replace(/\D/g, "").endsWith(info.connectedAs.slice(-10))
          return (
            <div key={r.key} className="flex flex-wrap items-center gap-2">
              <Input className="w-full sm:w-44" placeholder="Name (e.g. Ram)" value={r.name} maxLength={40} onChange={(e) => edit(i, "name", e.target.value)} aria-label={`Name ${i + 1}`} />
              <Input
                className="w-full sm:w-56"
                placeholder="98XXXXXXXX or +country code"
                value={r.number}
                inputMode="tel"
                onChange={(e) => edit(i, "number", e.target.value)}
                aria-label={`WhatsApp number ${i + 1}`}
              />
              <Button type="button" variant="ghost" size="icon" onClick={() => remove(i)} aria-label={`Remove number ${i + 1}`} className="text-red-600 hover:text-red-700">
                <Trash2 className="h-4 w-4" />
              </Button>
              {isBot && <span className="text-xs text-amber-700">This is the bot itself, so it's skipped (no notification)</span>}
              {res && (
                <span className={`text-xs ${res.status === "sent" ? "text-green-700" : "text-amber-700"}`}>
                  {res.status === "sent" ? "Test sent ✓" : `Test: ${res.status}`}
                </span>
              )}
            </div>
          )
        })}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {rows.length < (info.maxRecipients || 10) && (
          <Button type="button" variant="outline" size="sm" onClick={add}>
            <Plus className="mr-1.5 h-4 w-4" />
            Add number
          </Button>
        )}
        <Button type="button" size="sm" onClick={save} disabled={saving || !dirty}>
          {saving ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
          Save numbers
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={test} disabled={testing || dirty || info.status !== "connected" || !rows.length}>
          {testing ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Send className="mr-1.5 h-4 w-4" />}
          Send test message
        </Button>
      </div>
      {dirty && <p className="mt-2 text-xs text-gray-500">Save the numbers before sending a test.</p>}
    </div>
  )
}

export default function WhatsAppBotPage() {
  const [info, setInfo] = useState(null)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [busy, setBusy] = useState(false)
  const [confirmUnlink, setConfirmUnlink] = useState(false)

  const load = useCallback(async () => {
    try {
      setInfo(await ApiService.getWhatsAppStatus())
      setError("")
    } catch (err) {
      setError(err.message || "Couldn't check the WhatsApp bot")
    }
  }, [])

  const status = info?.status
  const changing = ["waiting_for_scan", "connecting", "reconnecting"].includes(status)

  useEffect(() => {
    load()
    const timer = setInterval(load, changing ? FAST_MS : SLOW_MS)
    return () => clearInterval(timer)
  }, [load, changing])

  async function run(action, message) {
    setBusy(true)
    try {
      await action()
      setNotice(message)
      setTimeout(load, 800)
    } catch (err) {
      setError(err.message || "That didn't work")
    } finally {
      setBusy(false)
    }
  }

  const s = STATUS[status] || STATUS.connecting
  const StatusIcon = s.Icon

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <PageHeader
        title="WhatsApp Bot"
        description="The bot messages the owners about every new order and sends customers their order confirmation. Check it's connected here, and scan the QR code when it needs linking."
      />
      <Alert type="success" onClose={() => setNotice("")}>{notice}</Alert>
      <Alert onClose={() => setError("")}>{error}</Alert>

      {!info ? (
        <p className="py-12 text-center text-sm text-gray-500">
          <Loader2 className="mr-2 inline h-4 w-4 animate-spin" />
          Checking the bot...
        </p>
      ) : (
        <div className="space-y-6">
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-medium ${s.tone}`}>
                <StatusIcon className={`h-4 w-4 ${StatusIcon === Loader2 ? "animate-spin" : ""}`} />
                {s.label}
              </span>
              <span className="text-xs text-gray-500">since {since(info.since)}</span>
            </div>

            <dl className="mt-5 grid gap-4 sm:grid-cols-3">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">Bot phone</dt>
                <dd className="mt-1 font-medium text-gray-900">{info.connectedAs ? formatNumber(info.connectedAs) : "Not linked"}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">Alerts go to</dt>
                <dd className="mt-1 font-medium text-gray-900">
                  {(() => {
                    const owners = (info.recipients || []).filter((r) => !r.isBot)
                    if (!owners.length) return <span className="text-amber-700">No numbers yet</span>
                    return owners.length === 1 ? owners[0].name || formatNumber(owners[0].number) : `${owners.length} owners`
                  })()}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">Alerts waiting</dt>
                <dd className="mt-1 font-medium text-gray-900">{info.waitingAlerts}</dd>
              </div>
            </dl>

            {info.linkedToShopNumber && (
              <p className="mt-4 rounded-lg bg-blue-50 p-3 text-sm text-blue-800">
                The bot is the shop's own WhatsApp, so customer confirmations come from your business number and customers can reply
                to them. New-order alerts go to the owner numbers below.
              </p>
            )}
            {info.lastError && status !== "connected" && status !== "waiting_for_scan" && (
              <p className="mt-4 text-sm text-gray-600">Last problem: {info.lastError}</p>
            )}
            {!info.enabled && (
              <p className="mt-4 text-sm text-gray-600">
                Turn it on with <code className="rounded bg-gray-100 px-1">WHATSAPP_BOT_ENABLED=true</code> in backend/.env, then restart
                the backend.
              </p>
            )}

            {info.enabled && (
              <div className="mt-6 flex flex-wrap gap-2 border-t border-gray-100 pt-5">
                <Button variant="outline" disabled={busy} onClick={() => run(() => ApiService.reconnectWhatsApp(), "Reconnecting...")}>
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Reconnect
                </Button>
                {info.savedLogin && (
                  <Button variant="outline" disabled={busy} className="text-red-600 hover:text-red-700" onClick={() => setConfirmUnlink(true)}>
                    <Link2Off className="mr-2 h-4 w-4" />
                    Unlink phone
                  </Button>
                )}
              </div>
            )}
          </div>

          {status === "waiting_for_scan" && (
            <div className="grid gap-6 rounded-xl border border-amber-200 bg-white p-6 shadow-sm sm:grid-cols-[auto,1fr] sm:items-center">
              {info.qr ? (
                <img src={info.qr} alt="QR code to link the bot phone" className="mx-auto h-64 w-64 rounded-lg border border-gray-200" />
              ) : (
                <div className="mx-auto flex h-64 w-64 items-center justify-center rounded-lg bg-gray-50 text-sm text-gray-500">Loading QR code...</div>
              )}
              <div>
                <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-900" style={{ fontFamily: "var(--wc-font-sans)" }}>
                  <MessageCircle className="h-5 w-5 text-green-600" /> Link the bot phone
                </h2>
                <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-gray-700">
                  <li>On the spare bot phone, open WhatsApp.</li>
                  <li>
                    Go to <strong>Settings → Linked devices → Link a device</strong>.
                  </li>
                  <li>Point the phone at this QR code.</li>
                </ol>
                <p className="mt-3 text-xs text-gray-500">
                  The code renews itself every few seconds; this page keeps up. Use a spare number, not the shop's {formatNumber(info.shopNumber)}.
                </p>
              </div>
            </div>
          )}

          {info.enabled && <AlertRecipients info={info} onSaved={load} />}

          <div className="rounded-xl border border-gray-200 bg-gray-50 p-5 text-sm text-gray-600">
            <p className="font-medium text-gray-800">Good to know</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>The login is saved in the database, so restarts and updates of the website don't need a new scan.</li>
              <li>If the bot is offline for 10 minutes, the shop is emailed with what to do.</li>
              <li>Open WhatsApp on the bot phone at least once a week; WhatsApp unlinks devices of phones unused for about 14 days.</li>
              <li>Orders are always saved and emailed, even while the bot is offline.</li>
            </ul>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmUnlink}
        title="Unlink the bot phone?"
        message="The bot stops sending alerts and a new QR code appears here. Scan it with the same phone or another spare one to start again."
        confirmLabel="Unlink"
        busy={busy}
        onConfirm={() => {
          setConfirmUnlink(false)
          run(() => ApiService.unlinkWhatsApp(), "Unlinked. Scan the new QR code to link a phone.")
        }}
        onCancel={() => setConfirmUnlink(false)}
      />
    </div>
  )
}
