import { useEffect, useState } from 'react';
import { pb } from './lib/pocketbase';
import Chat from './components/Chat';
import { Target, MessageSquare, DollarSign, LayoutDashboard, Plus } from 'lucide-react';

interface Lead {
  id: string;
  nome: string;
  status: string;
  whatsapp: string;
}

type Tab = 'dashboard' | 'chat' | 'funil' | 'financeiro';

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('chat');
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchLeads = async () => {
    try {
      const records = await pb.collection('leads').getFullList<Lead>({ sort: '-created' });
      setLeads(records);
      setLoading(false);
    } catch (err) {
      console.log('Erro:', err);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeads();
  }, []);

  const addLeadRapido = async () => {
    const nome = prompt('Nome do novo Lead:');
    if (!nome) return;
    try {
      await pb.collection('leads').create({ nome, status: 'Sem contato', whatsapp: '(11) 99999-9999' });
      fetchLeads();
    } catch {
      alert('Certifique-se que o PocketBase está ligado!');
    }
  };

  return (
    <div className="flex min-h-screen bg-[#0f0f0f] text-white font-sans">
      <aside className="w-64 bg-[#1a1a1a] border-r border-gray-800 p-6 flex flex-col shrink-0">
        <img src="/logo.png" alt="Wings Logo" className="w-32 mb-10" />
        <nav className="flex-1 space-y-2">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`w-full flex items-center gap-3 p-3 rounded-lg transition-colors ${
              activeTab === 'dashboard'
                ? 'text-[#ff4d00] bg-[#ff4d00]/10 font-medium'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <LayoutDashboard size={20} /> Dashboard
          </button>
          <button
            onClick={() => setActiveTab('funil')}
            className={`w-full flex items-center gap-3 p-3 rounded-lg transition-colors ${
              activeTab === 'funil'
                ? 'text-[#ff4d00] bg-[#ff4d00]/10 font-medium'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Target size={20} /> Funil de Vendas
          </button>
          <button
            onClick={() => setActiveTab('chat')}
            className={`w-full flex items-center gap-3 p-3 rounded-lg transition-colors ${
              activeTab === 'chat'
                ? 'text-[#ff4d00] bg-[#ff4d00]/10 font-medium'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <MessageSquare size={20} /> WhatsApp IA
          </button>
          <button
            onClick={() => setActiveTab('financeiro')}
            className={`w-full flex items-center gap-3 p-3 rounded-lg transition-colors ${
              activeTab === 'financeiro'
                ? 'text-[#ff4d00] bg-[#ff4d00]/10 font-medium'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <DollarSign size={20} /> Financeiro
          </button>
        </nav>
      </aside>

      <main className="flex-1 p-8 overflow-y-auto min-w-0">
        {activeTab === 'chat' ? (
          <div>
            <div className="flex justify-between items-center mb-10">
              <div>
                <h1 className="text-3xl font-bold">WhatsApp IA</h1>
                <p className="text-gray-500">Gestão Wings Company</p>
              </div>
            </div>
            <Chat />
          </div>
        ) : activeTab === 'funil' ? (
          <div>
            <div className="flex justify-between items-center mb-10">
              <div>
                <h1 className="text-3xl font-bold">Funil de Vendas</h1>
                <p className="text-gray-500">Gestão Wings Company</p>
              </div>
            </div>
            <div className="p-20 text-center text-gray-600 bg-[#1a1a1a] rounded-2xl border border-gray-800">
              Funil de vendas em desenvolvimento.
            </div>
          </div>
        ) : activeTab === 'financeiro' ? (
          <div>
            <div className="flex justify-between items-center mb-10">
              <div>
                <h1 className="text-3xl font-bold">Financeiro</h1>
                <p className="text-gray-500">Gestão Wings Company</p>
              </div>
            </div>
            <div className="p-20 text-center text-gray-600 bg-[#1a1a1a] rounded-2xl border border-gray-800">
              Módulo financeiro em desenvolvimento.
            </div>
          </div>
        ) : (
          <div>
            <div className="flex justify-between items-center mb-10">
              <div>
                <h1 className="text-3xl font-bold">Dashboard</h1>
                <p className="text-gray-500">Gestão Wings Company</p>
              </div>
              <button
                onClick={addLeadRapido}
                className="bg-[#ff4d00] hover:bg-[#e64500] text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 transition-all"
              >
                <Plus size={20} /> NOVO LEAD
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
              <div className="bg-[#1a1a1a] p-6 rounded-2xl border border-gray-800">
                <p className="text-gray-400 text-sm">Total de Leads</p>
                <p className="text-4xl font-black mt-2 text-[#ff4d00]">{leads.length}</p>
              </div>
              <div className="bg-[#1a1a1a] p-6 rounded-2xl border border-gray-800">
                <p className="text-gray-400 text-sm">Taxa de Conversão</p>
                <p className="text-4xl font-black mt-2">18.6%</p>
              </div>
              <div className="bg-[#1a1a1a] p-6 rounded-2xl border border-gray-800">
                <p className="text-gray-400 text-sm">Pipeline Ativo</p>
                <p className="text-4xl font-black mt-2 text-green-500">R$ 450k</p>
              </div>
            </div>

            <div className="bg-[#1a1a1a] rounded-2xl border border-gray-800 overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-[#222] text-gray-400 text-xs uppercase">
                  <tr>
                    <th className="p-5">Nome</th>
                    <th className="p-5">Status</th>
                    <th className="p-5">WhatsApp</th>
                  </tr>
                </thead>
                <tbody>
                  {leads.map((lead: Lead) => (
                    <tr key={lead.id} className="border-b border-gray-800 hover:bg-white/5">
                      <td className="p-5">{lead.nome}</td>
                      <td className="p-5">
                        <span className="bg-[#ff4d00]/10 text-[#ff4d00] px-3 py-1 rounded-full text-xs font-bold">
                          {lead.status}
                        </span>
                      </td>
                      <td className="p-5 text-gray-400">{lead.whatsapp}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {leads.length === 0 && !loading && (
                <div className="p-20 text-center text-gray-600">Nenhum lead cadastrado.</div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
