import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../lib/axios';

const graphColors = [
  'bg-blue-500',
  'bg-emerald-500',
  'bg-amber-500',
  'bg-rose-500',
  'bg-violet-500',
  'bg-cyan-500',
];

const formatDate = (value) => (value ? new Date(value).toLocaleString() : '-');

const getPartyGraph = (results) => {
  const partyMap = new Map();

  for (const entry of results) {
    for (const candidate of entry.result?.candidates || []) {
      const partyName = candidate.party || 'Independent';
      const current = partyMap.get(partyName) || {
        party: partyName,
        votes: 0,
        seats: 0,
      };

      current.votes += Number(candidate.votes || 0);
      if (entry.result?.winner?.party === partyName) {
        current.seats += 1;
      }

      partyMap.set(partyName, current);
    }
  }

  return Array.from(partyMap.values()).sort((left, right) => right.votes - left.votes);
};

const ResultBars = ({ candidates = [] }) => {
  const totalVotes = candidates.reduce((sum, candidate) => sum + Number(candidate.votes || 0), 0);

  return (
    <div className="mt-5 space-y-3">
      {candidates.map((candidate, index) => {
        const votes = Number(candidate.votes || 0);
        const width = totalVotes ? (votes / totalVotes) * 100 : 0;

        return (
          <div key={candidate.id || `${candidate.party}-${candidate.name}`}>
            <div className="flex items-center justify-between gap-3 text-sm">
              <div className="min-w-0">
                <p className="truncate font-medium text-slate-900">{candidate.party || 'Independent'}</p>
                <p className="truncate text-xs text-slate-500">{candidate.name}</p>
              </div>
              <p className="shrink-0 text-slate-600">{votes} votes</p>
            </div>
            <div className="mt-2 h-3 overflow-hidden rounded-full bg-slate-200">
              <div className={`${graphColors[index % graphColors.length]} h-full rounded-full`} style={{ width: `${width}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
};

const ResultsPage = () => {
  const [results, setResults] = useState([]);
  const partyGraph = getPartyGraph(results);
  const totalPublishedVotes = partyGraph.reduce((sum, party) => sum + party.votes, 0);

  useEffect(() => {
    api.get('/elections/results/public')
      .then((response) => setResults(response.data.data.results || []))
      .catch(() => setResults([]));
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-950">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-blue-600">Published Results</p>
            <h1 className="mt-2 text-2xl font-semibold">Declared elections</h1>
          </div>
          <Link className="rounded-full border border-slate-300 bg-white px-5 py-2 text-sm font-medium text-slate-700 shadow-sm hover:border-blue-300 hover:text-blue-700" to="/">
            Back Home
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-12">
        {partyGraph.length ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 className="text-2xl font-semibold">Party vote share</h2>
              <p className="text-sm text-slate-600">Total votes: {totalPublishedVotes}</p>
            </div>

            <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_0.75fr]">
              <div className="space-y-4">
                {partyGraph.map((party, index) => {
                  const width = totalPublishedVotes ? (party.votes / totalPublishedVotes) * 100 : 0;

                  return (
                    <div key={party.party}>
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className={`${graphColors[index % graphColors.length]} h-3 w-3 shrink-0 rounded-full`} />
                          <p className="truncate font-medium">{party.party}</p>
                        </div>
                        <p className="shrink-0 text-slate-600">{party.votes} votes · {width.toFixed(1)}%</p>
                      </div>
                      <div className="mt-2 h-4 overflow-hidden rounded-full bg-slate-200">
                        <div className={`${graphColors[index % graphColors.length]} h-full rounded-full`} style={{ width: `${width}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2">
                {partyGraph.map((party, index) => (
                  <div key={`${party.party}-summary`} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <span className={`${graphColors[index % graphColors.length]} block h-2 w-10 rounded-full`} />
                    <p className="mt-3 truncate text-sm font-medium">{party.party}</p>
                    <p className="mt-1 text-2xl font-semibold">{party.seats}</p>
                    <p className="text-xs text-slate-500">wins</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          {results.map((entry) => (
            <article key={entry.id} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <p className="text-sm text-slate-500">{entry.constituency?.name}, {entry.constituency?.state}</p>
              <h2 className="mt-2 text-2xl font-semibold">{entry.title}</h2>
              <p className="mt-2 text-xs uppercase tracking-[0.25em] text-slate-400">Published {formatDate(entry.publishedAt)}</p>
              <div className="mt-5 rounded-2xl bg-emerald-50 p-4">
                <p className="text-xs uppercase tracking-[0.3em] text-emerald-700">Winner</p>
                <p className="mt-2 text-xl font-semibold">{entry.result?.winner?.name || 'No winner yet'}</p>
                <p className="text-sm text-emerald-800">{entry.result?.winner?.party || 'Pending'}</p>
                <p className="mt-2 text-sm text-emerald-800">Votes: {entry.result?.winner?.votes || 0}</p>
              </div>

              <ResultBars candidates={entry.result?.candidates || []} />
            </article>
          ))}
          {results.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-slate-500">
              No results have been published yet.
            </div>
          ) : null}
        </div>
      </main>
    </div>
  );
};

export default ResultsPage;
