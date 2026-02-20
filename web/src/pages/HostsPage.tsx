import { useState, useEffect } from 'react';
import { Server } from 'lucide-react';
import { getHosts, type Host } from '../lib/api';

export default function HostsPage() {
  const [hosts, setHosts] = useState<Host[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    getHosts()
      .then(setHosts)
      .catch(() => setHosts([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-slate-800">
          Hosts Registrados
        </h1>
        <p className="mt-2 text-slate-600">
          Gerenciamento de hosts via MCP tools (add_host/remove_host)
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-slate-500">
          Carregando...
        </div>
      ) : hosts.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <Server className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-600">Nenhum host registrado</p>
          <p className="mt-1 text-sm text-slate-500">
            Use as ferramentas MCP add_host/remove_host para gerenciar hosts
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="text-left px-4 py-3 text-sm font-medium text-slate-600">
                  ID
                </th>
                <th className="text-left px-4 py-3 text-sm font-medium text-slate-600">
                  Host
                </th>
                <th className="text-left px-4 py-3 text-sm font-medium text-slate-600">
                  Porta
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {hosts.map((host) => (
                <tr key={host.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 text-slate-800 font-mono text-sm">
                    {host.id}
                  </td>
                  <td className="px-4 py-3 text-slate-800">{host.host}</td>
                  <td className="px-4 py-3 text-slate-600">{host.port}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
