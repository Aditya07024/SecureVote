import { useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import QRCode from 'react-qr-code';
import toast from 'react-hot-toast';
import api from '../lib/axios';

const shortHash = (value = '') =>
  value.length > 32 ? `${value.slice(0, 16)}...${value.slice(-16)}` : value;

const Receipt = () => {
  const { receiptId } = useParams();
  const location = useLocation();
  const [verification, setVerification] = useState(null);
  const data = location.state || {};

  const copy = async (value, label) => {
    await navigator.clipboard.writeText(value);
    toast.success(`${label} copied`);
  };

  const verifyVote = async () => {
    try {
      const response = await api.get(`/vote/verify/${receiptId}`);
      setVerification(response.data.data);
    } catch (error) {
      toast.error(error.response?.data?.error || 'Unable to verify receipt');
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 px-4 py-10 text-white">
      <style>{`
        @keyframes receipt-pop {
          0% { transform: scale(0.8); opacity: 0; }
          100% { transform: scale(1); opacity: 1; }
        }
      `}</style>
      <div className="mx-auto max-w-3xl rounded-3xl border border-gray-800 bg-gray-900 p-8 shadow-2xl shadow-black/30">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/20 text-4xl text-emerald-400" style={{ animation: 'receipt-pop 0.45s ease-out' }}>
            ✓
          </div>
          <div>
            <h1 className="text-3xl font-semibold">Your vote has been recorded</h1>
            <p className="mt-2 text-gray-400">Cryptographically sealed and included in CivicChain.</p>
          </div>
        </div>

        <div className="mt-8 grid gap-4">
          <div className="rounded-2xl border border-gray-800 bg-gray-950 p-4">
            <p className="text-sm uppercase tracking-[0.3em] text-gray-500">Receipt ID</p>
            <div className="mt-2 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <code className="break-all text-sm text-yellow-400">{receiptId}</code>
              <button className="rounded-xl border border-yellow-400/40 px-3 py-2 text-sm text-yellow-300" onClick={() => copy(receiptId, 'Receipt ID')} type="button">Copy</button>
            </div>
          </div>
          <div className="rounded-2xl border border-gray-800 bg-gray-950 p-4">
            <p className="text-sm uppercase tracking-[0.3em] text-gray-500">Block Hash</p>
            <div className="mt-2 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <code className="text-sm text-yellow-400">{shortHash(data.blockHash || '')}</code>
              {data.blockHash ? (
                <button className="rounded-xl border border-yellow-400/40 px-3 py-2 text-sm text-yellow-300" onClick={() => copy(data.blockHash, 'Block hash')} type="button">Copy</button>
              ) : null}
            </div>
          </div>
          <div className="rounded-2xl border border-gray-800 bg-gray-950 p-4">
            <p className="text-sm uppercase tracking-[0.3em] text-gray-500">Merkle Root</p>
            <code className="mt-2 block text-sm text-yellow-400">{shortHash(data.merkleRoot || '')}</code>
          </div>
          <div className="rounded-2xl border border-gray-800 bg-gray-950 p-4">
            <p className="text-sm uppercase tracking-[0.3em] text-gray-500">Timestamp</p>
            <p className="mt-2 text-gray-200">
              {data.timestamp ? new Date(data.timestamp).toLocaleString() : 'Unavailable'}
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="rounded-3xl bg-white p-4">
            <QRCode value={receiptId} />
          </div>
          <div className="flex-1">
            <button className="rounded-2xl bg-indigo-500 px-5 py-3 font-medium" onClick={verifyVote} type="button">
              Verify Vote
            </button>
            {verification ? (
              <div className="mt-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300">
                {verification.found ? 'Verification successful' : 'Receipt not found'}
              </div>
            ) : null}
            <div className="mt-4 rounded-2xl border border-gray-800 bg-gray-950 p-4 text-sm text-gray-400">
              Your vote is cryptographically sealed. The receipt ID proves your vote is included in the Merkle tree without revealing your choice.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Receipt;
