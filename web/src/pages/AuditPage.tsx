import { useState, useEffect, useCallback } from 'react';
import { getAuditLogs, type AuditLog } from '../lib/api';
import { Search, Filter, ChevronLeft, ChevronRight } from 'lucide-react';

const TRUNCATE_LEN = 50;
const RETENTION_DAYS = 120;

export default function AuditPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 50, total: 0, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [tools, setTools] = useState<string[]>([]);
  const [filters, setFilters] = useState({
    user_name: '',
    host: '',
    tool_name: '',
    date_from: '',
    date_to: '',
    blocked_only: false,
  });

  const loadAudit = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params: Record<string, string> = {
        page: String(page),
        limit: '50',
      };
      if (filters.user_name) params.user_name = filters.user_name;
      if (filters.host) params.host = filters.host;
      if (filters.tool_name) params.tool_name = filters.tool_name;
      if (filters.date_from) params.date_from = filters.date_from + 'T00:00:00';
      if (filters.date_to) params.date_to = filters.date_to + 'T23:59:59';
      if (filters.blocked_only) params.blocked = 'true';

      const res = await getAuditLogs(params);
      setLogs(res.data);
      setPagination(res.pagination);
      setTools((prev) => {
        const next = new Set(prev);
        res.data.forEach((log) => next.add(log.tool_name));
        return Array.from(next).sort();
      });
    } catch {
      setLogs([]);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadAudit(1);
  }, [filters, loadAudit]);

  const handleFilterApply = () => {
    loadAudit(1);
  };

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= pagination.pages) {
      loadAudit(newPage);
    }
  };

  const truncate = (s: string | null) => {
    if (!s) return '-';
    return s.length > TRUNCATE_LEN ? s.slice(0, TRUNCATE_LEN) + '…' : s;
  };

  const resultBadge = (log: AuditLog) => {
    if (log.blocked === 1) {
      return <span className="inline-flex px-2 py-0.5 text-xs font-medium rounded bg-red-100 text-red-800">Bloqueado</span>;
    }
    const r = (log.result || '').toLowerCase();
    if (r === 'success') {
      return <span className="inline-flex px-2 py-0.5 text-xs font-medium rounded bg-green-100 text-green-800">Sucesso</span>;
    }
    if (r === 'error') {
      return <span className="inline-flex px-2 py-0.5 text-xs font-medium rounded bg-amber-100 text-amber-800">Erro</span>;
    }
    return <span className="inline-flex px-2 py-0.5 text-xs font-medium rounded bg-slate-100 text-slate-600">{log.result || '-'}</span>;
  };

  const formatDateTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold text-slate-800">Logs de Auditoria</h1>
          <span className="inline-flex px-2.5 py-1 text-xs font-medium rounded bg-slate-100 text-slate-600">
            Retenção: {RETENTION_DAYS} dias
          </span>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="w-4 h-4 text-slate-500" />
          <span className="text-sm font-medium text-slate-700">Filtros</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Usuário</label>
            <input
              type="text"
              value={filters.user_name}
              onChange={(e) => setFilters((f) => ({ ...f, user_name: e.target.value }))}
              placeholder="Nome do usuário"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Host</label>
            <input
              type="text"
              value={filters.host}
              onChange={(e) => setFilters((f) => ({ ...f, host: e.target.value }))}
              placeholder="Host"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Ferramenta</label>
            <select
              value={filters.tool_name}
              onChange={(e) => setFilters((f) => ({ ...f, tool_name: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            >
              <option value="">Todas</option>
              {tools.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Data de</label>
            <input
              type="date"
              value={filters.date_from}
              onChange={(e) => setFilters((f) => ({ ...f, date_from: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Data até</label>
            <input
              type="date"
              value={filters.date_to}
              onChange={(e) => setFilters((f) => ({ ...f, date_to: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          <div className="flex items-end">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.blocked_only}
                onChange={(e) => setFilters((f) => ({ ...f, blocked_only: e.target.checked }))}
                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span className="text-sm text-slate-700">Apenas bloqueados</span>
            </label>
          </div>
        </div>
        <button
          onClick={handleFilterApply}
          className="flex items-center gap-2 mt-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors text-sm"
        >
          <Search className="w-4 h-4" />
          Filtrar
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <>
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="text-left px-4 py-3 text-sm font-medium text-slate-600">Data/Hora</th>
                    <th className="text-left px-4 py-3 text-sm font-medium text-slate-600">Usuário</th>
                    <th className="text-left px-4 py-3 text-sm font-medium text-slate-600">Ferramenta</th>
                    <th className="text-left px-4 py-3 text-sm font-medium text-slate-600">Host</th>
                    <th className="text-left px-4 py-3 text-sm font-medium text-slate-600">Comando</th>
                    <th className="text-left px-4 py-3 text-sm font-medium text-slate-600">Resultado</th>
                    <th className="text-left px-4 py-3 text-sm font-medium text-slate-600">Bloqueado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 text-slate-600 text-sm whitespace-nowrap">{formatDateTime(log.created_at)}</td>
                      <td className="px-4 py-3 text-slate-800">{log.user_name}</td>
                      <td className="px-4 py-3 text-slate-800 font-mono text-sm">{log.tool_name}</td>
                      <td className="px-4 py-3 text-slate-600 text-sm">{log.host_id || '-'}</td>
                      <td className="px-4 py-3 text-slate-600 text-sm max-w-[200px] truncate" title={log.command || ''}>
                        {truncate(log.command)}
                      </td>
                      <td className="px-4 py-3">{resultBadge(log)}</td>
                      <td className="px-4 py-3">
                        {log.blocked === 1 ? (
                          <span className="text-red-600 font-medium">Sim</span>
                        ) : (
                          <span className="text-slate-400">Não</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {logs.length === 0 && (
              <div className="py-12 text-center text-slate-500">Nenhum log encontrado.</div>
            )}
          </div>

          {pagination.pages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-600">
                Página {pagination.page} de {pagination.pages} ({pagination.total} registros)
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handlePageChange(pagination.page - 1)}
                  disabled={pagination.page <= 1}
                  className="p-2 border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handlePageChange(pagination.page + 1)}
                  disabled={pagination.page >= pagination.pages}
                  className="p-2 border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
