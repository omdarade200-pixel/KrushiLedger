
import {
  Milk,
  Plus,
  Beef,
  Clock,
  Wallet,
  Users,
} from 'lucide-react'

function DairyManagement() {
  return (
    <div className="space-y-8">

      {/* Page Heading */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-blue-700">
            DAIRY INTELLIGENCE
          </p>

          <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-gray-900">
            Dairy Management
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Manage livestock, milk production, sales and dairy expenses.
          </p>
        </div>

        <button className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-700 px-5 py-3 text-sm font-semibold text-white hover:bg-green-800 transition">
          <Plus size={18} />
          Add Animal
        </button>
      </div>

      {/* Dairy Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <Beef className="text-blue-700" size={24} />
          <p className="mt-4 text-sm text-gray-500">Total Animals</p>
          <h2 className="mt-1 text-2xl font-bold text-gray-900">0</h2>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <Milk className="text-green-700" size={24} />
          <p className="mt-4 text-sm text-gray-500">Today's Milk Production</p>
          <h2 className="mt-1 text-2xl font-bold text-gray-900">0 Litres</h2>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <Wallet className="text-orange-700" size={24} />
          <p className="mt-4 text-sm text-gray-500">Milk Sales Income</p>
          <h2 className="mt-1 text-2xl font-bold text-gray-900">₹0</h2>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <Users className="text-purple-700" size={24} />
          <p className="mt-4 text-sm text-gray-500">Milk Customers</p>
          <h2 className="mt-1 text-2xl font-bold text-gray-900">0</h2>
        </div>

      </div>

      {/* Milk Production */}
      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <Clock className="text-blue-700" size={22} />
          <h2 className="text-lg font-bold text-gray-800">
            Daily Milk Production
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5">

          <div className="rounded-xl bg-blue-50 p-5">
            <p className="text-sm font-medium text-blue-700">
              Morning Production
            </p>
            <h3 className="mt-2 text-2xl font-bold text-gray-900">
              0 Litres
            </h3>
          </div>

          <div className="rounded-xl bg-orange-50 p-5">
            <p className="text-sm font-medium text-orange-700">
              Evening Production
            </p>
            <h3 className="mt-2 text-2xl font-bold text-gray-900">
              0 Litres
            </h3>
          </div>

        </div>
      </section>

      {/* Animal Records */}
      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-gray-800">
          Your Livestock
        </h2>

        <div className="py-12 text-center">
          <Beef size={38} className="mx-auto text-blue-300" />

          <h3 className="mt-4 font-semibold text-gray-700">
            No animals registered yet
          </h3>

          <p className="mt-2 text-sm text-gray-500">
            Register your cows and buffaloes to start tracking dairy activities.
          </p>
        </div>
      </section>

    </div>
  )
}

export default DairyManagement
