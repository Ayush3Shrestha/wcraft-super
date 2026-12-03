import { useEffect, useMemo, useRef, useState } from "react"
import { ImagePlus, Loader2, RotateCcw } from "lucide-react"
import { Button } from "../ui/button"
import { Input } from "../ui/input"
import ApiService, { API_BASE_URL } from "../../services/apiService"
import { SITE_IMAGE_GROUPS, setSiteImage } from "../../lib/siteImages"
import { Alert, PageHeader, imageUrl } from "./adminUi"

const MAX_MB = 5

// One editable photo: preview, replace, describe, or go back to the built-in one
function SlotCard({ def, saved, onSaved, onError }) {
  const [file, setFile] = useState(null)
  const [alt, setAlt] = useState(saved?.alt ?? "")
  const [busy, setBusy] = useState(false)
  const inputRef = useRef(null)
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file])
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview])
  useEffect(() => setAlt(saved?.alt ?? ""), [saved?.alt])

  const shown = preview || (saved?.image ? imageUrl(saved.image) : def.fallback)
  const altChanged = (saved?.alt ?? "") !== alt
  const canSave = Boolean(file) || (saved && altChanged)

  function pick(e) {
    const chosen = e.target.files?.[0]
    e.target.value = ""
    if (!chosen) return
    if (!/^image\/(jpeg|png|webp|gif)$/.test(chosen.type)) return onError("Please choose a JPG, PNG, WEBP or GIF image.")
    if (chosen.size > MAX_MB * 1024 * 1024) return onError(`Each photo must be ${MAX_MB} MB or smaller.`)
    setFile(chosen)
  }

  async function save() {
    setBusy(true)
    try {
      const fd = new FormData()
      if (file) fd.append("image", file)
      fd.append("alt", alt.trim())
      const res = await ApiService.updateSiteImage(def.slot, fd)
      setFile(null)
      onSaved(def.slot, res.image, `${def.label} saved.`)
    } catch (err) {
      onError(err.message || "Couldn't save the photo")
    } finally {
      setBusy(false)
    }
  }

  async function reset() {
    setBusy(true)
    try {
      await ApiService.resetSiteImage(def.slot)
      setFile(null)
      onSaved(def.slot, null, `${def.label} is back to the built-in photo.`)
    } catch (err) {
      onError(err.message || "Couldn't reset the photo")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={`overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm ${def.wide ? "sm:col-span-2 lg:col-span-3" : ""}`}>
      <div className={`relative bg-gray-100 ${def.wide ? "h-44 sm:h-52" : "aspect-[4/5]"}`}>
        <img src={shown} alt="" className="h-full w-full object-cover" />
        <span
          className={`absolute left-2 top-2 rounded-full px-2 py-0.5 text-[11px] font-medium ${
            preview ? "bg-amber-500 text-white" : saved ? "bg-green-600 text-white" : "bg-white/90 text-gray-700"
          }`}
        >
          {preview ? "Not saved yet" : saved ? "Your photo" : "Built-in photo"}
        </span>
      </div>
      <div className="space-y-3 p-4">
        <div>
          <h3 className="text-base font-semibold text-gray-900" style={{ fontFamily: "var(--wc-font-sans)" }}>
            {def.label}
          </h3>
          {def.hint && <p className="text-xs text-gray-500">{def.hint}</p>}
        </div>
        <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={pick} />
        <div>
          <label htmlFor={`alt-${def.slot}`} className="mb-1 block text-xs font-medium text-gray-700">
            Description <span className="font-normal text-gray-500">(for screen readers and search engines)</span>
          </label>
          <Input
            id={`alt-${def.slot}`}
            value={alt}
            maxLength={160}
            placeholder={def.wide ? "Background photos can be left empty" : def.alt}
            onChange={(e) => setAlt(e.target.value)}
            disabled={!saved && !file}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()} disabled={busy}>
            <ImagePlus className="mr-1.5 h-4 w-4" />
            {saved || file ? "Choose another" : "Upload photo"}
          </Button>
          {canSave && (
            <Button type="button" size="sm" onClick={save} disabled={busy}>
              {busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
              Save
            </Button>
          )}
          {file && (
            <Button type="button" variant="ghost" size="sm" onClick={() => setFile(null)} disabled={busy}>
              Cancel
            </Button>
          )}
          {saved && !file && (
            <Button type="button" variant="ghost" size="sm" onClick={reset} disabled={busy} title="Show the built-in photo again">
              <RotateCcw className="mr-1.5 h-4 w-4" />
              Use built-in
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

export default function SiteImagesPage() {
  const [saved, setSaved] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")

  useEffect(() => {
    fetch(`${API_BASE_URL}/site-images`, { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => setSaved(data.images || {}))
      .catch(() => setError("Couldn't load the current photos"))
      .finally(() => setLoading(false))
  }, [])

  function onSaved(slot, value, message) {
    setSaved((s) => {
      const next = { ...s }
      if (value) next[slot] = value
      else delete next[slot]
      return next
    })
    setSiteImage(slot, value) // the shop pages show it without a reload
    setNotice(message)
    setError("")
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <PageHeader
        title="Page Photos"
        description="Choose the photos shown at the top of the home page and on the About page. Anything you don't change keeps its built-in photo."
      />
      <Alert type="success" onClose={() => setNotice("")}>{notice}</Alert>
      <Alert onClose={() => setError("")}>{error}</Alert>

      {loading ? (
        <p className="py-12 text-center text-sm text-gray-500">
          <Loader2 className="mr-2 inline h-4 w-4 animate-spin" />
          Loading photos...
        </p>
      ) : (
        <div className="space-y-10">
          {SITE_IMAGE_GROUPS.map((group) => (
            <section key={group.title}>
              <h2 className="text-lg font-semibold text-gray-900">{group.title}</h2>
              <p className="mb-4 text-sm text-gray-600">{group.description}</p>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {group.slots.map((def) => (
                  <SlotCard key={def.slot} def={def} saved={saved[def.slot]} onSaved={onSaved} onError={setError} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
