import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

const Login = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const fillAdminCredentials = () => {
    setEmail('Election_India@gmail.com');
    setPassword('Elect123456789');
  };

  const fillPartyCredentials = () => {
    setEmail('party@civicchain.in');
    setPassword('Party@1234');
  };

  const fillVoterCredentials = () => {
    setEmail('voter@civicchain.in');
    setPassword('Voter@1234');
  };

  useEffect(() => {
    const role = searchParams.get('role');

    if (role === 'admin') {
      fillAdminCredentials();
    } else if (role === 'party') {
      fillPartyCredentials();
    } else if (role === 'voter') {
      fillVoterCredentials();
    }
  }, [searchParams]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);

    try {
      const user = await login(email, password);
      const roleRoutes = {
        admin: '/admin',
        party: '/party',
        voter: '/dashboard',
      };
      navigate(roleRoutes[user.role] || '/dashboard', { replace: true });
    } catch (error) {
      toast.error(error.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,_#123,_transparent_45%),linear-gradient(135deg,_#0f172a,_#111827,_#09090b)] px-4">
      <div className="w-full max-w-md rounded-[2rem] border border-emerald-500/20 bg-zinc-950/90 p-8 text-white shadow-2xl shadow-black/40">
        <p className="text-sm uppercase tracking-[0.35em] text-emerald-300">Election Access</p>
        <h1 className="mt-4 text-3xl font-semibold">Sign in to your portal</h1>
        <p className="mt-3 text-sm text-zinc-400">
          Election Commission uses the single env-defined login. Voters and parties use their registered accounts.
        </p>

        <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
          <input
            className="w-full rounded-2xl border border-zinc-800 bg-zinc-900 px-4 py-3 outline-none transition focus:border-emerald-400"
            type="text"
            placeholder="Email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          <input
            className="w-full rounded-2xl border border-zinc-800 bg-zinc-900 px-4 py-3 outline-none transition focus:border-emerald-400"
            type="password"
            placeholder="Password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
          <div className="space-y-2">
            <button
              className="w-full rounded-2xl border border-emerald-400 bg-transparent px-4 py-2 text-sm font-medium text-emerald-300 hover:bg-emerald-500/10"
              type="button"
              onClick={fillAdminCredentials}
            >
              Fill Admin Credentials
            </button>
            <button
              className="w-full rounded-2xl border border-blue-400 bg-transparent px-4 py-2 text-sm font-medium text-blue-300 hover:bg-blue-500/10"
              type="button"
              onClick={fillPartyCredentials}
            >
              Fill Party Credentials
            </button>
            <button
              className="w-full rounded-2xl border border-purple-400 bg-transparent px-4 py-2 text-sm font-medium text-purple-300 hover:bg-purple-500/10"
              type="button"
              onClick={fillVoterCredentials}
            >
              Fill Voter Credentials
            </button>
          </div>
          <button
            className="w-full rounded-2xl bg-emerald-400 px-4 py-3 font-medium text-zinc-950 transition hover:bg-emerald-300 disabled:opacity-60"
            type="submit"
            disabled={loading}
          >
            {loading ? 'Signing in...' : 'Login'}
          </button>
        </form>

        <div className="mt-6 grid gap-3 text-sm text-zinc-400">
          <p>Voter account: <Link className="text-emerald-300 hover:text-emerald-200" to="/register">register here</Link></p>
          <p>Party account: <Link className="text-emerald-300 hover:text-emerald-200" to="/party-register">register here</Link></p>
        </div>
      </div>
    </div>
  );
};

export default Login;
