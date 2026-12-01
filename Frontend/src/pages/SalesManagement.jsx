
import { useEffect, useMemo, useState } from 'react'
import {
  ShoppingCart,
  IndianRupee,
  TrendingUp,
  Receipt,
  RefreshCw,
  Search,
  Plus,
  Eye,
  X,
  Save,
  Calendar,
  Package,
} from 'lucide-react'
import api from '../services/api'

function formatMoney(value) {
  return `₹${Number(value || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function formatDate(value) {
  if (!value) return '-'
  return new Date(value).toLocaleDateString('en-IN')
}

function SummaryCard({ title, value, subtitle, icon }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500">{title}</p>
          <p className="mt-2 text-2xl font-bold text-gray-900">{value}</p>
          <p className="mt-1 text-xs text-gray-500">{subtitle}</p>
        </div>
        <div className="rounded-xl bg-green-50 p-3 text-green-700">
          {icon}
        </div>
      </div>
    </div>
  )
}

function SalesManagement() {
  const [sales, setSales] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [selectedSale, setSelectedSale] = useState(null)
  const [saleDetails, setSaleDetails] = useState(null)
  const [detailsLoading, setDetailsLoading] = useState(false)
  // Sale deduction form
const [showDeductionForm, setShowDeductionForm] = useState(false)
const [savingDeduction, setSavingDeduction] = useState(false)

const [deductionForm, setDeductionForm] = useState({
  deductionType: 'Market Commission',
  amount: '',
  description: '',
})

  const [showSaleForm, setShowSaleForm] = useState(false)
  const [cycles, setCycles] = useState([])
  const [harvests, setHarvests] = useState([])
  const [formLoading, setFormLoading] = useState(false)
  const [savingSale, setSavingSale] = useState(false)

  const [saleForm, setSaleForm] = useState({
    cycleId: '',
    harvestId: '',
    saleDate: new Date().toLocaleDateString('en-CA'),
    buyerName: '',
    marketName: '',
    quantitySold: '',
    pricePerUnit: '',
    transportCost: '0.00',
    notes: '',
  })

  // Load existing sales
  const loadSales = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await api.get('/sales')
      setSales(response.data.sales || [])
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to load sales records.'
      )
    } finally {
      setLoading(false)
    }
  }

  // Load crop cycles and harvest batches for the sale form
  const loadSaleFormData = async () => {
    try {
      setFormLoading(true)
      setError('')

      const [cyclesResponse, harvestResponse] = await Promise.all([
        api.get('/cycles'),
        api.get('/harvest'),
      ])

      const availableCycles = (cyclesResponse.data.cycles || []).filter(
        (cycle) =>
          ['active', 'harvested', 'completed'].includes(
            String(cycle.status || '').toLowerCase()
          )
      )

      setCycles(availableCycles)
      setHarvests(harvestResponse.data.harvests || [])
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load crop cycles and harvest batches.'
      )
    } finally {
      setFormLoading(false)
    }
  }

  // Handle form input changes
  const handleSaleFormChange = (event) => {
    const { name, value } = event.target

    setSaleForm((previous) => ({
      ...previous,
      [name]: value,
      ...(name === 'cycleId' ? { harvestId: '' } : {}),
    }))
  }

  // Filter harvest batches according to selected crop cycle
  const filteredHarvests = useMemo(() => {
    if (!saleForm.cycleId) return []

    return harvests.filter(
      (harvest) =>
        Number(harvest.cycle_id) === Number(saleForm.cycleId)
    )
  }, [harvests, saleForm.cycleId])

  const selectedHarvest = filteredHarvests.find(
    (harvest) =>
      Number(harvest.harvest_id) === Number(saleForm.harvestId)
  )

  // Record a new sale
  const handleRecordSale = async (event) => {
    event.preventDefault()

    if (!saleForm.cycleId || !saleForm.harvestId) {
      setError('Please select a crop cycle and harvest batch.')
      return
    }

    if (!saleForm.saleDate) {
      setError('Please select the sale date.')
      return
    }

    if (
      !saleForm.quantitySold ||
      Number(saleForm.quantitySold) <= 0 ||
      !saleForm.pricePerUnit ||
      Number(saleForm.pricePerUnit) <= 0
    ) {
      setError('Quantity and price must be greater than zero.')
      return
    }

    if (!selectedHarvest) {
      setError('Please select a valid harvest batch.')
      return
    }

    if (
      new Date(saleForm.saleDate) <
      new Date(
        `${String(selectedHarvest.harvest_date).slice(0, 10)}T00:00:00`
      )
    ) {
      setError('Sale date cannot be before the harvest date.')
      return
    }

    let createdSaleId = null

    try {
      setSavingSale(true)
      setError('')
      setSuccess('')

      // First create the sale record
      const saleResponse = await api.post('/sales', {
        cycleId: Number(saleForm.cycleId),
        saleDate: saleForm.saleDate,
        buyerName: saleForm.buyerName.trim() || undefined,
        marketName: saleForm.marketName.trim() || undefined,
        transportCost: saleForm.transportCost || '0.00',
        notes: saleForm.notes.trim() || undefined,
      })

      createdSaleId = saleResponse.data.sale.saleId

      // Then attach the harvested produce to the sale
      await api.post(`/sales/${createdSaleId}/items`, {
        harvestId: Number(saleForm.harvestId),
        quantitySold: String(saleForm.quantitySold),
        quantityUnit: selectedHarvest.quantity_unit,
        pricePerUnit: String(saleForm.pricePerUnit),
      })

      setSuccess(`Sale #${createdSaleId} recorded successfully.`)
      setShowSaleForm(false)

      setSaleForm({
        cycleId: '',
        harvestId: '',
        saleDate: new Date().toLocaleDateString('en-CA'),
        buyerName: '',
        marketName: '',
        quantitySold: '',
        pricePerUnit: '',
        transportCost: '0.00',
        notes: '',
      })

      await loadSales()
    } catch (err) {
      const message =
        err.response?.data?.message || 'Unable to record sale.'

      setError(
        createdSaleId
          ? `Sale #${createdSaleId} was created, but its produce item could not be added: ${message}. Do not create another sale.`
          : message
      )

      if (createdSaleId) {
        await loadSales()
      }
    } finally {
      setSavingSale(false)
    }
  }

  // Open the form and load required data
  const openSaleForm = async () => {
    setError('')
    setSuccess('')
    setShowSaleForm(true)
    await loadSaleFormData()
  }

  useEffect(() => {
    loadSales()
  }, [])

  // Search sales
  const filteredSales = useMemo(() => {
    const term = search.toLowerCase().trim()

    if (!term) return sales

    return sales.filter((sale) =>
      [
        sale.buyer_name,
        sale.market_name,
        sale.sale_id,
      ]
        .join(' ')
        .toLowerCase()
        .includes(term)
    )
  }, [sales, search])

  // Calculate sales summary
  const summary = useMemo(() => {
    const activeSales = sales.filter((sale) => !sale.is_voided)

    return {
      totalSales: activeSales.length,
      grossRevenue: activeSales.reduce(
        (sum, sale) => sum + Number(sale.gross_revenue || 0),
        0
      ),
      deductions: activeSales.reduce(
        (sum, sale) => sum + Number(sale.total_deductions || 0),
        0
      ),
      transport: activeSales.reduce(
        (sum, sale) => sum + Number(sale.transport_cost || 0),
        0
      ),
    }
  }, [sales])

  // Open sale details
  const openSaleDetails = async (sale) => {
    try {
      setSelectedSale(sale)
      setSaleDetails(null)
      setDetailsLoading(true)
      setError('')

      const response = await api.get(`/sales/${sale.sale_id}`)
      setSaleDetails(response.data)
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to load sale details.'
      )
      setSelectedSale(null)
    } finally {
      setDetailsLoading(false)
    }
  }

  const closeSaleDetails = () => {
    setSelectedSale(null)
    setSaleDetails(null)
  }
    const handleAddDeduction = async (event) => {
    event.preventDefault()

    if (!selectedSale) return

    if (
      !/^\d+(\.\d{1,2})?$/.test(deductionForm.amount) ||
      Number(deductionForm.amount) <= 0
    ) {
      setError('Enter a valid deduction amount.')
      return
    }

    if (selectedSale.is_voided || saleDetails?.sale?.is_voided) {
      setError('Cannot add deductions to a cancelled sale.')
      return
    }

    setSavingDeduction(true)
    setError('')
    setSuccess('')

    try {
      const response = await api.post(
        `/sales/${selectedSale.sale_id}/deductions`,
        {
          deductionType: deductionForm.deductionType,
          amount: deductionForm.amount,
          description: deductionForm.description.trim(),
        }
      )

      setSuccess(response.data.message || 'Deduction added successfully.')

      setDeductionForm({
        deductionType: 'Market Commission',
        amount: '',
        description: '',
      })

      setShowDeductionForm(false)

      // Refresh the selected sale details
      const detailsResponse = await api.get(
        `/sales/${selectedSale.sale_id}`
      )

      setSaleDetails(detailsResponse.data)

      // Refresh the sales list and summary
      await loadSales()

    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to add deduction.'
      )
    } finally {
      setSavingDeduction(false)
    }
  }

  const closeSaleForm = () => {
    if (savingSale) return
    setShowSaleForm(false)
    setError('')
  }

  return (
    <div className="space-y-6">

      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Sales Management
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage produce sales, buyers, market deductions and earnings.
          </p>
        </div>

        <button
          onClick={openSaleForm}
          className="flex items-center justify-center gap-2 rounded-xl bg-green-700 px-5 py-3 font-semibold text-white hover:bg-green-800"
        >
          <Plus size={18} />
          Record Sale
        </button>
      </div>

      {/* Error message */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Success message */}
      {success && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          {success}
        </div>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Total Sales"
          value={summary.totalSales}
          subtitle="Active sales records"
          icon={<ShoppingCart size={22} />}
        />

        <SummaryCard
          title="Gross Revenue"
          value={formatMoney(summary.grossRevenue)}
          subtitle="Before deductions"
          icon={<IndianRupee size={22} />}
        />

        <SummaryCard
          title="Other Deductions"
          value={formatMoney(summary.deductions)}
          subtitle="Commission and fees"
          icon={<Receipt size={22} />}
        />

        <SummaryCard
          title="Transport Cost"
          value={formatMoney(summary.transport)}
          subtitle="Recorded separately"
          icon={<TrendingUp size={22} />}
        />
      </div>

      {/* Sales history */}
      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              Sales History
            </h2>
            <p className="text-sm text-gray-500">
              Review your recorded produce sales.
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
              placeholder="Search buyer or market..."
              className="w-full rounded-xl border border-gray-300 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-green-600 sm:w-72"
            />
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-gray-500">
            <RefreshCw size={18} className="animate-spin" />
            Loading sales records...
          </div>
        ) : filteredSales.length === 0 ? (
          <div className="py-12 text-center">
            <ShoppingCart size={38} className="mx-auto mb-3 text-gray-300" />
            <p className="font-medium text-gray-700">
              No sales records found
            </p>
            <p className="mt-1 text-sm text-gray-500">
              Your recorded sales will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead>
                <tr className="border-b text-sm text-gray-500">
                  <th className="px-3 py-3">Date</th>
                  <th className="px-3 py-3">Buyer</th>
                  <th className="px-3 py-3">Market</th>
                  <th className="px-3 py-3">Quantity Sold</th>
                  <th className="px-3 py-3">Gross Revenue</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3">Details</th>
                </tr>
              </thead>

              <tbody>
                {filteredSales.map((sale) => (
                  <tr
                    key={sale.sale_id}
                    className="border-b last:border-0 hover:bg-gray-50"
                  >
                    <td className="px-3 py-4 text-sm text-gray-600">
                      {formatDate(sale.sale_date)}
                    </td>

                    <td className="px-3 py-4 text-sm font-medium text-gray-800">
                      {sale.buyer_name || 'Direct Buyer'}
                    </td>

                    <td className="px-3 py-4 text-sm text-gray-600">
                      {sale.market_name || '-'}
                    </td>

                    <td className="px-3 py-4 text-sm text-gray-700">
                      {Number(sale.total_quantity_sold || 0).toLocaleString('en-IN')}
                    </td>

                    <td className="px-3 py-4 text-sm font-semibold text-gray-800">
                      {formatMoney(sale.gross_revenue)}
                    </td>

                    <td className="px-3 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          sale.is_voided
                            ? 'bg-red-50 text-red-700'
                            : 'bg-green-50 text-green-700'
                        }`}
                      >
                        {sale.is_voided ? 'Voided' : 'Active'}
                      </span>
                    </td>

                    <td className="px-3 py-4">
                      <button
                        onClick={() => openSaleDetails(sale)}
                        title="View sale details"
                        className="rounded-lg p-2 text-green-700 hover:bg-green-50"
                      >
                        <Eye size={18} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Record Sale form */}
      {showSaleForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl sm:p-7">

            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  Record New Sale
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Enter the details of your harvested produce sale.
                </p>
              </div>

              <button
                onClick={closeSaleForm}
                disabled={savingSale}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-50"
                aria-label="Close sale form"
              >
                <X size={20} />
              </button>
            </div>

            {formLoading ? (
              <div className="flex items-center justify-center gap-2 py-12 text-gray-500">
                <RefreshCw size={20} className="animate-spin" />
                Loading crop cycles and harvest batches...
              </div>
            ) : (
              <form onSubmit={handleRecordSale} className="space-y-5">

                {/* Crop cycle */}
                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Crop Cycle *
                  </label>

                  <select
                    name="cycleId"
                    value={saleForm.cycleId}
                    onChange={handleSaleFormChange}
                    required
                    className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-green-600"
                  >
                    <option value="">Select crop cycle</option>

                    {cycles.map((cycle) => (
                      <option
                        key={cycle.cycle_id}
                        value={cycle.cycle_id}
                      >
                        {cycle.crop_name || 'Crop'} - {cycle.season_name || 'Season'} {cycle.season_year || ''}
                        {cycle.plot_name ? ` - ${cycle.plot_name}` : ''}
                      </option>
                    ))}
                  </select>

                  {cycles.length === 0 && (
                    <p className="mt-2 text-xs text-amber-700">
                      No eligible crop cycles found. Create an active crop cycle first.
                    </p>
                  )}
                </div>

                {/* Harvest batch */}
                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Harvest Batch *
                  </label>

                  <select
                    name="harvestId"
                    value={saleForm.harvestId}
                    onChange={handleSaleFormChange}
                    required
                    disabled={!saleForm.cycleId}
                    className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-green-600 disabled:bg-gray-100"
                  >
                    <option value="">Select harvest batch</option>

                    {filteredHarvests.map((harvest) => (
                      <option
                        key={harvest.harvest_id}
                        value={harvest.harvest_id}
                      >
                        Batch #{harvest.batch_number} - {harvest.harvest_date} - {harvest.saleable_quantity} {harvest.quantity_unit}
                      </option>
                    ))}
                  </select>

                  {saleForm.cycleId && filteredHarvests.length === 0 && (
                    <p className="mt-2 text-xs text-amber-700">
                      No harvest batches found for this crop cycle.
                    </p>
                  )}
                </div>

                {/* Selected batch information */}
                {selectedHarvest && (
                  <div className="rounded-xl border border-green-200 bg-green-50 p-4">
                    <div className="flex items-center gap-2 text-sm font-semibold text-green-800">
                      <Package size={18} />
                      Selected Harvest Batch
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-green-700">Harvested</p>
                        <p className="font-bold text-green-900">
                          {selectedHarvest.harvested_quantity} {selectedHarvest.quantity_unit}
                        </p>
                      </div>

                      <div>
                        <p className="text-green-700">Damaged</p>
                        <p className="font-bold text-green-900">
                          {selectedHarvest.damaged_quantity} {selectedHarvest.quantity_unit}
                        </p>
                      </div>

                      <div>
                        <p className="text-green-700">Saleable quantity</p>
                        <p className="font-bold text-green-900">
                          {selectedHarvest.saleable_quantity} {selectedHarvest.quantity_unit}
                        </p>
                      </div>

                      <div>
                        <p className="text-green-700">Quality</p>
                        <p className="font-bold text-green-900">
                          {selectedHarvest.quality_grade || 'Not specified'}
                        </p>
                      </div>
                    </div>

                    <p className="mt-3 text-xs text-green-800">
                      The backend will verify the remaining unsold quantity when you save.
                    </p>
                  </div>
                )}

                {/* Sale date */}
                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Sale Date *
                  </label>

                  <div className="relative">
                    <Calendar
                      size={18}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />

                    <input
                      type="date"
                      name="saleDate"
                      value={saleForm.saleDate}
                      onChange={handleSaleFormChange}
                      required
                      className="w-full rounded-xl border border-gray-300 px-4 py-3 pl-10 text-sm outline-none focus:border-green-600"
                    />
                  </div>
                </div>

                {/* Buyer and market */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-gray-700">
                      Buyer Name
                    </label>

                    <input
                      type="text"
                      name="buyerName"
                      value={saleForm.buyerName}
                      onChange={handleSaleFormChange}
                      maxLength={100}
                      placeholder="Enter buyer name"
                      className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:border-green-600"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-gray-700">
                      Market Name
                    </label>

                    <input
                      type="text"
                      name="marketName"
                      value={saleForm.marketName}
                      onChange={handleSaleFormChange}
                      maxLength={150}
                      placeholder="e.g. Nashik Market"
                      className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:border-green-600"
                    />
                  </div>
                </div>

                {/* Quantity and price */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-gray-700">
                      Quantity Sold *
                    </label>

                    <input
                      type="number"
                      name="quantitySold"
                      value={saleForm.quantitySold}
                      onChange={handleSaleFormChange}
                      min="0.001"
                      step="0.001"
                      required
                      placeholder="Enter quantity"
                      className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:border-green-600"
                    />

                    {selectedHarvest && (
                      <p className="mt-1 text-xs text-gray-500">
                        Unit: {selectedHarvest.quantity_unit}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-gray-700">
                      Price per Unit (₹) *
                    </label>

                    <input
                      type="number"
                      name="pricePerUnit"
                      value={saleForm.pricePerUnit}
                      onChange={handleSaleFormChange}
                      min="0.01"
                      step="0.01"
                      required
                      placeholder="e.g. 22.00"
                      className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:border-green-600"
                    />
                  </div>
                </div>

                {/* Estimated gross amount */}
                {Number(saleForm.quantitySold) > 0 &&
                  Number(saleForm.pricePerUnit) > 0 && (
                    <div className="rounded-xl bg-gray-50 p-4">
                      <p className="text-sm text-gray-500">
                        Estimated Gross Revenue
                      </p>
                      <p className="mt-1 text-xl font-bold text-green-800">
                        {formatMoney(
                          Number(saleForm.quantitySold) *
                          Number(saleForm.pricePerUnit)
                        )}
                      </p>
                    </div>
                  )}

                {/* Transport cost */}
                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Transport Cost (₹)
                  </label>

                  <input
                    type="number"
                    name="transportCost"
                    value={saleForm.transportCost}
                    onChange={handleSaleFormChange}
                    min="0"
                    step="0.01"
                    required
                    className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:border-green-600"
                  />
                </div>

                {/* Notes */}
                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Notes
                  </label>

                  <textarea
                    name="notes"
                    value={saleForm.notes}
                    onChange={handleSaleFormChange}
                    rows={3}
                    placeholder="Optional sale information..."
                    className="w-full resize-y rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:border-green-600"
                  />
                </div>

                {/* Form actions */}
                <div className="flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={closeSaleForm}
                    disabled={savingSale}
                    className="rounded-xl border border-gray-300 px-5 py-3 font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={savingSale || !cycles.length}
                    className="flex items-center justify-center gap-2 rounded-xl bg-green-700 px-5 py-3 font-semibold text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {savingSale ? (
                      <>
                        <RefreshCw size={18} className="animate-spin" />
                        Saving Sale...
                      </>
                    ) : (
                      <>
                        <Save size={18} />
                        Save Sale
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Sale details modal */}
      {selectedSale && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl">

            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  Sale #{selectedSale.sale_id}
                </h2>

                <p className="text-sm text-gray-500">
                  {selectedSale.buyer_name || 'Direct Buyer'}
                </p>
              </div>

              <button
                onClick={closeSaleDetails}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                aria-label="Close details"
              >
                <X size={20} />
              </button>
            </div>

            {detailsLoading ? (
              <div className="flex items-center justify-center gap-2 py-10 text-gray-500">
                <RefreshCw size={18} className="animate-spin" />
                Loading sale details...
              </div>
            ) : saleDetails ? (
              <div className="space-y-5">

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl bg-gray-50 p-4">
                    <p className="text-xs text-gray-500">Gross Revenue</p>
                    <p className="mt-1 text-lg font-bold">
                      {formatMoney(saleDetails.sale?.gross_revenue)}
                    </p>
                  </div>

                  <div className="rounded-xl bg-gray-50 p-4">
                    <p className="text-xs text-gray-500">Other Deductions</p>
                    <p className="mt-1 text-lg font-bold">
                      {formatMoney(saleDetails.sale?.total_deductions)}
                    </p>
                  </div>

                  <div className="rounded-xl bg-gray-50 p-4">
                    <p className="text-xs text-gray-500">Transport Cost</p>
                    <p className="mt-1 text-lg font-bold">
                      {formatMoney(saleDetails.sale?.transport_cost)}
                    </p>
                  </div>

                  <div className="rounded-xl bg-green-50 p-4">
                    <p className="text-xs text-green-700">
                      Net Proceeds (calculated)
                    </p>

                    <p className="mt-1 text-lg font-bold text-green-800">
                      {formatMoney(
                        Number(saleDetails.sale?.gross_revenue || 0) -
                        Number(saleDetails.sale?.total_deductions || 0) -
                        Number(saleDetails.sale?.transport_cost || 0)
                      )}
                    </p>
                  </div>
                </div>

                {/* Produce items */}
                <div>
                  <h3 className="mb-2 font-semibold text-gray-800">
                    Produce Items
                  </h3>

                  {saleDetails.items?.length ? (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[500px] text-left text-sm">
                        <thead>
                          <tr className="border-b text-gray-500">
                            <th className="py-2">Batch</th>
                            <th className="py-2">Quantity</th>
                            <th className="py-2">Price / Unit</th>
                            <th className="py-2">Amount</th>
                          </tr>
                        </thead>

                        <tbody>
                          {saleDetails.items.map((item) => (
                            <tr
                              key={item.sale_item_id}
                              className="border-b"
                            >
                              <td className="py-3">
                                #{item.batch_number}
                              </td>

                              <td className="py-3">
                                {item.quantity_sold} {item.quantity_unit}
                              </td>

                              <td className="py-3">
                                {formatMoney(item.price_per_unit)}
                              </td>

                              <td className="py-3 font-medium">
                                {formatMoney(item.gross_amount)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500">
                      No produce items recorded.
                    </p>
                  )}
                </div>

                {/* Deductions */}
                <div>
                                  {/* Deductions */}
                <div>
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <h3 className="font-semibold text-gray-800">
                      Other Deductions
                    </h3>

                    {!selectedSale.is_voided &&
                      !saleDetails.sale?.is_voided && (
                        <button
                          type="button"
                          onClick={() => {
                            setError('')
                            setShowDeductionForm(!showDeductionForm)
                          }}
                          className="rounded-lg bg-green-700 px-3 py-2 text-sm font-medium text-white hover:bg-green-800"
                        >
                          {showDeductionForm ? 'Cancel' : '+ Add Deduction'}
                        </button>
                      )}
                  </div>

                  {showDeductionForm && (
                    <form
                      onSubmit={handleAddDeduction}
                      className="mb-4 space-y-3 rounded-xl border border-green-100 bg-green-50 p-4"
                    >
                      <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700">
                          Deduction Type
                        </label>

                        <select
                          value={deductionForm.deductionType}
                          onChange={(e) =>
                            setDeductionForm({
                              ...deductionForm,
                              deductionType: e.target.value,
                            })
                          }
                          className="w-full rounded-lg border border-gray-300 bg-white p-2.5 text-sm"
                        >
                          <option>Market Commission</option>
                          <option>Loading Charges</option>
                          <option>Unloading Charges</option>
                          <option>Weighing Charges</option>
                          <option>Other</option>
                        </select>
                      </div>

                      <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700">
                          Amount (₹)
                        </label>

                        <input
                          type="number"
                          min="0.01"
                          step="0.01"
                          value={deductionForm.amount}
                          onChange={(e) =>
                            setDeductionForm({
                              ...deductionForm,
                              amount: e.target.value,
                            })
                          }
                          placeholder="Enter deduction amount"
                          required
                          className="w-full rounded-lg border border-gray-300 bg-white p-2.5 text-sm"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700">
                          Description (Optional)
                        </label>

                        <input
                          type="text"
                          maxLength={255}
                          value={deductionForm.description}
                          onChange={(e) =>
                            setDeductionForm({
                              ...deductionForm,
                              description: e.target.value,
                            })
                          }
                          placeholder="Add a short description"
                          className="w-full rounded-lg border border-gray-300 bg-white p-2.5 text-sm"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={savingDeduction}
                        className="w-full rounded-lg bg-green-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {savingDeduction ? 'Saving...' : 'Save Deduction'}
                      </button>
                    </form>
                  )}

                  {saleDetails.deductions?.length ? (
                    <div className="space-y-2">
                      {saleDetails.deductions.map((item) => (
                        <div
                          key={item.deduction_id}
                          className="flex justify-between rounded-lg bg-gray-50 p-3 text-sm"
                        >
                          <span>{item.deduction_type}</span>

                          <span className="font-semibold">
                            {formatMoney(item.amount)}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500">
                      No deductions recorded.
                    </p>
                  )}
                </div>
                </div>

              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  )
}

export default SalesManagement
