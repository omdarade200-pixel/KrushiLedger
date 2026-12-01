
import {
  Newspaper,
  Sprout,
  Milk,
  CloudRain,
  Bug,
  Landmark,
  Plus,
} from 'lucide-react'

const newsCategories = [
  {
    title: 'Agriculture News',
    description: 'Latest farming news and agricultural developments.',
    icon: Sprout,
    color: 'bg-green-100 text-green-700',
  },
  {
    title: 'Government Schemes',
    description: 'Government schemes, subsidies and farmer benefits.',
    icon: Landmark,
    color: 'bg-blue-100 text-blue-700',
  },
  {
    title: 'Weather Updates',
    description: 'Weather forecasts, rainfall and farming alerts.',
    icon: CloudRain,
    color: 'bg-sky-100 text-sky-700',
  },
  {
    title: 'Pest and Disease Alerts',
    description: 'Crop pest alerts and disease prevention advisories.',
    icon: Bug,
    color: 'bg-orange-100 text-orange-700',
  },
  {
    title: 'Dairy News',
    description: 'Livestock health, cattle nutrition and dairy techniques.',
    icon: Milk,
    color: 'bg-purple-100 text-purple-700',
  },
  {
    title: 'Dairy Schemes',
    description: 'Dairy subsidies and milk industry updates.',
    icon: Newspaper,
    color: 'bg-pink-100 text-pink-700',
  },
]

function NewsUpdates() {
  return (
    <div className="space-y-8">

      {/* Page Heading */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-green-700">
            FARMING KNOWLEDGE
          </p>

          <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-gray-900">
            News & Updates
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Stay informed about agriculture, dairy, schemes and weather.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3">
          <span className="text-sm text-gray-500">Language:</span>
          <select className="bg-transparent text-sm font-semibold text-gray-800 outline-none">
            <option>English</option>
            <option>मराठी</option>
            <option>हिन्दी</option>
          </select>
        </div>
      </div>

      {/* News Categories */}
      <section>
        <div className="mb-5">
          <h2 className="text-lg font-bold text-gray-800">
            Explore Updates
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Information for your crop and dairy activities.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {newsCategories.map((category) => {
            const Icon = category.icon

            return (
              <div
                key={category.title}
                className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className={`inline-flex rounded-xl p-3 ${category.color}`}>
                  <Icon size={24} />
                </div>

                <h3 className="mt-5 font-bold text-gray-800">
                  {category.title}
                </h3>

                <p className="mt-2 text-sm leading-6 text-gray-500">
                  {category.description}
                </p>

                <p className="mt-5 text-xs font-medium text-gray-400">
                  Updates will appear here
                </p>
              </div>
            )
          })}
        </div>
      </section>

      {/* Latest News */}
      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <Newspaper className="text-green-700" size={22} />
          <h2 className="text-lg font-bold text-gray-800">
            Latest Updates
          </h2>
        </div>

        <div className="py-12 text-center">
          <Newspaper size={38} className="mx-auto text-green-300" />

          <h3 className="mt-4 font-semibold text-gray-700">
            No updates available
          </h3>

          <p className="mt-2 text-sm text-gray-500">
            Verified farming and dairy updates will appear here.
          </p>
        </div>
      </section>

    </div>
  )
}

export default NewsUpdates
