
import { useEffect, useMemo, useState } from 'react'
import {
  Sprout,
  Plus,
  CalendarDays,
  MapPin,
  IndianRupee,
  X,
  LoaderCircle,
  AlertCircle,
} from 'lucide-react'
import api from '../services/api'

const initialFormData = {
  plotId: '',
  cropId: '',
  seasonName: 'Rabi',
  seasonYear: new Date().getFullYear().toString(),
  areaUsed: '',
  areaUnit: 'acre',
  sowingDate: '',
  expectedHarvestDate: '',
}

function CropManagement() {
  const [crops, setCrops] = useState([])
  const [farms, setFarms] = useState([])
  const [cycles, setCycles] = useState([])

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showForm, setShowForm] = useState(false)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [formData, setFormData] = useState(initialFormData)

  const selectedPlot = useMemo(() => {
    return farms
      .flatMap((farm) => farm.plots || [])
      .find((plot) => String(plot.plot_id) === formData.plotId)
  }, [farms, formData.plotId])

  const loadCropData = async () => {
    setLoading(true)
    setError('')

    try {
      const [cropResponse, farmResponse, cycleResponse] =
        await Promise.all([
          api.get('/crops'),
          api.get('/farms'),
          api.get('/cycles'),
        ])

      const cropList = cropResponse.data.crops || []
      const farmList = farmResponse.data.farms || []
      const cycleList = cycleResponse.data.cycles || []

      const farmsWithPlots = await Promise.all(
        farmList.map(async (farm) => {
          const plotResponse = await api.get(
            `/farms/${farm.farm_id}/plots`
          )

          return {
            ...farm,
            plots: plotResponse.data.plots || [],
          }
        })
      )

      setCrops(cropList)
      setFarms(farmsWithPlots)
      setCycles(cycleList)
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to load crop information. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCropData()
  }, [])

  const handleChange = (event) => {
    const { name, value } = event.target

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }))

    setError('')
  }

  const handlePlotChange = (event) => {
    const plotId = event.target.value

    const plot = farms
      .flatMap((farm) => farm.plots || [])
      .find((item) => String(item.plot_id) === plotId)

    setFormData((previous) => ({
      ...previous,
      plotId,
      areaUnit: plot?.area_unit || 'acre',
    }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    setError('')
    setSuccess('')

    if (!formData.plotId || !formData.cropId) {
      setError('Please select a farm plot and crop.')
      return
    }

    if (
      selectedPlot &&
      formData.areaUnit === selectedPlot.area_unit &&
      Number(formData.areaUsed) > Number(selectedPlot.area)
    ) {
      setError(
        `Cultivated area cannot exceed the plot area of ${selectedPlot.area} ${selectedPlot.area_unit}.`
      )
      return
    }

    setSaving(true)

    try {
      const payload = {
        ...formData,
        plotId: Number(formData.plotId),
        cropId: Number(formData.cropId),
        seasonYear: Number(formData.seasonYear),
        areaUsed: Number(formData.areaUsed),
      }

      await api.post('/cycles', payload)

      setSuccess('Crop cycle created successfully!')
      setFormData(initialFormData)
      setShowForm(false)

      await loadCropData()
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to create crop cycle. Please try again.'
      )
    } finally {
      setSaving(false)
    }
  }

  const activeCycles = cycles.filter(
    (cycle) => cycle.status === 'active'
  )

  const totalArea = activeCycles.reduce(
    (total, cycle) => total + Number(cycle.area_used || 0),
    0
  )

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-green-700">
            CROP INTELLIGENCE
          </p>

          <h1 className="mt-2 text-2xl font-bold text-gray-900 sm:text-3xl">
            Crop Management
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Track crop cycles, cultivation expenses, harvest and sales.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowForm(true)
            setError('')
            setSuccess('')
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-green-800"
        >
          <Plus size={18} />
          Add Crop Cycle
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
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
          icon={Sprout}
          label="Active Crop Cycles"
          value={activeCycles.length}
          iconColor="text-green-700"
        />

        <SummaryCard
          icon={CalendarDays}
          label="Active Cultivated Area"
          value={`${totalArea.toFixed(2)} Units`}
          iconColor="text-blue-700"
        />

        <SummaryCard
          icon={IndianRupee}
          label="Cultivation Expenses"
          value="₹0"
          iconColor="text-orange-700"
        />
      </div>

      {showForm && (
        <section className="rounded-2xl border border-green-100 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-gray-900">
                Create Crop Cycle
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Enter your cultivation details.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
              aria-label="Close form"
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <FormField label="Farm Plot" required>
                <select
                  name="plotId"
                  value={formData.plotId}
                  onChange={handlePlotChange}
                  required
                  className="form-input"
                >
                  <option value="">Select a plot</option>
                  {farms.map((farm) => (
                    <optgroup
                      key={farm.farm_id}
                      label={farm.farm_name}
                    >
                      {(farm.plots || []).map((plot) => (
                        <option
                          key={plot.plot_id}
                          value={plot.plot_id}
                        >
                          {plot.plot_name} ({plot.area} {plot.area_unit})
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </FormField>

              <FormField label="Crop" required>
                <select
                  name="cropId"
                  value={formData.cropId}
                  onChange={handleChange}
                  required
                  className="form-input"
                >
                  <option value="">Select a crop</option>
                  {crops.map((crop) => (
                    <option
                      key={crop.crop_id}
                      value={crop.crop_id}
                    >
                      {crop.name_en}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label="Season" required>
                <select
                  name="seasonName"
                  value={formData.seasonName}
                  onChange={handleChange}
                  required
                  className="form-input"
                >
                  <option value="Kharif">Kharif</option>
                  <option value="Rabi">Rabi</option>
                  <option value="Zaid">Zaid</option>
                  <option value="Summer">Summer</option>
                </select>
              </FormField>

              <FormField label="Season Year" required>
                <input
                  type="number"
                  name="seasonYear"
                  min="2000"
                  max="2100"
                  value={formData.seasonYear}
                  onChange={handleChange}
                  required
                  className="form-input"
                />
              </FormField>

              <FormField label="Cultivated Area" required>
                <input
                  type="number"
                  name="areaUsed"
                  min="0.0001"
                  step="0.0001"
                  value={formData.areaUsed}
                  onChange={handleChange}
                  required
                  placeholder="Example: 2"
                  className="form-input"
                />
              </FormField>

              <FormField label="Area Unit" required>
                <select
                  name="areaUnit"
                  value={formData.areaUnit}
                  onChange={handleChange}
                  required
                  className="form-input"
                >
                  <option value="acre">Acre</option>
                  <option value="hectare">Hectare</option>
                  <option value="guntha">Guntha</option>
                </select>
              </FormField>

              <FormField label="Sowing Date">
                <input
                  type="date"
                  name="sowingDate"
                  value={formData.sowingDate}
                  onChange={handleChange}
                  className="form-input"
                />
              </FormField>

              <FormField label="Expected Harvest Date">
                <input
                  type="date"
                  name="expectedHarvestDate"
                  min={formData.sowingDate || undefined}
                  value={formData.expectedHarvestDate}
                  onChange={handleChange}
                  className="form-input"
                />
              </FormField>
            </div>

            {farms.every(
              (farm) => !farm.plots || farm.plots.length === 0
            ) && (
              <p className="rounded-lg bg-yellow-50 p-3 text-sm text-yellow-800">
                No plots found. Add a farm plot before creating a crop cycle.
              </p>
            )}

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-700 px-6 py-3 text-sm font-semibold text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving && (
                  <LoaderCircle size={17} className="animate-spin" />
                )}
                {saving ? 'Saving...' : 'Save Crop Cycle'}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-3">
          <MapPin className="text-green-700" size={22} />
          <h2 className="text-lg font-bold text-gray-800">
            Your Crop Records
          </h2>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <LoaderCircle
              className="animate-spin text-green-700"
              size={30}
            />
          </div>
        ) : cycles.length === 0 ? (
          <div className="py-12 text-center">
            <Sprout size={38} className="mx-auto text-green-300" />

            <h3 className="mt-4 font-semibold text-gray-700">
              No crop cycles found
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              Add a crop cycle to start tracking your farming activities.
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {cycles.map((cycle) => (
              <div
                key={cycle.cycle_id}
                className="rounded-xl border border-gray-100 p-4 transition hover:border-green-200"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h3 className="font-bold text-gray-900">
                      {cycle.name_en}
                    </h3>
                    <p className="mt-1 text-sm text-gray-500">
                      {cycle.farm_name} · {cycle.plot_name}
                    </p>
                  </div>

                  <span className="w-fit rounded-full bg-green-50 px-3 py-1 text-xs font-semibold capitalize text-green-700">
                    {cycle.status}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
                  <div>
                    <p className="text-gray-500">Season</p>
                    <p className="mt-1 font-medium text-gray-800">
                      {cycle.season_name} {cycle.season_year}
                    </p>
                  </div>

                  <div>
                    <p className="text-gray-500">Area</p>
                    <p className="mt-1 font-medium text-gray-800">
                      {cycle.area_used} {cycle.area_unit}
                    </p>
                  </div>

                  <div>
                    <p className="text-gray-500">Sowing Date</p>
                    <p className="mt-1 font-medium text-gray-800">
                      {formatDate(cycle.sowing_date)}
                    </p>
                  </div>

                  <div>
                    <p className="text-gray-500">Expected Harvest</p>
                    <p className="mt-1 font-medium text-gray-800">
                      {formatDate(cycle.expected_harvest_date)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

function SummaryCard({ icon: Icon, label, value, iconColor }) {
  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
      <Icon className={iconColor} size={24} />
      <p className="mt-4 text-sm text-gray-500">{label}</p>
      <h2 className="mt-1 text-2xl font-bold text-gray-900">
        {value}
      </h2>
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

function formatDate(value) {
  if (!value) return 'Not provided'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return 'Not provided'

  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

export default CropManagement
