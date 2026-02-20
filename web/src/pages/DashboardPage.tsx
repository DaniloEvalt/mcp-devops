import { useEffect, useState } from 'react';
import { getStats } from '../lib/api';
import type { Stats, AuditLog } from '../lib/api';
import { Users, Server, ShieldBan, Activity, Ban } from 'lucide-react';

const statCards = [
  { key: 'totalUsers' as const, label: 'Usuários Ativos', icon: Users, color: 'indigo' },
  { key: 'totalHosts' as const, label: 'Hosts Registrados', icon: Server, color: 'emerald' },
  { key: 'totalRules' as const, label: 'Regras de Bloqueio', icon: ShieldBan, color: 'amber' },
  { key: 'totalExecs' as const, label: 'Total de Execuções', icon: Activity, color: 'blue' },
  { key: 'blockedExecs' as const, label: 'Comandos Bloqueados', icon: Ban, color: 'red' },
];

const colorClasses: Record<string, string> = {
  indigo: 'bg-indigo-500/10 text-indigo-600',
  emerald: 'bg-emerald-500/10 text-emerald-600',
  amber: 'bg-amber-500/10 text-amber-600',
  blue: 'bg-blue-500/10 text-blue-600',
  red: 'bg-red-500/10 text-red-600',
};

function StatCardSkeleton() {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 animate-pulse">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-slate-200" />
        <div className="flex-1">
          <div className="h-4 bg-slate-200 rounded w-24 mb-2" />
          <div className="h-8 bg-slate-200 rounded w-16" />
        </div>
      </div>
    </div>
  );
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getStats()
      .then(setStats)
      .finally(() => setLoading(false));
  }, []);

  const logs = stats?.recentLogs?.slice(0, 10) ?? [];

  return (
    <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-800">Dashboard</h1>
          <p className="mt-1 text-slate-600">Visão geral do MCP DevOps</p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <StatCardSkeleton key={i} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {statCards.map(({ key, label, icon: Icon, color }) => (
              <div
                key={key}
                className="bg-white rounded-xl border border-slate-200 p-5 hover:shadow-md transition-shadow"
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2.5 rounded-lg ${colorClasses[color]}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-600">{label}</p>
                    <p className="text-xl font-semibold text-slate-900">
                      {stats ? String(stats[key]) : '—'}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-lg font-semibold text-slate-800">Logs de Auditoria Recentes</h2>
            <p className="text-sm text-slate-600 mt-0.5">Últimas 10 execuções</p>
          </div>
          {loading ? (
            <div className="p-5 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-12 bg-slate-100 rounded animate-pulse" />
              ))}
            </div>
          ) : logs.length === 0 ? (
            <div className="p-8 text-center text-slate-500">Nenhum log de auditoria encontrado.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50 text-left text-sm text-slate-600">
                    <th className="px-5 py-3 font-medium">Usuário</th>
                    <th className="px-5 py-3 font-medium">Ferramenta</th>
                    <th className="px-5 py-3 font-medium">Comando</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                    <th className="px-5 py-3 font-medium">Data</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log: AuditLog) => (
                    <tr key={log.id} className="border-t border-slate-100 hover:bg-slate-50/50">
                      <td className="px-5 py-3 text-slate-800">{log.user_name}</td>
                      <td className="px-5 py-3 text-slate-700">{log.tool_name}</td>
                      <td className="px-5 py-3 text-slate-700 font-mono text-sm max-w-xs truncate">
                        {log.command ?? log.params ?? '—'}
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${
                            log.blocked ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          {log.blocked ? 'Bloqueado' : 'Executado'}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-slate-600 text-sm">{formatDate(log.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
  );
}
