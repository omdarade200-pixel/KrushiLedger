
import { useEffect, useState } from 'react'
import {
  Tractor,
  MapPin,
  Sprout,
  LandPlot,
  LoaderCircle,
  AlertCircle,
  Plus,
  X,
} from 'lucide-react'

import api from '../services/api'

function FarmManagement() {
  const [farms, setFarms] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [showForm, setShowForm] = useState(false)
  const [selectedFarmId, setSelectedFarmId] = useState(null)
  const [saving, setSaving] = useState(false)

  const [formData, setFormData] = useState({
    farmName: '',
    village: '',
    taluka: '',
    district: '',
    state: 'Maharashtra',
    pincode: '',
  })

  const [plotFormData, setPlotFormData] = useState({
    plotName: '',
    area: '',
    areaUnit: 'acre',
    soilType: '',
  })

  // Fetch farms and their plots
  const fetchFarms = async () => {
    try {
      setError('')

      const response = await api.get('/farms')
      const farmList = response.data.farms || []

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

      setFarms(farmsWithPlots)
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load farm information.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchFarms()
  }, [])

  // Handle farm form changes
  const handleChange = (event) => {
    const { name, value } = event.target

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  // Handle plot form changes
  const handlePlotChange = (event) => {
    const { name, value } = event.target

    setPlotFormData((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  // Create a new farm
  const handleSubmit = async (event) => {
    event.preventDefault()

    try {
      setSaving(true)
      setError('')
      setSuccess('')

      await api.post('/farms', {
        ...formData,
        pincode: formData.pincode || undefined,
      })

      setFormData({
        farmName: '',
        village: '',
        taluka: '',
        district: '',
        state: 'Maharashtra',
        pincode: '',
      })

      setShowForm(false)
      setSuccess('Farm created successfully!')

      await fetchFarms()
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to create farm. Please try again.'
      )
    } finally {
      setSaving(false)
    }
  }

  // Create a new plot under the selected farm
  const handlePlotSubmit = async (event) => {
    event.preventDefault()

    if (!selectedFarmId) return

    try {
      setSaving(true)
      setError('')
      setSuccess('')

      await api.post(`/farms/${selectedFarmId}/plots`, {
        ...plotFormData,
        area: Number(plotFormData.area),
      })

      setPlotFormData({
        plotName: '',
        area: '',
        areaUnit: 'acre',
        soilType: '',
      })

      setSelectedFarmId(null)
      setSuccess('Plot created successfully!')

      await fetchFarms()
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to create plot. Please try again.'
      )
    } finally {
      setSaving(false)
    }
  }

  const totalPlots = farms.reduce(
    (total, farm) => total + farm.plots.length,
    0
  )

  return (
    <div className="space-y-6">

      {/* Page heading */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Farm Management</h1>
          <p className="text-gray-500">
            Manage your farms and agricultural plots.
          </p>
        </div>

        <button
          onClick={() => {
            setShowForm(!showForm)
            setSelectedFarmId(null)
            setError('')
            setSuccess('')
          }}
          className="flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-white hover:bg-green-700"
        >
          {showForm ? <X size={18} /> : <Plus size={18} />}
          {showForm ? 'Close Form' : 'Add Farm'}
        </button>
      </div>

      {/* Add Farm Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-xl border bg-white p-5"
        >
          <h2 className="text-lg font-semibold">Add New Farm</h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">
                Farm Name *
              </label>
              <input
                name="farmName"
                value={formData.farmName}
                onChange={handleChange}
                required
                minLength={2}
                maxLength={100}
                placeholder="Enter farm name"
                className="w-full rounded-lg border p-2"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Village
              </label>
              <input
                name="village"
                value={formData.village}
                onChange={handleChange}
                placeholder="Enter village"
                className="w-full rounded-lg border p-2"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Taluka
              </label>
              <input
                name="taluka"
                value={formData.taluka}
                onChange={handleChange}
                placeholder="Enter taluka"
                className="w-full rounded-lg border p-2"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                District
              </label>
              <input
                name="district"
                value={formData.district}
                onChange={handleChange}
                placeholder="Enter district"
                className="w-full rounded-lg border p-2"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                State
              </label>
              <input
                name="state"
                value={formData.state}
                onChange={handleChange}
                className="w-full rounded-lg border p-2"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Pincode
              </label>
              <input
                name="pincode"
                value={formData.pincode}
                onChange={handleChange}
                maxLength={6}
                pattern="[0-9]{6}"
                placeholder="6-digit pincode"
                className="w-full rounded-lg border p-2"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 rounded-lg bg-green-600 px-5 py-2 text-white hover:bg-green-700 disabled:opacity-60"
          >
            {saving && (
              <LoaderCircle size={18} className="animate-spin" />
            )}
            {saving ? 'Saving...' : 'Save Farm'}
          </button>
        </form>
      )}

      {/* Success and Error Messages */}
      {success && (
        <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
          {success}
        </p>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-lg bg-red-50 p-3 text-red-600">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border bg-white p-5">
          <Tractor className="mb-3 text-green-600" />
          <p className="text-sm text-gray-500">Total Farms</p>
          <h2 className="text-2xl font-bold">{farms.length}</h2>
        </div>

        <div className="rounded-xl border bg-white p-5">
          <LandPlot className="mb-3 text-blue-600" />
          <p className="text-sm text-gray-500">Total Plots</p>
          <h2 className="text-2xl font-bold">{totalPlots}</h2>
        </div>
      </div>

      {/* Loading State */}
      {loading ? (
        <div className="flex items-center gap-2 py-10">
          <LoaderCircle className="animate-spin" />
          Loading farms...
        </div>
      ) : farms.length === 0 ? (
        <div className="rounded-xl border bg-white p-8 text-center">
          <Sprout className="mx-auto mb-3 text-green-600" />
          <h2 className="font-semibold">No farms found</h2>
          <p className="text-sm text-gray-500">
            Add your first farm to get started.
          </p>
        </div>
      ) : (

        /* Farm Cards */
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {farms.map((farm) => (
            <div
              key={farm.farm_id}
              className="rounded-xl border bg-white p-5"
            >
              <h2 className="text-lg font-semibold">
                {farm.farm_name}
              </h2>

              <p className="mt-2 flex items-center gap-2 text-sm text-gray-500">
                <MapPin size={16} />
                {[farm.village, farm.taluka, farm.district]
                  .filter(Boolean)
                  .join(', ') || 'Location not provided'}
              </p>

              {/* Plot Summary and Button */}
              <div className="mt-4 flex items-center justify-between border-t pt-4">
                <div>
                  <p className="text-sm text-gray-500">Total Plots</p>
                  <p className="text-xl font-bold">
                    {farm.plots.length}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedFarmId(farm.farm_id)
                    setPlotFormData({
                      plotName: '',
                      area: '',
                      areaUnit: 'acre',
                      soilType: '',
                    })
                    setError('')
                    setSuccess('')
                  }}
                  className="flex items-center gap-2 rounded-lg border border-green-600 px-3 py-2 text-sm text-green-700 hover:bg-green-50"
                >
                  <Plus size={16} />
                  Add Plot
                </button>
              </div>

              {/* Existing Plot Details */}
              {farm.plots.length > 0 && (
                <div className="mt-4 space-y-2">
                  {farm.plots.map((plot) => (
                    <div
                      key={plot.plot_id}
                      className="rounded-lg bg-gray-50 p-3"
                    >
                      <p className="font-medium">{plot.plot_name}</p>
                      <p className="text-sm text-gray-500">
                        {plot.area} {plot.area_unit}
                        {plot.soil_type && ` • ${plot.soil_type}`}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Add Plot Form */}
      {selectedFarmId !== null && (
        <form
          onSubmit={handlePlotSubmit}
          className="space-y-4 rounded-xl border bg-white p-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Add New Plot</h2>

            <button
              type="button"
              onClick={() => setSelectedFarmId(null)}
              className="text-gray-500 hover:text-red-600"
              aria-label="Close plot form"
            >
              <X size={20} />
            </button>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Plot Name *
            </label>
            <input
              name="plotName"
              value={plotFormData.plotName}
              onChange={handlePlotChange}
              required
              minLength={2}
              placeholder="Enter plot name"
              className="w-full rounded-lg border p-2"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">
                Area *
              </label>
              <input
                type="number"
                name="area"
                value={plotFormData.area}
                onChange={handlePlotChange}
                required
                min="0.01"
                step="0.01"
                placeholder="Enter plot area"
                className="w-full rounded-lg border p-2"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Area Unit *
              </label>
              <select
                name="areaUnit"
                value={plotFormData.areaUnit}
                onChange={handlePlotChange}
                className="w-full rounded-lg border p-2"
              >
                <option value="acre">Acre</option>
                <option value="hectare">Hectare</option>
                <option value="guntha">Guntha</option>
                <option value="sqft">Square Feet</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Soil Type
            </label>
            <input
              name="soilType"
              value={plotFormData.soilType}
              onChange={handlePlotChange}
              placeholder="e.g. Black Soil, Red Soil"
              className="w-full rounded-lg border p-2"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 rounded-lg bg-green-600 px-5 py-2 text-white hover:bg-green-700 disabled:opacity-60"
          >
            {saving && (
              <LoaderCircle size={18} className="animate-spin" />
            )}
            {saving ? 'Saving...' : 'Save Plot'}
          </button>
        </form>
      )}
    </div>
  )
}

export default FarmManagement
