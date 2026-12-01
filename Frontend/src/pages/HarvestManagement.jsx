
import { useEffect, useMemo, useState } from 'react'
import {
  Plus,
  Package,
  Wheat,
  Scale,
  RefreshCw,
  Search,
  Pencil,
  XCircle,
} from 'lucide-react'
import api from '../services/api'

const getToday = () => {
  const date = new Date()
  const offset = date.getTimezoneOffset()
  return new Date(date.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 10)
}

const initialForm = {
  cycleId: '',
  harvestDate: getToday(),
  quantity: '',
  quantityUnit: '',
  damagedQuantity: '0',
  qualityGrade: '',
  storageLocation: '',
}

const formatQuantity = (value) =>
  Number(value || 0).toLocaleString('en-IN', {
    maximumFractionDigits: 3,
  })

const formatDate = (value) => {
  if (!value) return '-'
  const [year, month, day] = String(value).slice(0, 10).split('-')
  return `${day}/${month}/${year}`
}

export default function HarvestManagement() {
  const [harvests, setHarvests] = useState([])
  const [cycles, setCycles] = useState([])
  const [summary, setSummary] = useState({})
  const [cropSummary, setCropSummary] = useState([])
  const [form, setForm] = useState(initialForm)
  const [editingHarvest, setEditingHarvest] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadData = async () => {
    try {
      setLoading(true)
      setError('')

      const [harvestRes, cycleRes, summaryRes] = await Promise.all([
        api.get('/harvest'),
        api.get('/cycles'),
        api.get('/harvest/summary'),
      ])

      setHarvests(harvestRes.data.harvests || [])
      setCycles(cycleRes.data.cycles || [])
      setSummary(summaryRes.data.summary || {})
      setCropSummary(summaryRes.data.cropSummary || [])
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to load harvest information. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const activeCycles = useMemo(
    () => cycles.filter((cycle) => cycle.status === 'active'),
    [cycles]
  )

  const filteredHarvests = useMemo(() => {
    const value = search.toLowerCase().trim()
    if (!value) return harvests

    return harvests.filter((harvest) =>
      [
        harvest.crop_name,
        harvest.farm_name,
        harvest.plot_name,
        harvest.season_name,
        harvest.quality_grade,
        harvest.storage_location,
      ]
        .filter(Boolean)
        .some((item) => String(item).toLowerCase().includes(value))
    )
  }, [harvests, search])

  const updateField = (event) => {
    const { name, value } = event.target
    setForm((previous) => ({ ...previous, [name]: value }))
  }

  const resetForm = () => {
    setForm(initialForm)
    setEditingHarvest(null)
    setShowForm(false)
  }

  const openAddForm = () => {
    setForm(initialForm)
    setEditingHarvest(null)
    setError('')
    setSuccess('')
    setShowForm(true)
  }

  const openEditForm = (harvest) => {
    setForm({
      cycleId: String(harvest.cycle_id),
      harvestDate: String(harvest.harvest_date).slice(0, 10),
      quantity: String(harvest.harvested_quantity),
      quantityUnit: harvest.quantity_unit,
      damagedQuantity: String(harvest.damaged_quantity),
      qualityGrade: harvest.quality_grade || '',
      storageLocation: harvest.storage_location || '',
    })

    setEditingHarvest(harvest)
    setError('')
    setSuccess('')
    setShowForm(true)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    try {
      setSaving(true)
      setError('')
      setSuccess('')

      const payload = {
        harvestDate: form.harvestDate,
        quantity: form.quantity,
        quantityUnit: form.quantityUnit,
        damagedQuantity: form.damagedQuantity || 0,
        qualityGrade: form.qualityGrade.trim(),
        storageLocation: form.storageLocation.trim(),
      }

      if (editingHarvest) {
        await api.put(`/harvest/${editingHarvest.harvest_id}`, payload)
        setSuccess('Harvest batch updated successfully.')
      } else {
        await api.post('/harvest', {
          ...payload,
          cycleId: Number(form.cycleId),
        })
        setSuccess('Harvest batch recorded successfully.')
      }

      resetForm()
      await loadData()
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to save harvest information. Please try again.'
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Harvest Management
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Record harvest batches, damaged produce and saleable quantities.
          </p>
        </div>

        <button
          onClick={openAddForm}
          className="flex items-center justify-center gap-2 rounded-xl bg-green-700 px-5 py-3 font-semibold text-white hover:bg-green-800"
        >
          <Plus size={18} />
          Record Harvest
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SummaryCard
          title="Total Harvested"
          value={formatQuantity(summary.totalHarvested)}
          subtitle="Total produce collected"
          icon={<Wheat size={22} />}
        />
        <SummaryCard
          title="Damaged Quantity"
          value={formatQuantity(summary.totalDamaged)}
          subtitle="Damaged produce"
          icon={<Scale size={22} />}
        />
        <SummaryCard
          title="Saleable Quantity"
          value={formatQuantity(summary.totalSaleable)}
          subtitle="Available for sale"
          icon={<Package size={22} />}
        />
      </div>

      {showForm && (
        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-900">
              {editingHarvest ? 'Edit Harvest Batch' : 'Record New Harvest'}
            </h2>
            <button
              onClick={resetForm}
              className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
              aria-label="Close form"
            >
              <XCircle size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {!editingHarvest && (
              <FormField label="Active Crop Cycle" required>
                <select
                  name="cycleId"
                  value={form.cycleId}
                  onChange={(event) => {
                    const cycle = cycles.find(
                      (item) => String(item.cycle_id) === event.target.value
                    )
                    setForm((previous) => ({
                      ...previous,
                      cycleId: event.target.value,
                      quantityUnit: cycle?.quantity_unit || '',
                    }))
                  }}
                  required
                  className="form-input"
                >
                  <option value="">Select active crop cycle</option>
                  {activeCycles.map((cycle) => (
                    <option key={cycle.cycle_id} value={cycle.cycle_id}>
                      {cycle.name_en} - {cycle.season_name} {cycle.season_year}
                      {' '}({cycle.farm_name})
                    </option>
                  ))}
                </select>
                {activeCycles.length === 0 && (
                  <p className="mt-1 text-xs text-amber-700">
                    No active crop cycles found. Activate a planned crop cycle
                    before recording its harvest.
                  </p>
                )}
              </FormField>
            )}

            {editingHarvest && (
              <div className="rounded-xl bg-green-50 p-3 text-sm text-green-800">
                {editingHarvest.crop_name} - {editingHarvest.season_name}{' '}
                {editingHarvest.season_year}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Harvest Date" required>
                <input
                  type="date"
                  name="harvestDate"
                  value={form.harvestDate}
                  onChange={updateField}
                  required
                  className="form-input"
                />
              </FormField>

              <FormField label="Harvested Quantity" required>
                <input
                  type="number"
                  name="quantity"
                  value={form.quantity}
                  onChange={updateField}
                  min="0.001"
                  step="0.001"
                  required
                  placeholder="Enter total quantity"
                  className="form-input"
                />
              </FormField>

              <FormField label="Quantity Unit">
                <input
                  value={form.quantityUnit}
                  readOnly
                  className="form-input bg-gray-50"
                  placeholder="Selected from crop"
                />
              </FormField>

              <FormField label="Damaged Quantity">
                <input
                  type="number"
                  name="damagedQuantity"
                  value={form.damagedQuantity}
                  onChange={updateField}
                  min="0"
                  step="0.001"
                  className="form-input"
                />
              </FormField>

              <FormField label="Quality Grade">
                <input
                  name="qualityGrade"
                  value={form.qualityGrade}
                  onChange={updateField}
                  maxLength={30}
                  placeholder="e.g. Grade A"
                  className="form-input"
                />
              </FormField>

              <FormField label="Storage Location">
                <input
                  name="storageLocation"
                  value={form.storageLocation}
                  onChange={updateField}
                  maxLength={150}
                  placeholder="e.g. Main Farm Storage"
                  className="form-input"
                />
              </FormField>
            </div>

            {form.quantity !== '' && (
              <div className="rounded-xl bg-green-50 p-4">
                <p className="text-sm font-medium text-green-900">
                  Estimated Saleable Quantity
                </p>
                <p className="mt-1 text-xl font-bold text-green-800">
                  {formatQuantity(
                    Math.max(
                      0,
                      Number(form.quantity || 0) -
                        Number(form.damagedQuantity || 0)
                    )
                  )}{' '}
                  {form.quantityUnit}
                </p>
                <p className="mt-1 text-xs text-green-700">
                  Harvested quantity minus damaged quantity
                </p>
              </div>
            )}

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="submit"
                disabled={
                  saving || (!editingHarvest && !form.cycleId) ||
                  !form.quantityUnit
                }
                className="rounded-xl bg-green-700 px-6 py-3 font-semibold text-white hover:bg-green-800 disabled:opacity-50"
              >
                {saving
                  ? 'Saving...'
                  : editingHarvest
                    ? 'Update Harvest'
                    : 'Save Harvest'}
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="rounded-xl border border-gray-300 px-6 py-3 font-semibold text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-gray-900">Harvest History</h2>
            <p className="text-sm text-gray-500">
              All recorded harvest batches
            </p>
          </div>
          <div className="relative">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search harvest records..."
              className="form-input pl-10"
            />
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-gray-500">
            <RefreshCw size={18} className="animate-spin" />
            Loading harvest records...
          </div>
        ) : filteredHarvests.length === 0 ? (
          <div className="py-12 text-center">
            <Package size={38} className="mx-auto mb-3 text-gray-300" />
            <p className="font-medium text-gray-700">
              No harvest records found
            </p>
            <p className="mt-1 text-sm text-gray-500">
              Record your first harvest batch to get started.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[950px] text-left">
              <thead>
                <tr className="border-b text-sm text-gray-500">
                  <th className="px-3 py-3">Date</th>
                  <th className="px-3 py-3">Crop / Farm</th>
                  <th className="px-3 py-3">Batch</th>
                  <th className="px-3 py-3">Harvested</th>
                  <th className="px-3 py-3">Damaged</th>
                  <th className="px-3 py-3">Saleable</th>
                  <th className="px-3 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredHarvests.map((harvest) => (
                  <tr
                    key={harvest.harvest_id}
                    className="border-b last:border-0 hover:bg-gray-50"
                  >
                    <td className="px-3 py-4 text-sm text-gray-600">
                      {formatDate(harvest.harvest_date)}
                    </td>
                    <td className="px-3 py-4">
                      <p className="font-medium text-gray-800">
                        {harvest.crop_name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {harvest.farm_name} / {harvest.plot_name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {harvest.season_name} {harvest.season_year}
                      </p>
                    </td>
                    <td className="px-3 py-4 text-sm text-gray-700">
                      #{harvest.batch_number}
                    </td>
                    <td className="px-3 py-4 text-sm font-medium text-gray-800">
                      {formatQuantity(harvest.harvested_quantity)}{' '}
                      {harvest.quantity_unit}
                    </td>
                    <td className="px-3 py-4 text-sm text-red-600">
                      {formatQuantity(harvest.damaged_quantity)}{' '}
                      {harvest.quantity_unit}
                    </td>
                    <td className="px-3 py-4 text-sm font-semibold text-green-700">
                      {formatQuantity(harvest.saleable_quantity)}{' '}
                      {harvest.quantity_unit}
                    </td>
                    <td className="px-3 py-4">
                      <button
                        onClick={() => openEditForm(harvest)}
                        title="Edit harvest batch"
                        className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"
                      >
                        <Pencil size={17} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {cropSummary.length > 0 && (
        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-lg font-bold text-gray-900">
            Crop-wise Harvest Summary
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[550px] text-left">
              <thead>
                <tr className="border-b text-sm text-gray-500">
                  <th className="px-3 py-3">Crop</th>
                  <th className="px-3 py-3">Batches</th>
                  <th className="px-3 py-3">Harvested</th>
                  <th className="px-3 py-3">Saleable</th>
                </tr>
              </thead>
              <tbody>
                {cropSummary.map((item) => (
                  <tr
                    key={item.crop_id}
                    className="border-b last:border-0"
                  >
                    <td className="px-3 py-4 font-medium text-gray-800">
                      {item.crop_name}
                    </td>
                    <td className="px-3 py-4 text-sm text-gray-600">
                      {item.totalBatches}
                    </td>
                    <td className="px-3 py-4 text-sm text-gray-700">
                      {formatQuantity(item.totalHarvested)}{' '}
                      {item.quantity_unit}
                    </td>
                    <td className="px-3 py-4 text-sm font-semibold text-green-700">
                      {formatQuantity(item.totalSaleable)}{' '}
                      {item.quantity_unit}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}

function SummaryCard({ title, value, subtitle, icon }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-500">{title}</p>
          <h3 className="mt-2 text-2xl font-bold text-gray-900">{value}</h3>
          <p className="mt-1 text-xs text-gray-500">{subtitle}</p>
        </div>
        <div className="rounded-xl bg-green-50 p-3 text-green-700">
          {icon}
        </div>
      </div>
    </div>
  )
}

function FormField({ label, required, children }) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-medium text-gray-700">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </span>
      {children}
    </label>
  )
}
