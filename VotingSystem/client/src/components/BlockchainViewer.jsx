const shortHash = (value = '') =>
  value.length > 16 ? `${value.slice(0, 8)}...${value.slice(-8)}` : value;

const BlockchainViewer = ({ blocks, brokenAt }) => (
  <div className="grid gap-4">
    {blocks.map((block, index) => {
      const isTampered = brokenAt && index + 1 >= brokenAt;

      return (
        <div
          key={block.id}
          className={`rounded-2xl border p-4 ${
            isTampered ? 'border-red-500/40 bg-red-500/10' : 'border-emerald-500/30 bg-gray-950'
          }`}
        >
          <p className="font-medium">Block #{index + 1}</p>
          <p className="mt-2 text-sm text-yellow-400">Hash: {shortHash(block.blockHash)}</p>
          <p className="mt-1 text-sm text-gray-400">Prev: {shortHash(block.previousHash)}</p>
          <p className="mt-1 text-sm text-gray-500">
            {new Date(block.timestamp).toLocaleString()}
          </p>
        </div>
      );
    })}
  </div>
);

export default BlockchainViewer;
