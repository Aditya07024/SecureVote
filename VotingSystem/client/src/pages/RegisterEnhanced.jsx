import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../lib/axios';
import { useAuth } from '../context/AuthContext';
import FingerprintCapture from '../components/FingerprintCapture';
import PhotoCapture from '../components/PhotoCapture';

const RegisterEnhanced = () => {
  const navigate = useNavigate();
  const { persistSession } = useAuth();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [constituency, setConstituency] = useState(null);
  const [otpHint, setOtpHint] = useState('');
  const [fingerprint, setFingerprint] = useState(null);
  const [photo, setPhoto] = useState(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    aadhaarNumber: '',
    otp: '',
  });

  const sampleVoterData = {
    name: 'Sample Voter',
    email: 'sample.voter@example.com',
    password: 'Voter@1234',
    aadhaarNumber: '100000000001',
    otp: '123456',
  };

  const fillSampleStepOne = () => {
    setForm((current) => ({
      ...current,
      name: sampleVoterData.name,
      email: sampleVoterData.email,
      password: sampleVoterData.password,
      aadhaarNumber: sampleVoterData.aadhaarNumber,
      otp: '',
    }));
  };

  const fillSampleStepTwo = () => {
    setForm((current) => ({
      ...current,
      otp: otpHint || sampleVoterData.otp,
    }));
    setFingerprint({ pattern: [{ x: 1, y: 1 }, { x: 20, y: 20 }, { x: 40, y: 12 }], image: 'sample-fingerprint' });
    setPhoto({ photo: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBD...', timestamp: new Date().toISOString() });
  };

  const updateField = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
  };

  const startRegistration = async (event) => {
    event.preventDefault();
    setLoading(true);

    try {
      const response = await api.post('/auth/register/voter/init', form);
      setConstituency(response.data.data.constituency);
      setOtpHint(response.data.data.otpHint || '');
      setStep(2);
      toast.success('OTP generated and constituency matched');
    } catch (error) {
      toast.error(error.response?.data?.error || 'Unable to start voter registration');
    } finally {
      setLoading(false);
    }
  };

  const finishRegistration = async (event) => {
    event.preventDefault();

    if (!fingerprint || !photo) {
      toast.error('Fingerprint and face photo are required');
      return;
    }

    setLoading(true);

    try {
      const response = await api.post('/auth/register/voter/verify', {
        email: form.email,
        otp: form.otp,
        fingerprintPattern: fingerprint.pattern,
        photoData: photo.photo,
      });

      const { token, refreshToken, user } = response.data.data;
      persistSession(token, refreshToken, user);
      toast.success('Voter registration completed');
      navigate('/dashboard', { replace: true });
    } catch (error) {
      toast.error(error.response?.data?.error || 'Unable to complete registration');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-stone-950 px-4 py-8">
      <div className="w-full max-w-4xl rounded-[2rem] border border-sky-900/40 bg-slate-950/95 p-8 text-white shadow-2xl shadow-black/40">
        <p className="text-sm uppercase tracking-[0.35em] text-sky-300">Voter Registration</p>
        <h1 className="mt-4 text-3xl font-semibold">Create your voter account</h1>
        <p className="mt-3 text-sm text-slate-400">
          Aadhaar decides your constituency. OTP is currently controlled by env and biometrics are captured to stop duplicate voting.
        </p>

        {step === 1 ? (
          <form className="mt-8 grid gap-5 md:grid-cols-2" onSubmit={startRegistration}>
            <input className="rounded-2xl border border-slate-700 bg-slate-900 px-4 py-3" placeholder="Full name" value={form.name} onChange={updateField('name')} required />
            <input className="rounded-2xl border border-slate-700 bg-slate-900 px-4 py-3" type="email" placeholder="Email" value={form.email} onChange={updateField('email')} required />
            <input className="rounded-2xl border border-slate-700 bg-slate-900 px-4 py-3 md:col-span-2" type="password" placeholder="Password" value={form.password} onChange={updateField('password')} required />
            <input className="rounded-2xl border border-slate-700 bg-slate-900 px-4 py-3 md:col-span-2" placeholder="12 digit Aadhaar number" value={form.aadhaarNumber} onChange={updateField('aadhaarNumber')} required />
            <button
              type="button"
              onClick={fillSampleStepOne}
              className="md:col-span-2 rounded-2xl border border-sky-300 bg-transparent px-4 py-3 text-sm font-medium text-sky-200 hover:bg-sky-500/10"
            >
              Fill sample voter details
            </button>
            <button className="md:col-span-2 rounded-2xl bg-sky-400 px-4 py-3 font-medium text-slate-950 transition hover:bg-sky-300 disabled:opacity-60" type="submit" disabled={loading}>
              {loading ? 'Matching Aadhaar and sending OTP...' : 'Continue'}
            </button>
          </form>
        ) : null}

        {step === 2 ? (
          <form className="mt-8 space-y-6" onSubmit={finishRegistration}>
            <div className="rounded-3xl border border-sky-400/20 bg-sky-400/10 p-5 text-sky-100">
              <p className="text-sm uppercase tracking-[0.3em] text-sky-200">Constituency</p>
              <h2 className="mt-2 text-2xl font-semibold">{constituency?.name}</h2>
              <p className="text-sm text-sky-200/80">{constituency?.state}</p>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="space-y-4 rounded-3xl border border-slate-800 bg-slate-900 p-5">
                <label className="block text-sm text-slate-300">OTP</label>
                <input className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-center text-2xl tracking-[0.4em]" placeholder="123456" value={form.otp} onChange={updateField('otp')} required />
                <button
                  type="button"
                  onClick={fillSampleStepTwo}
                  className="mt-3 rounded-2xl border border-sky-300 bg-transparent px-4 py-3 text-sm font-medium text-sky-200 hover:bg-sky-500/10"
                >
                  Fill sample OTP + biometrics
                </button>
                <p className="text-xs text-slate-500">
                  {otpHint ? `Current sample OTP from env: ${otpHint}` : 'Enter the OTP sent to the registered contact'}
                </p>
                <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4">
                  <p className="text-sm text-slate-300">Fingerprint</p>
                  <div className="mt-3">
                    <FingerprintCapture onCapture={setFingerprint} isLoading={loading} />
                  </div>
                </div>
              </div>

              <div className="rounded-3xl border border-slate-800 bg-slate-900 p-5">
                <p className="text-sm text-slate-300">Face photo</p>
                <div className="mt-3">
                  <PhotoCapture onCapture={setPhoto} isLoading={loading} />
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <button className="flex-1 rounded-2xl border border-slate-700 px-4 py-3 text-slate-300" type="button" onClick={() => setStep(1)}>
                Back
              </button>
              <button className="flex-1 rounded-2xl bg-sky-400 px-4 py-3 font-medium text-slate-950 transition hover:bg-sky-300 disabled:opacity-60" type="submit" disabled={loading}>
                {loading ? 'Creating voter account...' : 'Complete Registration'}
              </button>
            </div>
          </form>
        ) : null}

        <p className="mt-8 text-sm text-slate-400">
          Already registered? <Link className="text-sky-300 hover:text-sky-200" to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
};

export default RegisterEnhanced;
