import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../lib/axios';
import FingerprintCapture from '../components/FingerprintCapture';
import PhotoCapture from '../components/PhotoCapture';

const VotingBooth = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [election, setElection] = useState(null);
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [fingerprint, setFingerprint] = useState(null);
  const [photo, setPhoto] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const electionId = location.state?.electionId;

  useEffect(() => {
    const loadBallot = async () => {
      try {
        let targetElectionId = electionId;

        if (!targetElectionId) {
          const activeResponse = await api.get('/admin/elections/active');
          targetElectionId = activeResponse.data.data.election?.id;
        }

        if (!targetElectionId) {
          setElection(null);
          return;
        }

        const ballotResponse = await api.get(`/elections/${targetElectionId}/ballot`);
        setElection(ballotResponse.data.data.election);
      } catch (error) {
        toast.error(error.response?.data?.error || 'Unable to load ballot');
      } finally {
        setLoading(false);
      }
    };

    loadBallot();
  }, [electionId]);

  const castVote = async () => {
    if (!selectedCandidate || !fingerprint || !photo || !election) {
      toast.error('Select a candidate and capture both biometrics');
      return;
    }

    setSubmitting(true);

    try {
      const tokenResponse = await api.post('/vote/token', { electionId: election.id });
      const voteResponse = await api.post('/vote/cast-with-biometric', {
        electionId: election.id,
        candidateId: selectedCandidate.id,
        token: tokenResponse.data.data.token,
        fingerprintPattern: fingerprint.pattern,
        photoData: photo.photo,
      });

      const receiptId = voteResponse.data.data.receiptId;
      localStorage.setItem(`receipt:${election.id}`, receiptId);
      navigate(`/receipt/${receiptId}`, { replace: true });
    } catch (error) {
      toast.error(error.response?.data?.error || 'Unable to cast vote');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center bg-slate-950 text-white">Loading ballot...</div>;
  }

  if (!election) {
    return <div className="flex min-h-screen items-center justify-center bg-slate-950 text-white">No eligible ballot found.</div>;
  }

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-8 text-white">
      <div className="mx-auto max-w-7xl">
        <div className="rounded-[2rem] border border-white/10 bg-white/5 p-8">
          <p className="text-sm uppercase tracking-[0.35em] text-sky-300">Voting Booth</p>
          <h1 className="mt-3 text-4xl font-semibold">{election.title}</h1>
          <p className="mt-3 max-w-3xl text-slate-400">{election.description}</p>

          <div className="mt-8 grid gap-5 lg:grid-cols-3">
            {(election.candidates || []).map((candidate) => (
              <button
                key={candidate.id}
                className={`rounded-[1.75rem] border p-6 text-left transition ${selectedCandidate?.id === candidate.id ? 'border-sky-300 bg-sky-300/10' : 'border-white/10 bg-slate-950'}`}
                onClick={() => setSelectedCandidate(candidate)}
                type="button"
              >
                <p className="text-4xl">{candidate.symbol}</p>
                <h2 className="mt-4 text-2xl font-semibold">{candidate.name}</h2>
                <p className="mt-2 text-slate-400">{candidate.party}</p>
                <p className="mt-4 text-sm text-slate-500">{candidate.manifesto}</p>
              </button>
            ))}
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <div className="rounded-[1.75rem] border border-white/10 bg-slate-950 p-6">
              <p className="text-sm text-slate-300">Fingerprint verification</p>
              <div className="mt-4">
                <FingerprintCapture onCapture={setFingerprint} isLoading={submitting} />
              </div>
            </div>

            <div className="rounded-[1.75rem] border border-white/10 bg-slate-950 p-6">
              <p className="text-sm text-slate-300">Face verification</p>
              <div className="mt-4">
                <PhotoCapture onCapture={setPhoto} isLoading={submitting} />
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <button className="rounded-full border border-white/10 px-5 py-3 text-slate-200" onClick={() => navigate('/dashboard')} type="button">
              Back to dashboard
            </button>
            <button className="rounded-full bg-sky-400 px-5 py-3 font-medium text-slate-950 disabled:opacity-60" onClick={castVote} type="button" disabled={submitting || !selectedCandidate}>
              {submitting ? 'Submitting secure vote...' : selectedCandidate ? `Vote for ${selectedCandidate.name}` : 'Select a candidate'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VotingBooth;
