
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'

function Login() {
  const navigate = useNavigate()
  const { login } = useAuth()

  const [step, setStep] = useState('mobile')
  const [fullName, setFullName] = useState('')
  const [mobileNumber, setMobileNumber] = useState('')
  const [otp, setOtp] = useState('')
  const [language, setLanguage] = useState('en')
  const [developmentOTP, setDevelopmentOTP] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const handleRequestOTP = async (event) => {
    event.preventDefault()
    setError('')
    setMessage('')

    if (!/^[6-9]\d{9}$/.test(mobileNumber)) {
      setError('Enter a valid 10-digit Indian mobile number.')
      return
    }

    if (fullName.trim().length < 2) {
      setError('Please enter your full name.')
      return
    }

    try {
      setLoading(true)

      const response = await api.post('/auth/request-otp', {
        fullName: fullName.trim(),
        mobileNumber,
        preferredLanguage: language,
      })

      setDevelopmentOTP(response.data.developmentOTP || '')
      setMessage('OTP request successful. Check your registered mobile.')
      setStep('otp')
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to request OTP. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyOTP = async (event) => {
    event.preventDefault()
    setError('')
    setMessage('')

    if (!/^\d{6}$/.test(otp)) {
      setError('Enter the valid 6-digit OTP.')
      return
    }

    try {
      setLoading(true)

      const response = await api.post('/auth/verify-otp', {
        mobileNumber,
        otp,
        fullName: fullName.trim(),
        preferredLanguage: language,
      })

      login(response.data)
      navigate('/', { replace: true })
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'OTP verification failed. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-stone-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">

        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-green-100 text-3xl">
            🌱
          </div>

          <h1 className="text-3xl font-bold text-green-800">
            KrishiLedger
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Smart Farming. Better Decisions.
          </p>
        </div>

        <div className="mb-6">
          <label className="mb-2 block text-sm font-medium text-gray-700">
            Preferred Language
          </label>

          <select
            value={language}
            onChange={(event) => setLanguage(event.target.value)}
            className="w-full rounded-lg border border-gray-300 p-3 outline-none focus:border-green-600"
          >
            <option value="en">English</option>
            <option value="mr">मराठी</option>
            <option value="hi">हिन्दी</option>
          </select>
        </div>

        {step === 'mobile' ? (
          <form onSubmit={handleRequestOTP} className="space-y-4">
            <h2 className="text-xl font-semibold text-gray-800">
              Farmer Login
            </h2>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Full Name
              </label>

              <input
                type="text"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder="Enter your full name"
                maxLength={100}
                required
                className="w-full rounded-lg border border-gray-300 p-3 outline-none focus:border-green-600"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Mobile Number
              </label>

              <input
                type="tel"
                value={mobileNumber}
                onChange={(event) =>
                  setMobileNumber(event.target.value.replace(/\D/g, '').slice(0, 10))
                }
                placeholder="Enter 10-digit mobile number"
                maxLength={10}
                required
                className="w-full rounded-lg border border-gray-300 p-3 outline-none focus:border-green-600"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-green-700 p-3 font-semibold text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Requesting OTP...' : 'Get OTP'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOTP} className="space-y-4">
            <h2 className="text-xl font-semibold text-gray-800">
              Verify OTP
            </h2>

            <p className="text-sm text-gray-500">
              Enter the 6-digit OTP for mobile number {mobileNumber}.
            </p>

            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={otp}
              onChange={(event) =>
                setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))
              }
              placeholder="Enter 6-digit OTP"
              maxLength={6}
              required
              className="w-full rounded-lg border border-gray-300 p-3 text-center text-xl tracking-widest outline-none focus:border-green-600"
            />

            {developmentOTP && (
              <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                Development OTP: <strong>{developmentOTP}</strong>
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-green-700 p-3 font-semibold text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Verifying...' : 'Verify & Login'}
            </button>

            <button
              type="button"
              onClick={() => {
                setStep('mobile')
                setOtp('')
                setDevelopmentOTP('')
                setError('')
                setMessage('')
              }}
              className="w-full text-sm font-medium text-green-700 hover:underline"
            >
              Change mobile number
            </button>
          </form>
        )}

        {message && (
          <p className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">
            {message}
          </p>
        )}

        {error && (
          <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        <p className="mt-8 text-center text-xs text-gray-400">
          KrishiLedger — Agricultural Intelligence Platform
        </p>
      </div>
    </div>
  )
}

export default Login
