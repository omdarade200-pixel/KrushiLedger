
import {
  HeartPulse,
  Plus,
  Syringe,
  CalendarDays,
  Stethoscope,
  ClipboardList,
} from 'lucide-react'

function AnimalHealthcare() {
  return (
    <div className="space-y-8">

      {/* Page Heading */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-red-700">
            LIVESTOCK HEALTH
          </p>

          <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-gray-900">
            Animal Healthcare
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Track animal health, pregnancy, veterinary visits and vaccinations.
          </p>
        </div>

        <button className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-700 px-5 py-3 text-sm font-semibold text-white hover:bg-green-800 transition">
          <Plus size={18} />
          Add Health Record
        </button>
      </div>

      {/* Health Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <HeartPulse className="text-red-600" size={24} />
          <p className="mt-4 text-sm text-gray-500">Health Records</p>
          <h2 className="mt-1 text-2xl font-bold text-gray-900">0</h2>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <Syringe className="text-blue-700" size={24} />
          <p className="mt-4 text-sm text-gray-500">Vaccinations Recorded</p>
          <h2 className="mt-1 text-2xl font-bold text-gray-900">0</h2>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <CalendarDays className="text-orange-700" size={24} />
          <p className="mt-4 text-sm text-gray-500">Upcoming Reminders</p>
          <h2 className="mt-1 text-2xl font-bold text-gray-900">0</h2>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <Stethoscope className="text-purple-700" size={24} />
          <p className="mt-4 text-sm text-gray-500">Veterinary Visits</p>
          <h2 className="mt-1 text-2xl font-bold text-gray-900">0</h2>
        </div>

      </div>

      {/* Pregnancy and Calving */}
      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <CalendarDays className="text-orange-700" size={22} />
          <h2 className="text-lg font-bold text-gray-800">
            Pregnancy and Calving Records
          </h2>
        </div>

        <div className="py-10 text-center">
          <CalendarDays size={36} className="mx-auto text-orange-300" />

          <h3 className="mt-4 font-semibold text-gray-700">
            No pregnancy records available
          </h3>

          <p className="mt-2 text-sm text-gray-500">
            Track pregnancy confirmations and estimated calving dates.
            Confirm dates with a veterinarian.
          </p>
        </div>
      </section>

      {/* Vaccination and Medical History */}
      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <ClipboardList className="text-green-700" size={22} />
          <h2 className="text-lg font-bold text-gray-800">
            Vaccination and Medical History
          </h2>
        </div>

        <div className="py-10 text-center">
          <Syringe size={36} className="mx-auto text-green-300" />

          <h3 className="mt-4 font-semibold text-gray-700">
            No health records available
          </h3>

          <p className="mt-2 text-sm text-gray-500">
            Animal-specific veterinary and vaccination records will appear here.
          </p>
        </div>
      </section>

    </div>
  )
}

export default AnimalHealthcare
