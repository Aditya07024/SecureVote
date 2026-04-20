const AuditLog = ({ logs }) => (
  <div className="overflow-x-auto rounded-2xl border border-gray-800">
    <table className="min-w-full divide-y divide-gray-800 text-sm">
      <thead className="bg-gray-950 text-left text-gray-400">
        <tr>
          <th className="px-4 py-3">Action</th>
          <th className="px-4 py-3">Election</th>
          <th className="px-4 py-3">Metadata</th>
          <th className="px-4 py-3">Timestamp</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-gray-800 bg-gray-900 text-gray-200">
        {logs.map((log) => (
          <tr key={log.id}>
            <td className="px-4 py-3">{log.action}</td>
            <td className="px-4 py-3">{log.election_id || '-'}</td>
            <td className="px-4 py-3">
              <code className="text-xs text-yellow-400">{JSON.stringify(log.metadata)}</code>
            </td>
            <td className="px-4 py-3">{new Date(log.created_at).toLocaleString()}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export default AuditLog;
