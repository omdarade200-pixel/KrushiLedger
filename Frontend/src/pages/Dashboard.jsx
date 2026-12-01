import {
  Sprout,
  Milk,
  Wallet,
  TrendingUp,
  ArrowUpRight,
} from 'lucide-react'
import { motion } from 'motion/react'

const dashboardStats = [
  {
    title: 'Crop Income',
    value: '₹0',
    description: 'Income from crop sales',
    icon: Sprout,
    iconColor: 'text-green-700',
    iconBackground: 'bg-green-100',
  },
  {
    title: 'Dairy Income',
    value: '₹0',
    description: 'Income from milk sales',
    icon: Milk,
    iconColor: 'text-blue-700',
    iconBackground: 'bg-blue-100',
  },
  {
    title: 'Total Expenses',
    value: '₹0',
    description: 'Crop and dairy expenses',
    icon: Wallet,
    iconColor: 'text-orange-700',
    iconBackground: 'bg-orange-100',
  },
  {
    title: 'Overall Profit',
    value: '₹0',
    description: 'Combined farm profit',
    icon: TrendingUp,
    iconColor: 'text-emerald-700',
    iconBackground: 'bg-emerald-100',
  },
]

function StatCard({ stat, index }) {
  const Icon = stat.icon

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.1 }}
      className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm hover:shadow-md transition-shadow"
    >
      <div className="flex items-center justify-between">
        <div className={`rounded-xl p-3 ${stat.iconBackground}`}>
          <Icon size={23} className={stat.iconColor} />
        </div>

        <ArrowUpRight size={19} className="text-gray-300" />
      </div>

      <div className="mt-5">
        <p className="text-sm font-medium text-gray-500">
          {stat.title}
        </p>

        <h3 className="mt-1 text-2xl font-bold text-gray-900">
          {stat.value}
        </h3>

        <p className="mt-2 text-xs text-gray-400">
          {stat.description}
        </p>
      </div>
    </motion.div>
  )
}

function Dashboard() {
  return (
    <div className="space-y-8">

      {/* Dashboard Heading */}
      <div>
        <p className="text-sm font-medium text-green-700">
          FARM OVERVIEW
        </p>

        <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-gray-900">
          Your Farm Dashboard
        </h1>

        <p className="mt-2 text-sm text-gray-500">
          Manage your farming activities and track your finances.
        </p>
      </div>

      {/* Financial Statistics */}
      <section>
        <div className="mb-5">
          <h2 className="text-lg font-bold text-gray-800">
            Financial Overview
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            A combined overview of your crop and dairy business.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {dashboardStats.map((stat, index) => (
            <StatCard
              key={stat.title}
              stat={stat}
              index={index}
            />
          ))}
          {/* Recent Activity */}
<section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
  <div className="mb-5">
    <h2 className="text-lg font-bold text-gray-800">
      Recent Activity
    </h2>

    <p className="mt-1 text-sm text-gray-500">
      Keep track of your latest farm activities.
    </p>
  </div>

  <div className="py-8 text-center">
    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
      <TrendingUp size={22} className="text-green-700" />
    </div>

    <h3 className="mt-3 font-semibold text-gray-700">
      No recent activities
    </h3>

    <p className="mt-1 text-sm text-gray-500">
      Your farm activities will appear here.
    </p>
  </div>
</section>
        </div>
      </section>
      {/* Farming Activities */}
<section>
  <div className="mb-5">
    <h2 className="text-lg font-bold text-gray-800">
      Farming Activities
    </h2>

    <p className="mt-1 text-sm text-gray-500">
      Manage your crop and dairy activities.
    </p>
  </div>

  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

    {/* Crop Farming */}
    <div className="rounded-2xl bg-white border border-gray-100 p-6 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-green-100 p-3">
          <Sprout size={24} className="text-green-700" />
        </div>

        <div>
          <h3 className="font-bold text-gray-800">
            Crop Farming
          </h3>
          <p className="text-sm text-gray-500">
            Manage your agricultural activities
          </p>
        </div>
      </div>

      <div className="mt-6 rounded-xl bg-green-50 p-4">
        <p className="text-sm text-green-800 font-medium">
          No crop records available yet.
        </p>
        <p className="mt-1 text-xs text-green-700">
          Your crop details will appear here after you add a farm and crop.
        </p>
      </div>
    </div>

    {/* Dairy Farming */}
    <div className="rounded-2xl bg-white border border-gray-100 p-6 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-blue-100 p-3">
          <Milk size={24} className="text-blue-700" />
        </div>

        <div>
          <h3 className="font-bold text-gray-800">
            Dairy Farming
          </h3>
          <p className="text-sm text-gray-500">
            Manage milk production and livestock
          </p>
        </div>
      </div>

      <div className="mt-6 rounded-xl bg-blue-50 p-4">
        <p className="text-sm text-blue-800 font-medium">
          No dairy records available yet.
        </p>
        <p className="mt-1 text-xs text-blue-700">
          Your animal and milk production details will appear here.
        </p>
      </div>
    </div>

  </div>
</section>

      {/* Welcome Section */}
      <section className="overflow-hidden rounded-2xl bg-green-800 p-6 sm:p-8 text-white">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-green-200">
            WELCOME TO KRISHILEDGER
          </p>

          <h2 className="mt-3 text-2xl sm:text-3xl font-bold">
            Smarter Farming Starts Here.
          </h2>

          <p className="mt-3 text-sm leading-6 text-green-100">
            Manage your crops, livestock, milk production and farm
            finances through one simple platform.
          </p>
        </div>
      </section>

    </div>
  )
}

export default Dashboard