import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../lib/axios';
import { useAuth } from '../context/AuthContext';

const UserDashboard = () => {
  const navigate = useNavigate();
  const { logout, user } = useAuth();
  const [elections, setElections] = useState([]);
  const [constituency, setConstituency] = useState(null);

  useEffect(() => {
    Promise.all([
      api.get('/elections/my-constituency'),
      user?.constituency_id ? api.get(`/auth/constituency/id/${user.constituency_id}`) : Promise.resolve(null),
    ])
      .then(([electionsResponse, constituencyResponse]) => {
        setElections(electionsResponse.data.data.elections);
        if (constituencyResponse) {
          setConstituency(constituencyResponse.data.data.constituency);
        }
      })
      .catch((error) => toast.error(error.response?.data?.error || 'Unable to load your dashboard'));
  }, [user?.constituency_id]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-8 text-white">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.35em] text-sky-300">Voter Dashboard</p>
            <h1 className="mt-3 text-3xl font-semibold">{user?.name}</h1>
            <p className="mt-2 text-slate-400">{constituency ? `${constituency.name}, ${constituency.state}` : 'Constituency pending'}</p>
          </div>
          <button className="rounded-full border border-rose-400/30 px-5 py-2 text-sm text-rose-300" onClick={handleLogout} type="button">
            Logout
          </button>
        </div>

        <div className="grid gap-6 lg:grid-cols-[0.45fr_0.55fr]">
          <div className="rounded-[1.75rem] border border-white/10 bg-white/5 p-6">
            <h2 className="text-2xl font-semibold">Identity status</h2>
            <div className="mt-5 space-y-4 text-sm text-slate-300">
              <div className="rounded-2xl bg-slate-950 p-4">Aadhaar-linked constituency: {constituency ? `${constituency.name}, ${constituency.state}` : 'Not found'}</div>
              <div className="rounded-2xl bg-slate-950 p-4">OTP verification: completed</div>
              <div className="rounded-2xl bg-slate-950 p-4">Biometric registration: {user?.is_biometric_registered ? 'completed' : 'pending'}</div>
            </div>
          </div>

          <div className="rounded-[1.75rem] border border-white/10 bg-white/5 p-6">
            <h2 className="text-2xl font-semibold">Constituency elections</h2>
            <div className="mt-5 space-y-4">
              {elections.map((election) => {
                const receiptId = user?.has_voted?.[election.id] || localStorage.getItem(`receipt:${election.id}`);

                return (
                  <div key={election.id} className="rounded-2xl bg-slate-950 p-5">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                      <div>
                        <h3 className="text-xl font-semibold">{election.title}</h3>
                        <p className="mt-2 text-sm text-slate-400">{election.description}</p>
                        <p className="mt-2 text-xs uppercase tracking-[0.3em] text-sky-300">{election.status}</p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {election.status === 'active' && !receiptId ? (
                          <button className="rounded-full bg-sky-400 px-4 py-2 text-sm font-medium text-slate-950" onClick={() => navigate('/vote', { state: { electionId: election.id } })} type="button">
                            Vote now
                          </button>
                        ) : null}
                        {receiptId ? (
                          <button className="rounded-full border border-white/10 px-4 py-2 text-sm text-slate-200" onClick={() => navigate(`/receipt/${receiptId}`)} type="button">
                            View receipt
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                );
              })}
              {elections.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/15 p-6 text-slate-400">
                  No elections scheduled yet for your constituency.
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserDashboard;
