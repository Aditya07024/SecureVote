import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../lib/axios';
import { useAuth } from '../context/AuthContext';

const fileToDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

const samplePartyLogoUrl = 'https://placehold.co/200x200/0f172a/10b981?text=Sample+Logo';

const Register = () => {
  const navigate = useNavigate();
  const { persistSession } = useAuth();
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({
    partyName: '',
    leaderName: '',
    leaderEmail: '',
    password: '',
    slogan: '',
    logoUrl: '',
  });

  const updateField = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
  };

  const handleLogoUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const imageData = await fileToDataUrl(file);
      const response = await api.post('/auth/upload/logo', { imageData });
      setForm((current) => ({ ...current, logoUrl: response.data.data.logoUrl }));
      toast.success('Logo uploaded');
    } catch (error) {
      toast.error(error.response?.data?.error || 'Logo upload failed');
    } finally {
      setUploading(false);
    }
  };

  const fillSampleData = () => {
    const sampleId = Date.now().toString().slice(-6);

    setForm({
      partyName: `Progressive Party ${sampleId}`,
      leaderName: 'Sample Leader',
      leaderEmail: `sample.party.${sampleId}@example.com`,
      password: 'Party@1234',
      slogan: 'Secure, transparent, trusted.',
      logoUrl: samplePartyLogoUrl,
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);

    try {
      const response = await api.post('/auth/register/party', form);
      const { token, refreshToken, user } = response.data.data;
      persistSession(token, refreshToken, user);
      toast.success('Party account created');
      navigate('/party', { replace: true });
    } catch (error) {
      toast.error(error.response?.data?.error || 'Party registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-stone-950 px-4 py-10 text-stone-100">
      <div className="mx-auto max-w-3xl rounded-[2rem] border border-amber-900/30 bg-stone-900/90 p-8 shadow-2xl shadow-black/30">
        <p className="text-sm uppercase tracking-[0.35em] text-amber-400">Political Party Registration</p>
        <h1 className="mt-4 text-3xl font-semibold">Create party account</h1>
        <p className="mt-3 max-w-2xl text-sm text-stone-400">
          Start with party identity only. The full nomination details will be filled later for each election and reviewed by the Election Commission.
        </p>

        <form className="mt-8 grid gap-6 md:grid-cols-2" onSubmit={handleSubmit}>
          <input className="rounded-2xl border border-stone-700 bg-stone-950 px-4 py-3" placeholder="Party name" value={form.partyName} onChange={updateField('partyName')} required />
          <input className="rounded-2xl border border-stone-700 bg-stone-950 px-4 py-3" placeholder="Leader name" value={form.leaderName} onChange={updateField('leaderName')} required />
          <input className="rounded-2xl border border-stone-700 bg-stone-950 px-4 py-3" placeholder="Leader email / login email" type="email" value={form.leaderEmail} onChange={updateField('leaderEmail')} required />
          <input className="rounded-2xl border border-stone-700 bg-stone-950 px-4 py-3" placeholder="Create password" type="password" value={form.password} onChange={updateField('password')} required />
          <textarea className="md:col-span-2 rounded-2xl border border-stone-700 bg-stone-950 px-4 py-3" rows={3} placeholder="Party slogan" value={form.slogan} onChange={updateField('slogan')} required />

          <div className="md:col-span-2 rounded-2xl border border-dashed border-stone-700 bg-stone-950 p-5">
            <p className="text-sm text-stone-300">Party logo</p>
            <input className="mt-3 block w-full text-sm text-stone-300" type="file" accept="image/*" onChange={handleLogoUpload} />
            <p className="mt-2 text-xs text-stone-500">Uploaded to Cloudinary</p>
            {uploading ? <p className="mt-3 text-sm text-amber-300">Uploading logo...</p> : null}
            {form.logoUrl ? (
              <img className="mt-4 h-24 w-24 rounded-2xl object-cover ring-1 ring-stone-700" src={form.logoUrl} alt="Party logo preview" />
            ) : null}
          </div>

          <button
            type="button"
            onClick={fillSampleData}
            className="md:col-span-2 rounded-2xl border border-amber-400 bg-transparent px-4 py-3 text-sm font-medium text-amber-300 hover:bg-amber-500/10"
          >
            Fill sample data
          </button>
          <button className="md:col-span-2 rounded-2xl bg-amber-500 px-4 py-3 font-medium text-stone-950 transition hover:bg-amber-400 disabled:opacity-60" type="submit" disabled={loading || uploading || !form.logoUrl}>
            {loading ? 'Creating party account...' : 'Create Party Account'}
          </button>
        </form>

        <p className="mt-6 text-sm text-stone-400">
          Already have a party account? <Link className="text-amber-300 hover:text-amber-200" to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
