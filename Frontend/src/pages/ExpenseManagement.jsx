
import { useEffect, useMemo, useState } from 'react'
import {
  Plus,
  IndianRupee,
  Receipt,
  TrendingDown,
  Pencil,
  XCircle,
  RefreshCw,
  Search,
} from 'lucide-react'
import api from '../services/api'

const initialForm = {
  cycleId: '',
  categoryId: '',
  description: '',
  amount: '',
  expenseDate: new Date().toISOString().slice(0, 10),
  quantity: '',
  quantityUnit: '',
}

const formatMoney = (amount) =>
  `₹${Number(amount || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

const formatDate = (date) => {
  if (!date) return '-'
  return new Date(date).toLocaleDateString('en-IN')
}

export default function ExpenseManagement() {
  const [expenses, setExpenses] = useState([])
  const [categories, setCategories] = useState([])
  const [cycles, setCycles] = useState([])
  const [summary, setSummary] = useState({})
  const [categorySummary, setCategorySummary] = useState([])

  const [form, setForm] = useState(initialForm)
  const [editingExpense, setEditingExpense] = useState(null)
  const [voidingExpense, setVoidingExpense] = useState(null)
  const [voidReason, setVoidReason] = useState('')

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

      const [expenseRes, categoryRes, cycleRes, summaryRes] =
        await Promise.all([
          api.get('/expenses'),
          api.get('/expenses/categories'),
          api.get('/cycles'),
          api.get('/expenses/summary'),
        ])

      setExpenses(expenseRes.data.expenses || [])
      setCategories(categoryRes.data.categories || [])
      setCycles(cycleRes.data.cycles || [])
      setSummary(summaryRes.data.summary || {})
      setCategorySummary(summaryRes.data.categorySummary || [])
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to load expense information. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const filteredExpenses = useMemo(() => {
    const value = search.toLowerCase().trim()

    if (!value) return expenses

    return expenses.filter((expense) =>
      [
        expense.crop_name,
        expense.category_name_en,
        expense.description,
        expense.season_name,
      ]
        .filter(Boolean)
        .some((item) => item.toLowerCase().includes(value))
    )
  }, [expenses, search])

  const updateField = (event) => {
    const { name, value } = event.target
    setForm((previous) => ({ ...previous, [name]: value }))
  }

  const resetForm = () => {
    setForm(initialForm)
    setEditingExpense(null)
    setShowForm(false)
  }

  const openAddForm = () => {
    setForm(initialForm)
    setEditingExpense(null)
    setError('')
    setSuccess('')
    setShowForm(true)
  }

  const openEditForm = (expense) => {
    const matchingCategory = categories.find(
      (category) =>
        category.name_en === expense.category_name_en
    )

    if (!matchingCategory) {
      setError('Unable to identify this expense category.')
      return
    }

    setForm({
      cycleId: String(expense.cycle_id),
      categoryId: String(matchingCategory.category_id),
      description: expense.description || '',
      amount: String(expense.amount),
      expenseDate: String(expense.expense_date).slice(0, 10),
      quantity: expense.quantity ?? '',
      quantityUnit: expense.quantity_unit || '',
    })

    setEditingExpense(expense)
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
        categoryId: Number(form.categoryId),
        description: form.description.trim(),
        amount: form.amount,
        expenseDate: form.expenseDate,
        quantity: form.quantity ? form.quantity : null,
        quantityUnit: form.quantity
          ? form.quantityUnit.trim()
          : null,
      }

      if (editingExpense) {
        await api.put(
          `/expenses/${editingExpense.expense_id}`,
          payload
        )
        setSuccess('Expense updated successfully.')
      } else {
        await api.post('/expenses', {
          ...payload,
          cycleId: Number(form.cycleId),
        })
        setSuccess('Expense added successfully.')
      }

      resetForm()
      await loadData()
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to save expense. Please try again.'
      )
    } finally {
      setSaving(false)
    }
  }

  const handleVoidExpense = async () => {
    if (!voidingExpense || !voidReason.trim()) {
      setError('Please enter a cancellation reason.')
      return
    }

    try {
      setSaving(true)
      setError('')

      await api.patch(
        `/expenses/${voidingExpense.expense_id}/void`,
        { reason: voidReason.trim() }
      )

      setSuccess('Expense cancelled successfully.')
      setVoidingExpense(null)
      setVoidReason('')
      await loadData()
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to cancel this expense.'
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
            Expense Management
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Track and manage your cultivation expenses.
          </p>
        </div>

        <button
          onClick={openAddForm}
          className="flex items-center justify-center gap-2 rounded-xl bg-green-700 px-5 py-3 font-semibold text-white hover:bg-green-800"
        >
          <Plus size={18} />
          Add Expense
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <SummaryCard
          title="Total Expenses"
          value={formatMoney(summary.totalExpenses)}
          subtitle="Active cultivation expenses"
          icon={<IndianRupee size={22} />}
        />

        <SummaryCard
          title="Expense Records"
          value={summary.totalExpenseCount || 0}
          subtitle="Recorded expense entries"
          icon={<Receipt size={22} />}
        />
      </div>

      {showForm && (
        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-900">
              {editingExpense ? 'Edit Expense' : 'Add New Expense'}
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
            {!editingExpense && (
              <FormField label="Crop Cycle" required>
                <select
                  name="cycleId"
                  value={form.cycleId}
                  onChange={updateField}
                  required
                  className="form-input"
                >
                  <option value="">Select crop cycle</option>
                  {cycles.map((cycle) => (
                    <option
                      key={cycle.cycle_id}
                      value={cycle.cycle_id}
                    >
                      {cycle.name_en} - {cycle.season_name}{' '}
                      {cycle.season_year} ({cycle.farm_name})
                    </option>
                  ))}
                </select>
              </FormField>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Expense Category" required>
                <select
                  name="categoryId"
                  value={form.categoryId}
                  onChange={updateField}
                  required
                  className="form-input"
                >
                  <option value="">Select category</option>
                  {categories.map((category) => (
                    <option
                      key={category.category_id}
                      value={category.category_id}
                    >
                      {category.name_en}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label="Amount (₹)" required>
                <input
                  type="number"
                  name="amount"
                  value={form.amount}
                  onChange={updateField}
                  min="0.01"
                  step="0.01"
                  required
                  placeholder="Enter amount"
                  className="form-input"
                />
              </FormField>

              <FormField label="Expense Date" required>
                <input
                  type="date"
                  name="expenseDate"
                  value={form.expenseDate}
                  onChange={updateField}
                  required
                  className="form-input"
                />
              </FormField>

              <FormField label="Description">
                <input
                  name="description"
                  value={form.description}
                  onChange={updateField}
                  maxLength={255}
                  placeholder="e.g. Fertilizer purchase"
                  className="form-input"
                />
              </FormField>

              <FormField label="Quantity (Optional)">
                <input
                  type="number"
                  name="quantity"
                  value={form.quantity}
                  onChange={updateField}
                  min="0.001"
                  step="0.001"
                  placeholder="e.g. 50"
                  className="form-input"
                />
              </FormField>

              <FormField label="Quantity Unit (Optional)">
                <input
                  name="quantityUnit"
                  value={form.quantityUnit}
                  onChange={updateField}
                  maxLength={20}
                  placeholder="e.g. kg, bags, litres"
                  className="form-input"
                />
              </FormField>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-green-700 px-6 py-3 font-semibold text-white hover:bg-green-800 disabled:opacity-50"
              >
                {saving
                  ? 'Saving...'
                  : editingExpense
                    ? 'Update Expense'
                    : 'Save Expense'}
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

      {voidingExpense && (
        <section className="rounded-2xl border border-red-200 bg-white p-5 shadow-sm">
          <h2 className="font-bold text-gray-900">
            Cancel Expense #{voidingExpense.expense_id}
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            Enter a reason for cancelling this expense.
          </p>

          <textarea
            value={voidReason}
            onChange={(event) => setVoidReason(event.target.value)}
            maxLength={255}
            rows={3}
            placeholder="Enter cancellation reason"
            className="form-input mt-3"
          />

          <div className="mt-3 flex gap-3">
            <button
              onClick={handleVoidExpense}
              disabled={saving || !voidReason.trim()}
              className="rounded-xl bg-red-600 px-5 py-2.5 font-semibold text-white hover:bg-red-700 disabled:opacity-50"
            >
              {saving ? 'Cancelling...' : 'Confirm Cancellation'}
            </button>

            <button
              onClick={() => {
                setVoidingExpense(null)
                setVoidReason('')
              }}
              className="rounded-xl border border-gray-300 px-5 py-2.5"
            >
              Go Back
            </button>
          </div>
        </section>
      )}

      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              Expense History
            </h2>
            <p className="text-sm text-gray-500">
              Your recorded cultivation expenses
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
              placeholder="Search expenses..."
              className="form-input pl-10"
            />
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-gray-500">
            <RefreshCw size={18} className="animate-spin" />
            Loading expenses...
          </div>
        ) : filteredExpenses.length === 0 ? (
          <div className="py-12 text-center">
            <Receipt
              size={38}
              className="mx-auto mb-3 text-gray-300"
            />
            <p className="font-medium text-gray-700">
              No expenses found
            </p>
            <p className="mt-1 text-sm text-gray-500">
              Add your first cultivation expense to get started.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px] text-left">
              <thead>
                <tr className="border-b text-sm text-gray-500">
                  <th className="px-3 py-3">Date</th>
                  <th className="px-3 py-3">Crop</th>
                  <th className="px-3 py-3">Category</th>
                  <th className="px-3 py-3">Description</th>
                  <th className="px-3 py-3">Amount</th>
                  <th className="px-3 py-3">Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredExpenses.map((expense) => (
                  <tr
                    key={expense.expense_id}
                    className="border-b last:border-0 hover:bg-gray-50"
                  >
                    <td className="px-3 py-4 text-sm text-gray-600">
                      {formatDate(expense.expense_date)}
                    </td>

                    <td className="px-3 py-4">
                      <p className="font-medium text-gray-800">
                        {expense.crop_name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {expense.season_name} {expense.season_year}
                      </p>
                    </td>

                    <td className="px-3 py-4 text-sm text-gray-700">
                      {expense.category_name_en}
                    </td>

                    <td className="px-3 py-4 text-sm text-gray-600">
                      {expense.description || '-'}
                      {expense.quantity && (
                        <p className="text-xs text-gray-400">
                          {expense.quantity} {expense.quantity_unit}
                        </p>
                      )}
                    </td>

                    <td className="px-3 py-4 font-semibold text-gray-900">
                      {formatMoney(expense.amount)}
                    </td>

                    <td className="px-3 py-4">
                      <div className="flex gap-2">
                        <button
                          onClick={() => openEditForm(expense)}
                          title="Edit expense"
                          className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          onClick={() => {
                            setVoidingExpense(expense)
                            setVoidReason('')
                            setError('')
                          }}
                          title="Cancel expense"
                          className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                        >
                          <XCircle size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <TrendingDown className="text-green-700" size={21} />
          <h2 className="text-lg font-bold text-gray-900">
            Category-wise Spending
          </h2>
        </div>

        {categorySummary.length === 0 ? (
          <p className="py-5 text-sm text-gray-500">
            No category spending recorded yet.
          </p>
        ) : (
          <div className="space-y-4">
            {categorySummary.map((item) => (
              <div key={item.category_id}>
                <div className="mb-1 flex justify-between gap-3 text-sm">
                  <span className="font-medium text-gray-700">
                    {item.name_en}
                  </span>
                  <span className="font-semibold text-gray-900">
                    {formatMoney(item.totalAmount)}
                  </span>
                </div>

                <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full bg-green-600"
                    style={{
                      width: `${
                        Number(summary.totalExpenses) > 0
                          ? Math.min(
                              100,
                              (Number(item.totalAmount) /
                                Number(summary.totalExpenses)) *
                                100
                            )
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

function SummaryCard({ title, value, subtitle, icon }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-500">{title}</p>
          <h3 className="mt-2 text-2xl font-bold text-gray-900">
            {value}
          </h3>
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
