
import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import {
  Sprout,
  LayoutDashboard,
  Tractor,
  Milk,
  HeartPulse,
  Newspaper,
  TrendingUp,
  Receipt,
  Package,
  ShoppingCart,
  Menu,
  X,
  Bell,
  Settings,
} from 'lucide-react'

const navigation = [
  { name: 'Dashboard', icon: LayoutDashboard, path: '/' },
  { name: 'Crop Management', icon: Sprout, path: '/crops' },
  { name: 'Expense Management', icon: Receipt, path: '/expenses' },
  { name: 'Harvest Management', icon: Package, path: '/harvest' },
  { name: 'Sales Management', icon: ShoppingCart, path: '/sales' },
  { name: 'Farm Management', icon: Tractor, path: '/farms' },
  { name: 'Dairy Management', icon: Milk, path: '/dairy' },
  { name: 'Animal Healthcare', icon: HeartPulse, path: '/animals' },
  { name: 'News & Updates', icon: Newspaper, path: '/news' },
  { name: 'Market Prices', icon: TrendingUp, path: '/markets' },
]

function AppLayout({ children }) {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className="min-h-screen bg-[#f7f9f5]">

      {/* Mobile Overlay */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-white border-r border-gray-100 p-5 transition-transform duration-300 lg:translate-x-0 ${
          menuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between mb-10">
          <div className="flex items-center gap-3">
            <div className="bg-green-700 p-2.5 rounded-xl">
              <Sprout className="text-white" size={25} />
            </div>

            <div>
              <h1 className="text-xl font-extrabold text-green-900">
                KrishiLedger
              </h1>
              <p className="text-xs text-gray-500">
                Smart Farm Management
              </p>
            </div>
          </div>

          <button
            onClick={() => setMenuOpen(false)}
            className="lg:hidden p-2 rounded-lg hover:bg-gray-100"
            aria-label="Close navigation"
          >
            <X size={20} />
          </button>
        </div>

        <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4">
          Main Menu
        </p>

        <nav className="space-y-2">
          {navigation.map((item) => {
            const Icon = item.icon

            return (
              <NavLink
                key={item.name}
                to={item.path}
                end={item.path === '/'}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
                    isActive
                      ? 'bg-green-700 text-white shadow-md shadow-green-700/20'
                      : 'text-gray-600 hover:bg-green-50 hover:text-green-800'
                  }`
                }
              >
                <Icon size={19} />
                {item.name}
              </NavLink>
            )
          })}
        </nav>

        <div className="absolute bottom-5 left-5 right-5">
          <button className="flex items-center gap-3 w-full p-3 text-gray-600 hover:bg-gray-100 rounded-xl">
            <Settings size={19} />
            <span className="text-sm font-medium">Settings</span>
          </button>
        </div>
      </aside>

      {/* Main Area */}
      <div className="min-h-screen lg:ml-72">

        {/* Top Navbar */}
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-gray-100 px-4 sm:px-8 py-4">
          <div className="flex items-center justify-between">

            <div className="flex items-center gap-3">
              <button
                onClick={() => setMenuOpen(true)}
                className="lg:hidden p-2 rounded-lg hover:bg-gray-100"
                aria-label="Open navigation"
              >
                <Menu size={23} />
              </button>

              <div>
                <h2 className="text-lg font-bold text-gray-800">
                  Welcome to KrishiLedger
                </h2>
                <p className="text-xs text-gray-500">
                  Your farm, managed smarter.
                </p>
              </div>
            </div>

            <button
              className="relative p-3 rounded-xl bg-gray-50 hover:bg-green-50 transition"
              aria-label="Notifications"
            >
              <Bell size={21} className="text-gray-600" />
              <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full" />
            </button>

          </div>
        </header>

        {/* Page Content */}
        <main className="p-4 sm:p-8">
          {children}
        </main>

      </div>
    </div>
  )
}

export default AppLayout
