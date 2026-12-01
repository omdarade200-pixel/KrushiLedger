
import {
  TrendingUp,
  Sprout,
  Milk,
  MapPin,
  CalendarDays,
  IndianRupee,
  BarChart3,
} from 'lucide-react'

function MarketPrices() {
  return (
    <div className="space-y-8">

      {/* Page Heading */}
      <div>
        <p className="text-sm font-medium text-green-700">
          MARKET INTELLIGENCE
        </p>

        <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-gray-900">
          Market Prices
        </h1>

        <p className="mt-2 text-sm text-gray-500">
          Track agricultural mandi rates and local milk market prices.
        </p>
      </div>

      {/* Agricultural Mandi Prices */}
      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">

        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-green-100 p-3">
            <Sprout className="text-green-700" size={24} />
          </div>

          <div>
            <h2 className="text-lg font-bold text-gray-800">
              Agricultural Mandi Prices
            </h2>
            <p className="text-sm text-gray-500">
              Crop-wise and market-wise price information.
            </p>
          </div>
        </div>

        {/* Mandi Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">

          <select className="rounded-xl border border-gray-200 p-3 text-sm text-gray-600">
            <option value="">Select Crop</option>
            <option>Onion</option>
            <option>Wheat</option>
            <option>Tomato</option>
          </select>

          <select className="rounded-xl border border-gray-200 p-3 text-sm text-gray-600">
            <option value="">Select Market</option>
            <option>Nashik</option>
            <option>Lasalgaon</option>
            <option>Pimpalgaon</option>
          </select>

          <input
            type="date"
            className="rounded-xl border border-gray-200 p-3 text-sm text-gray-600"
          />

        </div>

        {/* Mandi Price Table */}
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[550px] text-left">
            <thead>
              <tr className="border-b border-gray-100 text-sm text-gray-500">
                <th className="py-3">Market Price</th>
                <th className="py-3">Minimum</th>
                <th className="py-3">Maximum</th>
                <th className="py-3">Modal</th>
              </tr>
            </thead>

            <tbody>
              <tr>
                <td colSpan="4" className="py-10 text-center text-sm text-gray-500">
                  No verified mandi prices available.
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <p className="mt-4 text-xs text-gray-400">
          Prices will display their official source and last-updated date.
          Rates will not be fabricated.
        </p>

      </section>

      {/* Milk Market Prices */}
      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">

        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-blue-100 p-3">
            <Milk className="text-blue-700" size={24} />
          </div>

          <div>
            <h2 className="text-lg font-bold text-gray-800">
              Milk Market Prices
            </h2>
            <p className="text-sm text-gray-500">
              Compare cow and buffalo milk rates.
            </p>
          </div>
        </div>

        {/* Milk Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">

          <select className="rounded-xl border border-gray-200 p-3 text-sm text-gray-600">
            <option value="">Select Milk Type</option>
            <option>Cow Milk</option>
            <option>Buffalo Milk</option>
          </select>

          <select className="rounded-xl border border-gray-200 p-3 text-sm text-gray-600">
            <option value="">Select Location</option>
            <option>Nashik</option>
            <option>Sinnar</option>
          </select>

          <select className="rounded-xl border border-gray-200 p-3 text-sm text-gray-600">
            <option value="">Select Dairy Centre</option>
            <option>Collection Centre</option>
            <option>Local Dairy</option>
          </select>

        </div>

        {/* Milk Price Empty State */}
        <div className="mt-6 rounded-xl bg-blue-50 p-8 text-center">
          <IndianRupee size={32} className="mx-auto text-blue-400" />

          <h3 className="mt-3 font-semibold text-gray-800">
            No verified milk rates available
          </h3>

          <p className="mt-2 text-sm text-gray-500">
            Current cow and buffalo milk rates will appear here when
            reliable source data is available.
          </p>
        </div>

      </section>

      {/* Price History */}
      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">

        <div className="flex items-center gap-3">
          <BarChart3 className="text-purple-700" size={23} />
          <h2 className="text-lg font-bold text-gray-800">
            Market Price History
          </h2>
        </div>

        <div className="py-10 text-center">
          <TrendingUp size={36} className="mx-auto text-purple-300" />

          <h3 className="mt-3 font-semibold text-gray-700">
            No price history available
          </h3>

          <p className="mt-2 text-sm text-gray-500">
            Historical mandi and milk prices will appear here.
          </p>
        </div>

      </section>

    </div>
  )
}

export default MarketPrices
