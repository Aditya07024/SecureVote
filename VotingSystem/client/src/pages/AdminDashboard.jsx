import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../lib/axios';
import { useAuth } from '../context/AuthContext';

const tabs = ['Overview', 'Parties', 'Elections', 'Approvals'];

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { logout, user } = useAuth();
  const [activeTab, setActiveTab] = useState('Overview');
  const [dashboard, setDashboard] = useState(null);
  const [parties, setParties] = useState([]);
  const [elections, setElections] = useState([]);
  const [constituencies, setConstituencies] = useState([]);
  const [selectedElectionId, setSelectedElectionId] = useState('');
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    title: '',
    description: '',
    constituencyId: '',
    startsAt: '',
    endsAt: '',
    resultDate: '',
    partyIds: [],
  });

  const selectedElection = elections.find((election) => election.id === selectedElectionId);

  const fillSampleElection = () => {
    setForm((current) => ({
      ...current,
      title: 'Sample General Election',
      description: 'A sample election for demonstration and testing.',
      constituencyId: constituencies[0]?.id || '',
      startsAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
      endsAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
      resultDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
      partyIds: parties.filter((party) => party.status === 'approved').slice(0, 2).map((party) => party.id),
    }));
  };

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [dashboardResponse, partiesResponse, electionsResponse, constituenciesResponse] = await Promise.all([
        api.get('/admin/dashboard'),
        api.get('/admin/parties'),
        api.get('/admin/elections'),
        api.get('/admin/constituencies'),
      ]);

      setDashboard(dashboardResponse.data.data);
      setParties(partiesResponse.data.data.parties);
      setElections(electionsResponse.data.data.elections);
      setConstituencies(constituenciesResponse.data.data.constituencies);

      setSelectedElectionId((current) => {
        const nextElections = electionsResponse.data.data.elections;
        if (current && nextElections.some((election) => election.id === current)) {
          return current;
        }

        return nextElections[0]?.id || '';
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchSubmissions = async (electionId) => {
    if (!electionId) {
      setSubmissions([]);
      return;
    }

    const response = await api.get(`/admin/elections/${electionId}/submissions`);
    setSubmissions(response.data.data.submissions);
  };

  useEffect(() => {
    if (!user || user.role !== 'admin') {
      return;
    }

    fetchAll().catch((error) => {
      toast.error(error.response?.data?.error || 'Unable to load commission dashboard');
    });
  }, [user]);

  useEffect(() => {
    fetchSubmissions(selectedElectionId).catch(() => setSubmissions([]));
  }, [selectedElectionId]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const updatePartyStatus = async (partyId, status) => {
    try {
      await api.patch(`/admin/parties/${partyId}/status`, { status });
      await fetchAll();
      toast.success(`Party ${status}`);
    } catch (error) {
      toast.error(error.response?.data?.error || 'Unable to update party');
    }
  };

  const toggleParty = (partyId) => {
    setForm((current) => ({
      ...current,
      partyIds: current.partyIds.includes(partyId)
        ? current.partyIds.filter((id) => id !== partyId)
        : [...current.partyIds, partyId],
    }));
  };

  const createElection = async (event) => {
    event.preventDefault();

    try {
      await api.post('/admin/elections', form);
      setForm({
        title: '',
        description: '',
        constituencyId: '',
        startsAt: '',
        endsAt: '',
        resultDate: '',
        partyIds: [],
      });
      await fetchAll();
      toast.success('Election created');
    } catch (error) {
      toast.error(error.response?.data?.error || 'Unable to create election');
    }
  };

  const updateElectionStatus = async (electionId, status) => {
    try {
      await api.patch(`/admin/elections/${electionId}`, { status });
      await fetchAll();
      toast.success(`Election moved to ${status}`);
    } catch (error) {
      toast.error(error.response?.data?.error || 'Unable to update election');
    }
  };

  const reviewSubmission = async (submissionId, status) => {
    try {
      await api.patch(`/admin/elections/${selectedElectionId}/submissions/${submissionId}`, { status });
      await Promise.all([fetchAll(), fetchSubmissions(selectedElectionId)]);
      toast.success(`Submission ${status}`);
    } catch (error) {
      toast.error(error.response?.data?.error || 'Unable to review submission');
    }
  };

  const publishResults = async (electionId) => {
    try {
      await api.post(`/admin/elections/${electionId}/publish-results`);
      await fetchAll();
      toast.success('Results published');
    } catch (error) {
      toast.error(error.response?.data?.error || 'Unable to publish results');
    }
  };

  return (
    <div className="min-h-screen bg-stone-950 px-4 py-8 text-white">
      <div className="mx-auto max-w-7xl">
        {loading ? (
          <div className="mb-6 rounded-[1.5rem] border border-white/10 bg-white/5 p-5 text-stone-300">
            Refreshing Election Commission dashboard...
          </div>
        ) : null}

        <div className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.35em] text-amber-300">Election Commission</p>
            <h1 className="mt-3 text-3xl font-semibold">Control room</h1>
            <p className="mt-2 text-stone-400">Single env-based commission login active for {user?.email}</p>
          </div>
          <button className="rounded-full border border-red-500/30 px-5 py-2 text-sm text-red-300" onClick={handleLogout} type="button">
            Logout
          </button>
        </div>

        <div className="flex flex-wrap gap-3">
          {tabs.map((tab) => (
            <button
              key={tab}
              className={`rounded-full px-4 py-2 text-sm ${activeTab === tab ? 'bg-amber-400 text-stone-950' : 'border border-white/10 bg-white/5 text-stone-300'}`}
              onClick={() => setActiveTab(tab)}
              type="button"
            >
              {tab}
            </button>
          ))}
        </div>

        {activeTab === 'Overview' && dashboard ? (
          <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-5">
            {Object.entries(dashboard.counts).map(([key, value]) => (
              <div key={key} className="rounded-[1.5rem] border border-white/10 bg-white/5 p-5">
                <p className="text-sm capitalize text-stone-400">{key.replace(/([A-Z])/g, ' $1')}</p>
                <p className="mt-3 text-4xl font-semibold">{value}</p>
              </div>
            ))}
          </div>
        ) : null}

        {activeTab === 'Parties' ? (
          <div className="mt-6 space-y-4">
            {parties.map((party) => (
              <div key={party.id} className="rounded-[1.5rem] border border-white/10 bg-white/5 p-6">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="flex items-start gap-4">
                    {party.logo_url ? <img className="h-16 w-16 rounded-2xl object-cover ring-1 ring-white/10" src={party.logo_url} alt={party.name} /> : null}
                    <div>
                    <h2 className="text-2xl font-semibold">{party.name}</h2>
                    <p className="mt-2 text-stone-300">{party.slogan || party.description}</p>
                    <p className="mt-3 text-sm text-stone-400">Leader: {party.leader_name} | Contact: {party.contact_email || party.leader_email}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <span className="rounded-full border border-white/10 px-4 py-2 text-sm uppercase text-amber-200">{party.status}</span>
                    <button className="rounded-full bg-emerald-400 px-4 py-2 text-sm font-medium text-stone-950" onClick={() => updatePartyStatus(party.id, 'approved')} type="button">Approve</button>
                    <button className="rounded-full bg-rose-400 px-4 py-2 text-sm font-medium text-stone-950" onClick={() => updatePartyStatus(party.id, 'rejected')} type="button">Reject</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {activeTab === 'Elections' ? (
          <div className="mt-6 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
            <form className="rounded-[1.75rem] border border-white/10 bg-white/5 p-6" onSubmit={createElection}>
              <h2 className="text-2xl font-semibold">Schedule election</h2>
              <div className="mt-5 grid gap-4">
                <input className="rounded-2xl border border-white/10 bg-stone-950 px-4 py-3" placeholder="Election title" value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} required />
                <textarea className="rounded-2xl border border-white/10 bg-stone-950 px-4 py-3" rows={3} placeholder="Description" value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} />
                <select className="rounded-2xl border border-white/10 bg-stone-950 px-4 py-3" value={form.constituencyId} onChange={(event) => setForm((current) => ({ ...current, constituencyId: event.target.value }))} required>
                  <option value="">Select constituency</option>
                  {constituencies.map((constituency) => (
                    <option key={constituency.id} value={constituency.id}>{constituency.name}, {constituency.state}</option>
                  ))}
                </select>
                <input className="rounded-2xl border border-white/10 bg-stone-950 px-4 py-3" type="datetime-local" value={form.startsAt} onChange={(event) => setForm((current) => ({ ...current, startsAt: event.target.value }))} required />
                <input className="rounded-2xl border border-white/10 bg-stone-950 px-4 py-3" type="datetime-local" value={form.endsAt} onChange={(event) => setForm((current) => ({ ...current, endsAt: event.target.value }))} required />
                <input className="rounded-2xl border border-white/10 bg-stone-950 px-4 py-3" type="datetime-local" value={form.resultDate} onChange={(event) => setForm((current) => ({ ...current, resultDate: event.target.value }))} required />
                <div>
                  <p className="mb-3 text-sm text-stone-400">Invite parties to this election</p>
                  <div className="flex flex-wrap gap-2">
                    {parties.filter((party) => party.status === 'approved').map((party) => (
                      <button
                        key={party.id}
                        className={`rounded-full px-4 py-2 text-sm ${form.partyIds.includes(party.id) ? 'bg-amber-400 text-stone-950' : 'border border-white/10 bg-stone-950 text-stone-300'}`}
                        onClick={() => toggleParty(party.id)}
                        type="button"
                      >
                        {party.name}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={fillSampleElection}
                  className="rounded-2xl border border-amber-400 bg-transparent px-4 py-3 text-sm font-medium text-amber-300 hover:bg-amber-400/10"
                >
                  Fill sample election data
                </button>
                <button className="rounded-2xl bg-amber-400 px-4 py-3 font-medium text-stone-950" type="submit">
                  Create Election
                </button>
              </div>
            </form>

            <div className="space-y-4">
              {elections.map((election) => (
                <div key={election.id} className="rounded-[1.75rem] border border-white/10 bg-white/5 p-6">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div>
                      <h2 className="text-2xl font-semibold">{election.title}</h2>
                      <p className="mt-2 text-stone-400">{election.constituency_name}, {election.constituency_state}</p>
                      <p className="mt-1 text-sm text-stone-500">Voting: {election.starts_at ? new Date(election.starts_at).toLocaleString() : '-'} to {election.ends_at ? new Date(election.ends_at).toLocaleString() : '-'}</p>
                      <p className="mt-1 text-sm text-stone-500">Result date: {election.result_date ? new Date(election.result_date).toLocaleString() : '-'}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button className="rounded-full border border-white/10 px-4 py-2 text-sm text-stone-300" onClick={() => setSelectedElectionId(election.id)} type="button">Open</button>
                      <button className="rounded-full bg-emerald-400 px-4 py-2 text-sm font-medium text-stone-950" onClick={() => { setSelectedElectionId(election.id); updateElectionStatus(election.id, 'active'); }} type="button">Activate</button>
                      <button className="rounded-full bg-stone-200 px-4 py-2 text-sm font-medium text-stone-950" onClick={() => { setSelectedElectionId(election.id); updateElectionStatus(election.id, 'closed'); }} type="button">Close</button>
                      <button className="rounded-full bg-sky-400 px-4 py-2 text-sm font-medium text-stone-950" onClick={() => { setSelectedElectionId(election.id); publishResults(election.id); }} type="button">Publish Result</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {activeTab === 'Approvals' ? (
          <div className="mt-6 grid gap-6 lg:grid-cols-[0.35fr_0.65fr]">
            <div className="rounded-[1.75rem] border border-white/10 bg-white/5 p-4">
              <p className="text-sm uppercase tracking-[0.3em] text-amber-300">Election</p>
              <div className="mt-4 space-y-3">
                {elections.map((election) => (
                  <button
                    key={election.id}
                    className={`w-full rounded-2xl px-4 py-3 text-left ${selectedElectionId === election.id ? 'bg-amber-400 text-stone-950' : 'border border-white/10 bg-stone-950 text-stone-200'}`}
                    onClick={() => setSelectedElectionId(election.id)}
                    type="button"
                  >
                    {election.title}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              {selectedElection ? (
                <div className="rounded-[1.75rem] border border-white/10 bg-white/5 p-6">
                  <h2 className="text-2xl font-semibold">{selectedElection.title}</h2>
                  <p className="mt-2 text-stone-400">{selectedElection.constituency_name}, {selectedElection.constituency_state}</p>
                </div>
              ) : null}

              {submissions.map((submission) => (
                <div key={submission.id} className="rounded-[1.75rem] border border-white/10 bg-white/5 p-6">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div>
                      <h3 className="text-xl font-semibold">{submission.party_name}</h3>
                      <p className="mt-1 text-stone-300">Candidate: {submission.candidate_name}</p>
                      <p className="mt-3 text-sm text-stone-400">Manifesto: {submission.manifesto}</p>
                      <p className="mt-2 text-sm text-stone-400">Propaganda: {submission.propaganda}</p>
                      <p className="mt-2 text-sm text-stone-400">Headquarters: {submission.headquarters_address}</p>
                      <p className="mt-2 text-sm text-stone-400">Contact: {submission.contact_email} | {submission.contact_phone}</p>
                      <p className="mt-2 text-sm text-stone-400">Members: {submission.membership_count}</p>
                      <p className="mt-2 text-sm text-stone-400">Ideology: {submission.ideology}</p>
                      <p className="mt-2 text-sm text-stone-400">Objectives: {submission.objectives}</p>
                      <p className="mt-2 text-sm text-stone-400">Constitutional commitment: {submission.constitutional_commitment}</p>
                      <p className="mt-2 text-sm text-stone-400">Bank details: {submission.bank_account_details}</p>
                      <p className="mt-2 text-sm text-stone-400">PAN: {submission.pan_number}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <span className="rounded-full border border-white/10 px-4 py-2 text-xs uppercase text-amber-200">{submission.status}</span>
                      <button className="rounded-full bg-emerald-400 px-4 py-2 text-sm font-medium text-stone-950" onClick={() => reviewSubmission(submission.id, 'approved')} type="button">Approve</button>
                      <button className="rounded-full bg-rose-400 px-4 py-2 text-sm font-medium text-stone-950" onClick={() => reviewSubmission(submission.id, 'rejected')} type="button">Reject</button>
                    </div>
                  </div>
                </div>
              ))}

              {selectedElection && submissions.length === 0 ? (
                <div className="rounded-[1.75rem] border border-dashed border-white/15 bg-white/5 p-8 text-stone-400">
                  No party submissions for this election yet.
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default AdminDashboard;
