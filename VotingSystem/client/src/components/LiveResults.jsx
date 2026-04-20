const LiveResults = ({ tallies }) => {
  const totalVotes = tallies.reduce((sum, candidate) => sum + candidate.votes, 0);

  return (
    <div className="space-y-4">
      {tallies.map((candidate) => {
        const width = totalVotes ? (candidate.votes / totalVotes) * 100 : 0;

        return (
          <div key={candidate.id} className="rounded-2xl border border-gray-800 bg-gray-950 p-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold">{candidate.name}</h3>
                <p className="text-sm text-gray-400">{candidate.party}</p>
              </div>
              <p className="text-sm text-gray-300">
                {candidate.votes} votes ({width.toFixed(1)}%)
              </p>
            </div>
            <div className="mt-4 h-3 overflow-hidden rounded-full bg-gray-800">
              <div className="h-full rounded-full bg-indigo-500" style={{ width: `${width}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default LiveResults;
