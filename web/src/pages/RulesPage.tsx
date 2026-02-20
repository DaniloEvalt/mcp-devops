import { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2, ShieldBan } from 'lucide-react';
import {
  getRules,
  createRule,
  updateRule,
  deleteRule,
  type BlockedRule,
} from '../lib/api';

const MATCH_TYPES = [
  { value: 'contains', label: 'Contém' },
  { value: 'regex', label: 'Regex' },
  { value: 'startswith', label: 'Começa com' },
] as const;

export default function RulesPage() {
  const [rules, setRules] = useState<BlockedRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<BlockedRule | null>(null);
  const [form, setForm] = useState({
    pattern: '',
    description: '',
    match_type: 'contains' as 'contains' | 'regex' | 'startswith',
  });

  const loadRules = async () => {
    setLoading(true);
    try {
      const data = await getRules();
      setRules(data);
    } catch {
      setRules([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRules();
  }, []);

  const openCreateModal = () => {
    setEditingRule(null);
    setForm({ pattern: '', description: '', match_type: 'contains' });
    setModalOpen(true);
  };

  const openEditModal = (rule: BlockedRule) => {
    setEditingRule(rule);
    setForm({
      pattern: rule.pattern,
      description: rule.description ?? '',
      match_type: rule.match_type as 'contains' | 'regex' | 'startswith',
    });
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingRule(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingRule) {
        await updateRule(editingRule.id, {
          pattern: form.pattern,
          description: form.description || undefined,
          match_type: form.match_type,
        });
      } else {
        await createRule({
          pattern: form.pattern,
          description: form.description || undefined,
          match_type: form.match_type,
        });
      }
      closeModal();
      loadRules();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erro ao salvar');
    }
  };

  const handleToggle = async (rule: BlockedRule) => {
    try {
      await updateRule(rule.id, { active: rule.active === 1 ? false : true });
      loadRules();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erro ao atualizar');
    }
  };

  const handleDelete = async (rule: BlockedRule) => {
    if (!confirm(`Excluir a regra "${rule.pattern}"?`)) return;
    try {
      await deleteRule(rule.id);
      loadRules();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erro ao excluir');
    }
  };

  const matchTypeLabel = (value: string) =>
    MATCH_TYPES.find((t) => t.value === value)?.label ?? value;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold text-slate-800">
          Regras de Bloqueio de Comandos
        </h1>
        <button
          onClick={openCreateModal}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Nova Regra
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-slate-500">
          Carregando...
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="text-left px-4 py-3 text-sm font-medium text-slate-600">
                  Padrão
                </th>
                <th className="text-left px-4 py-3 text-sm font-medium text-slate-600">
                  Descrição
                </th>
                <th className="text-left px-4 py-3 text-sm font-medium text-slate-600">
                  Tipo
                </th>
                <th className="text-left px-4 py-3 text-sm font-medium text-slate-600">
                  Status
                </th>
                <th className="text-left px-4 py-3 text-sm font-medium text-slate-600">
                  Criada em
                </th>
                <th className="text-right px-4 py-3 text-sm font-medium text-slate-600">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {rules.map((rule) => (
                <tr key={rule.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <code className="text-sm bg-slate-100 px-2 py-1 rounded text-slate-800">
                      {rule.pattern}
                    </code>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {rule.description ?? '-'}
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex px-2 py-0.5 text-xs font-medium rounded bg-slate-100 text-slate-700">
                      {matchTypeLabel(rule.match_type)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex px-2 py-0.5 text-xs font-medium rounded ${
                        rule.active === 1
                          ? 'bg-green-100 text-green-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {rule.active === 1 ? 'Ativa' : 'Inativa'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600 text-sm">
                    {new Date(rule.created_at).toLocaleDateString('pt-BR')}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => openEditModal(rule)}
                        className="p-2 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                        title="Editar"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleToggle(rule)}
                        className="p-2 text-slate-600 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                        title={rule.active === 1 ? 'Desativar' : 'Ativar'}
                      >
                        <ShieldBan className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(rule)}
                        className="p-2 text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Excluir"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rules.length === 0 && (
            <div className="py-12 text-center text-slate-500">
              Nenhuma regra cadastrada. Clique em Nova Regra para criar.
            </div>
          )}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-slate-900/50"
            onClick={closeModal}
          />
          <div className="relative bg-white rounded-xl shadow-xl w-full max-w-md mx-4 p-6">
            <h2 className="text-lg font-semibold text-slate-800 mb-4">
              {editingRule ? 'Editar Regra' : 'Nova Regra'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Padrão
                </label>
                <input
                  type="text"
                  value={form.pattern}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, pattern: e.target.value }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Descrição
                </label>
                <input
                  type="text"
                  value={form.description}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, description: e.target.value }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Tipo de correspondência
                </label>
                <select
                  value={form.match_type}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      match_type: e.target.value as 'contains' | 'regex' | 'startswith',
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                >
                  {MATCH_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="flex-1 px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                >
                  {editingRule ? 'Salvar' : 'Criar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
