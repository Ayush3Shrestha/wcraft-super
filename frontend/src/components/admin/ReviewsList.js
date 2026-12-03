import { useCallback, useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { Eye, EyeOff, Pin, PinOff, Plus, Search, Star, Trash2, X } from "lucide-react"
import { Button } from "../ui/button"
import { Input } from "../ui/input"
import { Textarea } from "../ui/textarea"
import ApiService from "../../services/apiService"
import { Alert, ConfirmDialog, EmptyRow, LoadingRow, PageHeader, Pagination, Table, formatDate, imageUrl } from "./adminUi"

const MAX_WORDS = 600
const countWords = (text = "") => String(text).trim().split(/\s+/).filter(Boolean).length

const TABS = [
  { value: "", label: "All" },
  { value: "published", label: "Published" },
  { value: "pending", label: "Waiting for approval" },
  { value: "hidden", label: "Hidden" },
  { value: "featured", label: "Featured" },
]

const STATUS_STYLE = {
  published: "bg-green-100 text-green-800",
  pending: "bg-amber-100 text-amber-800",
  hidden: "bg-gray-200 text-gray-700",
}

const HEAD = [
  { label: "Product" },
  { label: "Review" },
  { label: "Rating" },
  { label: "Status" },
  { label: "Actions", className: "text-right" },
]

function StarPicker({ value, onChange }) {
  return (
    <div className="flex items-center gap-1" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? "s" : ""}`}
          onClick={() => onChange(n)}
          className="rounded p-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600"
        >
          <Star className={`h-6 w-6 ${value >= n ? "fill-amber-400 text-amber-400" : "text-gray-300"}`} />
        </button>
      ))}
    </div>
  )
}

// Add a review on a customer's behalf, e.g. one given in the shop
function AddReviewPanel({ onClose, onAdded }) {
  const [products, setProducts] = useState([])
  const [form, setForm] = useState({ productId: "", name: "", rating: 5, comment: "", featured: false })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const words = countWords(form.comment)

  useEffect(() => {
    ApiService.getAllProducts({ limit: 200, includeInactive: true, sort: "name" })
      .then((res) => setProducts(res.products || []))
      .catch(() => setError("Couldn't load the products"))
  }, [])

  const set = (field) => (value) => {
    setForm((f) => ({ ...f, [field]: value }))
    setErrors((e) => ({ ...e, [field]: undefined }))
  }

  async function save(e) {
    e.preventDefault()
    const found = {}
    if (!form.productId) found.productId = "Choose a product"
    if (!form.name.trim()) found.name = "Add the customer's name"
    if (words > MAX_WORDS) found.comment = `At most ${MAX_WORDS} words`
    setErrors(found)
    if (Object.keys(found).length) return
    setSaving(true)
    setError("")
    try {
      const { review } = await ApiService.createAdminReview({ ...form, name: form.name.trim(), comment: form.comment.trim() })
      onAdded(review)
    } catch (err) {
      setError(err.message || "Couldn't add the review")
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={save} className="mb-6 rounded-xl border border-gray-200 bg-white p-5 shadow-sm" noValidate>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900">Add a review</h2>
        <Button type="button" variant="ghost" size="icon" onClick={onClose} aria-label="Close">
          <X className="h-4 w-4" />
        </Button>
      </div>
      <Alert onClose={() => setError("")}>{error}</Alert>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="review-product" className="mb-1 block text-sm font-medium text-gray-700">
            Product
          </label>
          <select
            id="review-product"
            value={form.productId}
            onChange={(e) => set("productId")(e.target.value)}
            className="h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm"
          >
            <option value="">Choose a product…</option>
            {products.map((p) => (
              <option key={p._id} value={p._id}>
                {p.title}
              </option>
            ))}
          </select>
          {errors.productId && <p className="mt-1 text-xs text-red-600">{errors.productId}</p>}
        </div>
        <div>
          <label htmlFor="review-name" className="mb-1 block text-sm font-medium text-gray-700">
            Customer name
          </label>
          <Input id="review-name" value={form.name} maxLength={80} onChange={(e) => set("name")(e.target.value)} />
          {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
        </div>
        <div>
          <span className="mb-1 block text-sm font-medium text-gray-700">Rating</span>
          <StarPicker value={form.rating} onChange={set("rating")} />
        </div>
        <label className="flex items-center gap-2 self-end text-sm text-gray-700">
          <input type="checkbox" checked={form.featured} onChange={(e) => set("featured")(e.target.checked)} className="h-4 w-4" />
          Feature it (shown first on the product page)
        </label>
        <div className="sm:col-span-2">
          <label htmlFor="review-comment" className="mb-1 block text-sm font-medium text-gray-700">
            Comment <span className="font-normal text-gray-500">(optional)</span>
          </label>
          <Textarea id="review-comment" rows={4} value={form.comment} onChange={(e) => set("comment")(e.target.value)} />
          <p className={`mt-1 text-right text-xs ${words > MAX_WORDS ? "font-semibold text-red-600" : "text-gray-500"}`}>
            {words} / {MAX_WORDS} words
          </p>
          {errors.comment && <p className="text-xs text-red-600">{errors.comment}</p>}
        </div>
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? "Adding..." : "Add review"}
        </Button>
      </div>
    </form>
  )
}

export default function ReviewsList() {
  const [filters, setFilters] = useState({ status: "", search: "", page: 1 })
  const [searchText, setSearchText] = useState("")
  const [data, setData] = useState({ reviews: [], counts: {}, pagination: null })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [busy, setBusy] = useState(null)
  const [toDelete, setToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [adding, setAdding] = useState(false)
  const [expanded, setExpanded] = useState({})

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setData(await ApiService.getAdminReviews(filters))
    } catch (err) {
      setError(err.message || "Failed to load reviews")
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => {
    load()
  }, [load])

  async function change(review, changes, message) {
    setBusy(review._id)
    setError("")
    try {
      await ApiService.updateAdminReview(review._id, changes)
      setNotice(message)
      load()
    } catch (err) {
      setError(err.message || "Failed to update the review")
    } finally {
      setBusy(null)
    }
  }

  async function confirmDelete() {
    setDeleting(true)
    try {
      await ApiService.deleteAdminReview(toDelete._id)
      setNotice(`The review by ${toDelete.name} was deleted.`)
      setToDelete(null)
      load()
    } catch (err) {
      setError(err.message || "Failed to delete the review")
      setToDelete(null)
    } finally {
      setDeleting(false)
    }
  }

  const { reviews, counts, pagination } = data
  const tabCount = (value) => (value === "" ? Object.entries(counts).filter(([k]) => k !== "featured").reduce((s, [, n]) => s + n, 0) : counts[value] || 0)

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <PageHeader
        title="Reviews"
        description="Customers review products from the product page. Feature a review to show it first, hide it to take it off the shop, or delete it."
        actions={
          !adding && (
            <Button onClick={() => setAdding(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Add review
            </Button>
          )
        }
      />

      <Alert type="success" onClose={() => setNotice("")}>{notice}</Alert>
      <Alert onClose={() => setError("")}>{error}</Alert>

      {adding && (
        <AddReviewPanel
          onClose={() => setAdding(false)}
          onAdded={(review) => {
            setAdding(false)
            setNotice(`Review by ${review.name} added to ${review.product?.title || "the product"}.`)
            load()
          }}
        />
      )}

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1" role="tablist" aria-label="Filter reviews">
          {TABS.map((t) => (
            <button
              key={t.value || "all"}
              type="button"
              role="tab"
              aria-selected={filters.status === t.value}
              onClick={() => setFilters((f) => ({ ...f, status: t.value, page: 1 }))}
              className={`rounded-full px-3 py-1.5 text-sm font-medium ${
                filters.status === t.value ? "bg-gray-900 text-white" : "bg-white text-gray-700 border border-gray-200 hover:bg-gray-50"
              }`}
            >
              {t.label} <span className="opacity-70">({tabCount(t.value)})</span>
            </button>
          ))}
        </div>
        <form
          className="relative w-full lg:w-72"
          onSubmit={(e) => {
            e.preventDefault()
            setFilters((f) => ({ ...f, search: searchText.trim(), page: 1 }))
          }}
        >
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input value={searchText} onChange={(e) => setSearchText(e.target.value)} placeholder="Search name, comment or product" className="pl-9" aria-label="Search reviews" />
        </form>
      </div>

      <Table head={HEAD}>
        {loading ? (
          <LoadingRow colSpan={HEAD.length} text="Loading reviews..." />
        ) : reviews.length === 0 ? (
          <EmptyRow colSpan={HEAD.length}>No reviews here yet.</EmptyRow>
        ) : (
          reviews.map((r) => {
            const long = (r.comment || "").length > 160
            return (
              <tr key={r._id} className="align-top hover:bg-gray-50">
                <td className="px-4 py-3">
                  {r.product ? (
                    <Link to={`/product/${r.product._id}`} target="_blank" className="flex items-center gap-3 hover:underline">
                      {r.product.images?.[0] && <img src={imageUrl(r.product.images[0])} alt="" className="h-10 w-10 shrink-0 rounded object-cover bg-gray-100" />}
                      <span className="line-clamp-2 max-w-[11rem] font-medium text-gray-900">{r.product.title}</span>
                    </Link>
                  ) : (
                    <span className="text-gray-400">Deleted product</span>
                  )}
                </td>
                <td className="max-w-md px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-gray-900">{r.name}</span>
                    <span className="text-xs text-gray-500">{formatDate(r.createdAt)}</span>
                    {r.source === "admin" && <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[11px] text-blue-700">Added by admin</span>}
                  </div>
                  {r.comment ? (
                    <p className={`mt-1 whitespace-pre-line text-gray-700 ${expanded[r._id] ? "" : "line-clamp-3"}`}>{r.comment}</p>
                  ) : (
                    <p className="mt-1 text-xs italic text-gray-400">Rating only</p>
                  )}
                  {long && (
                    <button type="button" className="mt-1 text-xs text-blue-600 underline" onClick={() => setExpanded((x) => ({ ...x, [r._id]: !x[r._id] }))}>
                      {expanded[r._id] ? "Show less" : "Show all"}
                    </button>
                  )}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-gray-700">
                  <span className="inline-flex items-center gap-1">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" /> {r.rating} / 5
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-col items-start gap-1">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[r.status]}`}>
                      {r.status === "pending" ? "Waiting" : r.status[0].toUpperCase() + r.status.slice(1)}
                    </span>
                    {r.featured && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
                        <Pin className="h-3 w-3" /> Featured
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1">
                    {r.status === "published" && (
                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={busy === r._id}
                        title={r.featured ? "Unfeature" : "Feature (show first)"}
                        aria-label={`${r.featured ? "Unfeature" : "Feature"} the review by ${r.name}`}
                        onClick={() => change(r, { featured: !r.featured }, r.featured ? "Review unfeatured." : "Review featured: it now shows first on the product page.")}
                      >
                        {r.featured ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}
                      </Button>
                    )}
                    {r.status === "published" ? (
                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={busy === r._id}
                        title="Hide from the shop"
                        aria-label={`Hide the review by ${r.name}`}
                        onClick={() => change(r, { status: "hidden" }, "Review hidden from the shop.")}
                      >
                        <EyeOff className="h-4 w-4" />
                      </Button>
                    ) : (
                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={busy === r._id}
                        title={r.status === "pending" ? "Approve and publish" : "Show on the shop"}
                        aria-label={`Publish the review by ${r.name}`}
                        onClick={() => change(r, { status: "published" }, "Review published.")}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Delete"
                      aria-label={`Delete the review by ${r.name}`}
                      className="text-red-600 hover:text-red-700"
                      onClick={() => setToDelete(r)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </td>
              </tr>
            )
          })
        )}
      </Table>
      <Pagination pagination={pagination} onPage={(page) => setFilters((f) => ({ ...f, page }))} />

      <ConfirmDialog
        open={!!toDelete}
        title="Delete review?"
        message={toDelete ? `The review by ${toDelete.name} will be permanently deleted. This can't be undone. To only take it off the shop, hide it instead.` : ""}
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  )
}
