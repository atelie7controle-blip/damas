
import React, { useState, useEffect, useMemo } from 'react';
import { Layout } from './components/Layout';
import { Appointment, AppointmentStatus, Product, Service, ProfessionalSettings, IntegrationConfig } from './types';
import { SERVICES, INITIAL_PRODUCTS, PROFESSIONALS, ATELIE_ADDRESS, MAPS_URL } from './constants';
import { 
  Calendar, 
  Package, 
  ChevronRight, 
  Plus, 
  CheckCircle, 
  XCircle,
  LogOut,
  User,
  Trash2,
  FileText,
  Smartphone,
  Settings,
  Zap,
  MapPin,
  MessageSquare,
  Bot,
  Edit,
  Download,
  TrendingUp,
  Clock,
  CalendarCheck,
  Scissors
} from 'lucide-react';
import { geminiService } from './services/geminiService';

// --- COMPONENTE DE AGENDAMENTO DO CLIENTE ---
const ClientBooking: React.FC<{ 
  onBook: (a: Appointment) => void,
  appointments: Appointment[],
  professionalSettings: ProfessionalSettings[],
  currentAddress: string
}> = ({ onBook, appointments, professionalSettings, currentAddress }) => {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    name: '',
    whatsapp: '',
    professionalId: '',
    category: '',
    serviceId: '',
    date: '',
    time: ''
  });

  const selectedProfessional = professionalSettings.find(p => p.id === formData.professionalId);
  
  // Categorias filtradas pelos serviços que a profissional escolhida faz
  const categories = useMemo(() => {
    if (!selectedProfessional) return [];
    const proServices = SERVICES.filter(s => selectedProfessional.serviceIds.includes(s.id));
    return Array.from(new Set(proServices.map(s => s.category)));
  }, [selectedProfessional]);

  // Serviços filtrados pela categoria e pela profissional
  const filteredServices = useMemo(() => {
    if (!selectedProfessional || !formData.category) return [];
    return SERVICES.filter(s => s.category === formData.category && selectedProfessional.serviceIds.includes(s.id));
  }, [selectedProfessional, formData.category]);

  const availableTimes = useMemo(() => {
    if (!selectedProfessional || !formData.date) return [];
    
    const selectedDate = new Date(formData.date + 'T00:00:00');
    const dayOfWeek = selectedDate.getDay();

    if (!selectedProfessional.availability.daysOfWeek.includes(dayOfWeek)) {
      return [];
    }

    const times: string[] = [];
    const [startH, startM] = selectedProfessional.availability.startTime.split(':').map(Number);
    const [endH, endM] = selectedProfessional.availability.endTime.split(':').map(Number);
    
    let current = new Date();
    current.setHours(startH, startM, 0, 0);
    const end = new Date();
    end.setHours(endH, endM, 0, 0);

    while (current < end) {
      const timeStr = current.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const isOccupied = appointments.some(app => {
        const appDate = new Date(app.date);
        return app.professionalId === formData.professionalId && 
               appDate.toISOString().split('T')[0] === formData.date &&
               appDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) === timeStr &&
               app.status !== AppointmentStatus.CANCELLED;
      });
      if (!isOccupied) times.push(timeStr);
      current.setMinutes(current.getMinutes() + selectedProfessional.availability.slotDuration);
    }
    return times;
  }, [selectedProfessional, formData.date, formData.professionalId, appointments]);

  const confirmBooking = async () => {
    const newAppointment: Appointment = {
      id: Math.random().toString(36).substr(2, 9),
      clientName: formData.name,
      clientWhatsApp: formData.whatsapp,
      professionalId: formData.professionalId,
      serviceId: formData.serviceId,
      date: new Date(`${formData.date}T${formData.time}`).toISOString(),
      status: AppointmentStatus.PENDING
    };
    onBook(newAppointment);
    
    const serviceName = SERVICES.find(s => s.id === formData.serviceId)?.name || '';
    await geminiService.generatePersonalizedReminder(formData.name, serviceName, formData.date, formData.time, currentAddress);
    
    setStep(6);
  };

  return (
    <div id="booking-form" className="bg-white rounded-[2.5rem] p-8 shadow-xl border border-rose-50 transition-all duration-500">
      {step < 6 && <h2 className="text-2xl font-serif italic text-rose-800 mb-8 text-center">Seu Agendamento</h2>}
      
      {step === 1 && (
        <div className="space-y-6 animate-in fade-in">
          <input type="text" placeholder="Seu Nome Completo" className="w-full p-4 bg-gray-50 border border-gray-100 rounded-2xl outline-none focus:ring-2 focus:ring-rose-200 transition-all" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
          <input type="tel" placeholder="Seu WhatsApp" className="w-full p-4 bg-gray-50 border border-gray-100 rounded-2xl outline-none focus:ring-2 focus:ring-rose-200 transition-all" value={formData.whatsapp} onChange={e => setFormData({...formData, whatsapp: e.target.value})} />
          <button disabled={!formData.name || !formData.whatsapp} onClick={() => setStep(2)} className="w-full py-5 bg-rose-500 text-white rounded-2xl font-bold uppercase tracking-widest hover:bg-rose-600 disabled:opacity-30 flex justify-center items-center gap-2 shadow-lg transition-all">Próximo <ChevronRight size={18} /></button>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-6 animate-in slide-in-from-right">
          <p className="text-[10px] text-gray-400 uppercase tracking-widest text-center">Escolha a Profissional</p>
          <div className="grid grid-cols-2 gap-4">
            {professionalSettings.map(pro => (
              <button key={pro.id} onClick={() => { setFormData({...formData, professionalId: pro.id}); setStep(3); }} className={`p-6 rounded-3xl border-2 transition-all flex flex-col items-center gap-3 ${formData.professionalId === pro.id ? 'border-rose-500 bg-rose-50' : 'border-gray-50 bg-gray-50'}`}>
                <div className="w-16 h-16 rounded-full bg-white flex items-center justify-center text-rose-300 shadow-sm"><User size={32}/></div>
                <span className="font-serif font-bold text-gray-800">{pro.name}</span>
              </button>
            ))}
          </div>
          <button onClick={() => setStep(1)} className="w-full py-2 text-gray-400 text-[10px] uppercase tracking-widest">Voltar</button>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4 animate-in slide-in-from-right">
          <p className="text-[10px] text-gray-400 uppercase tracking-widest text-center">O que vamos fazer?</p>
          {categories.map(cat => (
            <button key={cat} onClick={() => { setFormData({...formData, category: cat}); setStep(4); }} className="w-full p-5 bg-gray-50 rounded-2xl text-left flex justify-between items-center group hover:bg-rose-50 transition-all">
              <span className="font-serif font-bold text-gray-700">{cat}</span>
              <ChevronRight size={18} className="text-gray-300 group-hover:text-rose-500 transition-all" />
            </button>
          ))}
          {categories.length === 0 && <div className="text-center py-10 text-gray-300 text-xs uppercase font-bold">Esta profissional ainda não definiu seus serviços</div>}
          <button onClick={() => setStep(2)} className="w-full py-2 text-gray-400 text-[10px] uppercase tracking-widest">Voltar</button>
        </div>
      )}

      {step === 4 && (
        <div className="space-y-3 animate-in slide-in-from-right">
          <div className="max-h-[40vh] overflow-y-auto space-y-3 no-scrollbar">
            {filteredServices.map(s => (
              <button key={s.id} onClick={() => { setFormData({...formData, serviceId: s.id}); setStep(5); }} className="w-full p-5 rounded-2xl border border-gray-100 bg-gray-50 flex justify-between items-center hover:border-rose-200 transition-all">
                <div className="text-left">
                  <div className="font-bold text-gray-800">{s.name}</div>
                  <div className="text-[10px] text-gray-400 uppercase">{s.durationMinutes} min</div>
                </div>
                <div className="text-rose-600 font-serif font-bold">R$ {s.price.toFixed(2)}</div>
              </button>
            ))}
          </div>
          <button onClick={() => setStep(3)} className="w-full py-2 text-gray-400 text-[10px] uppercase tracking-widest">Voltar</button>
        </div>
      )}

      {step === 5 && (
        <div className="space-y-6 animate-in slide-in-from-right">
          <input type="date" className="w-full p-4 bg-gray-50 border border-gray-100 rounded-2xl outline-none" min={new Date().toISOString().split('T')[0]} value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} />
          
          {formData.date === new Date().toISOString().split('T')[0] && (
            <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100 flex items-center gap-3">
              <Zap size={16} className="text-amber-500 animate-pulse" />
              <p className="text-[10px] text-amber-800 font-bold uppercase leading-tight">Deseja adiantar seu atendimento? Temos horários vagos hoje!</p>
            </div>
          )}

          <div className="grid grid-cols-4 gap-2">
            {availableTimes.length > 0 ? (
              availableTimes.map(h => (
                <button key={h} onClick={() => setFormData({...formData, time: h})} className={`py-3 rounded-xl border text-[11px] font-bold transition-all ${formData.time === h ? 'bg-rose-500 border-rose-500 text-white shadow-md' : 'border-gray-100 bg-gray-50 text-gray-400'}`}>{h}</button>
              ))
            ) : formData.date ? (
              <div className="col-span-4 py-8 text-center text-gray-400 text-[10px] uppercase font-bold tracking-widest border border-dashed border-gray-100 rounded-2xl">Não há horários disponíveis para este dia.</div>
            ) : (
              <div className="col-span-4 py-4 text-center text-gray-300 text-[10px] uppercase font-bold">Selecione uma data</div>
            )}
          </div>
          <button disabled={!formData.date || !formData.time} onClick={confirmBooking} className="w-full py-5 bg-rose-500 text-white rounded-2xl font-bold uppercase tracking-widest shadow-lg hover:bg-rose-600 transition-all">Finalizar Agendamento</button>
          <button onClick={() => setStep(4)} className="w-full py-2 text-gray-400 text-[10px] uppercase tracking-widest">Voltar</button>
        </div>
      )}

      {step === 6 && (
        <div className="text-center space-y-8 animate-in zoom-in">
          <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-sm">
            <CheckCircle size={40} />
          </div>
          <div className="space-y-2">
            <h3 className="text-2xl font-serif italic text-gray-800">Tudo Pronto, {formData.name.split(' ')[0]}!</h3>
            <p className="text-gray-500 text-sm">Seu pedido foi enviado para o assistente.</p>
          </div>
          
          <div className="bg-rose-50 p-6 rounded-[2rem] text-left space-y-4 border border-rose-100">
             <div className="flex items-start gap-3">
                <MapPin className="text-rose-500 shrink-0 mt-1" size={18} />
                <div>
                  <p className="text-[10px] font-bold text-rose-800 uppercase tracking-widest">Local do Atendimento</p>
                  <p className="text-sm text-rose-900 font-serif italic">{currentAddress}</p>
                </div>
             </div>
             <div className="flex items-start gap-3">
                <Calendar className="text-rose-500 shrink-0 mt-1" size={18} />
                <div>
                  <p className="text-[10px] font-bold text-rose-800 uppercase tracking-widest">Data e Horário</p>
                  <p className="text-sm text-rose-900 font-serif italic">{new Date(formData.date).toLocaleDateString()} às {formData.time}</p>
                </div>
             </div>
          </div>

          <div className="space-y-3">
            <a href={MAPS_URL} target="_blank" rel="noreferrer" className="w-full py-4 bg-white border border-rose-200 text-rose-500 rounded-2xl font-bold uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-rose-50 transition-all text-xs">
              <MapPin size={16} /> Ver no Google Maps
            </a>
            <button onClick={() => window.location.reload()} className="w-full py-4 bg-rose-500 text-white rounded-2xl font-bold uppercase tracking-widest shadow-md text-xs">Novo Agendamento</button>
          </div>
          <p className="text-[9px] text-gray-400 uppercase tracking-widest">Enviamos os detalhes para seu WhatsApp</p>
        </div>
      )}
    </div>
  );
};

// --- PAINEL ADMINISTRATIVO ---
const AdminView: React.FC<{ 
  appointments: Appointment[], 
  onUpdateStatus: (id: string, s: AppointmentStatus) => void,
  products: Product[],
  onUpdateProducts: (p: Product[]) => void,
  onLogout: () => void,
  loggedProfessionalId: string,
  professionalSettings: ProfessionalSettings[],
  onUpdateSettings: (s: ProfessionalSettings) => void,
  config: IntegrationConfig,
  onUpdateConfig: (c: IntegrationConfig) => void
}> = ({ appointments, onUpdateStatus, products, onUpdateProducts, onLogout, loggedProfessionalId, professionalSettings, onUpdateSettings, config, onUpdateConfig }) => {
  const [activeTab, setActiveTab] = useState<'agenda' | 'estoque' | 'relatorios' | 'ti'>('agenda');
  const [showProductForm, setShowProductForm] = useState(false);
  const [newProduct, setNewProduct] = useState({ name: '', type: '', quantity: 0, minQuantity: 1, expiryDate: '' });

  const isAdminGeral = loggedProfessionalId === 'admin';
  const currentPro = professionalSettings.find(p => p.id === loggedProfessionalId);

  // Filtros de isolamento
  const filteredApps = useMemo(() => 
    appointments.filter(a => isAdminGeral ? true : a.professionalId === loggedProfessionalId),
  [appointments, isAdminGeral, loggedProfessionalId]);

  const upcoming = filteredApps.filter(a => a.status !== AppointmentStatus.CANCELLED && a.status !== AppointmentStatus.COMPLETED);
  const completed = filteredApps.filter(a => a.status === AppointmentStatus.COMPLETED);

  const toggleDay = (day: number) => {
    if (!currentPro) return;
    const newDays = currentPro.availability.daysOfWeek.includes(day)
      ? currentPro.availability.daysOfWeek.filter(d => d !== day)
      : [...currentPro.availability.daysOfWeek, day].sort();
    
    onUpdateSettings({
      ...currentPro,
      availability: { ...currentPro.availability, daysOfWeek: newDays }
    });
  };

  const toggleService = (serviceId: string) => {
    if (!currentPro) return;
    const newServiceIds = currentPro.serviceIds.includes(serviceId)
      ? currentPro.serviceIds.filter(id => id !== serviceId)
      : [...currentPro.serviceIds, serviceId];
    
    onUpdateSettings({
      ...currentPro,
      serviceIds: newServiceIds
    });
  };

  const updateTime = (key: 'startTime' | 'endTime', value: string) => {
    if (!currentPro) return;
    onUpdateSettings({
      ...currentPro,
      availability: { ...currentPro.availability, [key]: value }
    });
  };

  const updateSlotDuration = (duration: number) => {
    if (!currentPro) return;
    onUpdateSettings({
      ...currentPro,
      availability: { ...currentPro.availability, slotDuration: duration }
    });
  };

  const addProduct = () => {
    if (!newProduct.name) return;
    const p: Product = {
      id: Math.random().toString(36).substr(2, 9),
      name: newProduct.name,
      type: newProduct.type || 'Geral',
      quantity: newProduct.quantity,
      minQuantity: newProduct.minQuantity,
      expiryDate: newProduct.expiryDate || new Date().toISOString().split('T')[0]
    };
    onUpdateProducts([...products, p]);
    setNewProduct({ name: '', type: '', quantity: 0, minQuantity: 1, expiryDate: '' });
    setShowProductForm(false);
  };

  const exportRelatorio = () => {
    const headers = "Data,Cliente,Serviço,Valor (R$),WhatsApp,Status\n";
    const rows = completed.map(a => {
      const s = SERVICES.find(srv => srv.id === a.serviceId);
      return `${new Date(a.date).toLocaleDateString()},${a.clientName},${s?.name},${s?.price.toFixed(2)},${a.clientWhatsApp},${a.status}`;
    }).join("\n");
    const blob = new Blob(["\ufeff" + headers + rows], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.setAttribute("download", `Relatorio_${currentPro?.name || 'Geral'}_${new Date().toISOString().split('T')[0]}.csv`);
    link.click();
  };

  const totalGanhos = completed.reduce((acc, curr) => {
    const s = SERVICES.find(srv => srv.id === curr.serviceId);
    return acc + (s?.price || 0);
  }, 0);

  const diasSemana = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const categoriesMaster = Array.from(new Set(SERVICES.map(s => s.category)));

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-serif italic text-rose-800">Olá, {currentPro?.name || 'Administração'}!</h2>
          <p className="text-[10px] text-gray-400 uppercase tracking-widest">Painel {isAdminGeral ? 'Gestor' : 'Profissional'}</p>
        </div>
        <button onClick={onLogout} className="p-3 bg-white shadow-sm rounded-full text-gray-400 hover:text-rose-500 transition-all"><LogOut size={20}/></button>
      </div>

      <div className="flex bg-white p-1 rounded-3xl border border-rose-100 shadow-sm overflow-x-auto no-scrollbar">
        {['agenda', 'estoque', 'relatorios', 'ti'].map((t: any) => (
          <button key={t} onClick={() => setActiveTab(t)} className={`flex-1 min-w-[90px] py-3 rounded-2xl text-[10px] uppercase font-bold transition-all ${activeTab === t ? 'bg-rose-500 text-white shadow-md' : 'text-gray-400'}`}>
            {t === 'ti' ? 'Configurações' : t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {activeTab === 'agenda' && (
        <div className="space-y-4 animate-in fade-in">
          <h3 className="font-serif italic text-rose-800">Próximos Horários</h3>
          {upcoming.length === 0 ? (
            <div className="bg-white p-20 rounded-[2.5rem] text-center text-gray-300 border border-dashed border-rose-100 uppercase text-[10px]">Agenda limpa</div>
          ) : (
            upcoming.map(app => (
              <div key={app.id} className="bg-white p-5 rounded-[2rem] shadow-sm border border-rose-50 flex justify-between items-center">
                <div className="flex gap-4">
                  <div className="bg-rose-50 p-3 rounded-2xl text-center min-w-[70px]">
                    <span className="text-rose-600 font-serif font-bold text-lg d-block">{new Date(app.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-800">{app.clientName}</h4>
                    <p className="text-[10px] text-rose-500 font-bold uppercase">{SERVICES.find(s => s.id === app.serviceId)?.name}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => onUpdateStatus(app.id, AppointmentStatus.COMPLETED)} className="p-2 bg-emerald-50 text-emerald-500 rounded-full hover:bg-emerald-500 hover:text-white transition-all"><CheckCircle size={18}/></button>
                  <button onClick={() => onUpdateStatus(app.id, AppointmentStatus.CANCELLED)} className="p-2 bg-rose-50 text-rose-500 rounded-full hover:bg-rose-500 hover:text-white transition-all"><XCircle size={18}/></button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'relatorios' && (
        <div className="space-y-6 animate-in fade-in">
          <div className="flex justify-between items-center">
            <h3 className="font-serif italic text-rose-800 text-xl">Controle Financeiro</h3>
            <button 
              onClick={exportRelatorio}
              disabled={completed.length === 0}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-500 text-white rounded-2xl text-[10px] font-bold uppercase tracking-widest shadow-md hover:bg-emerald-600 transition-all disabled:opacity-30"
            >
              <Download size={14} /> Exportar CSV
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white p-6 rounded-[2rem] border border-rose-50 shadow-sm">
              <p className="text-[9px] text-gray-400 uppercase font-bold tracking-widest mb-1">Total Concluído</p>
              <p className="text-2xl font-serif italic text-rose-600">R$ {totalGanhos.toFixed(2)}</p>
            </div>
            <div className="bg-white p-6 rounded-[2rem] border border-rose-50 shadow-sm">
              <p className="text-[9px] text-gray-400 uppercase font-bold tracking-widest mb-1">Atendimentos</p>
              <p className="text-2xl font-serif italic text-gray-800">{completed.length}</p>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest px-2">Histórico Detalhado</h4>
            {completed.length === 0 ? (
              <div className="text-center py-10 text-gray-300 text-[10px] uppercase">Nenhum atendimento finalizado ainda</div>
            ) : (
              completed.map(app => {
                const s = SERVICES.find(srv => srv.id === app.serviceId);
                return (
                  <div key={app.id} className="bg-white p-5 rounded-3xl border border-gray-50 flex justify-between items-center">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-500">
                        <TrendingUp size={20} />
                      </div>
                      <div>
                        <p className="font-bold text-gray-800 text-sm">{app.clientName}</p>
                        <div className="flex items-center gap-2 text-[10px] text-gray-400">
                          <Calendar size={10} /> {new Date(app.date).toLocaleDateString()}
                          <Clock size={10} /> {new Date(app.date).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-bold text-rose-500">{s?.name}</p>
                      <p className="text-sm font-serif italic text-emerald-600 font-bold">R$ {s?.price.toFixed(2)}</p>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
      )}

      {activeTab === 'ti' && (
        <div className="space-y-6 animate-in fade-in">
          {/* Seção de Meus Serviços - NOVO */}
          <div className="bg-white p-8 rounded-[2.5rem] space-y-6 shadow-sm border border-rose-50">
            <div className="flex items-center gap-3 text-rose-800">
              <Scissors size={20} />
              <h3 className="font-serif italic text-xl">Meus Serviços</h3>
            </div>
            <p className="text-[10px] text-gray-400 uppercase tracking-widest leading-relaxed">
              Selecione abaixo os procedimentos que você realiza. Apenas os marcados aparecerão para suas clientes.
            </p>

            <div className="space-y-6 max-h-[50vh] overflow-y-auto pr-2 no-scrollbar">
              {categoriesMaster.map(cat => (
                <div key={cat} className="space-y-3">
                  <h4 className="text-[10px] font-bold text-rose-400 uppercase tracking-[0.2em] border-b border-rose-50 pb-1">{cat}</h4>
                  <div className="grid grid-cols-1 gap-2">
                    {SERVICES.filter(s => s.category === cat).map(s => (
                      <button
                        key={s.id}
                        onClick={() => toggleService(s.id)}
                        className={`flex justify-between items-center p-4 rounded-2xl border transition-all ${
                          currentPro?.serviceIds.includes(s.id)
                            ? 'bg-rose-50 border-rose-200 text-rose-800'
                            : 'bg-gray-50 border-gray-100 text-gray-400 opacity-60'
                        }`}
                      >
                        <span className="text-xs font-bold">{s.name}</span>
                        {currentPro?.serviceIds.includes(s.id) ? (
                          <CheckCircle size={16} className="text-rose-500" />
                        ) : (
                          <Plus size={16} className="text-gray-300" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Sessão de Horários da Profissional */}
          <div className="bg-white p-8 rounded-[2.5rem] space-y-6 shadow-sm border border-rose-50">
            <div className="flex items-center gap-3 text-rose-800">
              <CalendarCheck size={20} />
              <h3 className="font-serif italic text-xl">Minha Disponibilidade</h3>
            </div>
            
            <div className="space-y-6">
              <div className="space-y-3">
                <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Dias de Trabalho</label>
                <div className="flex flex-wrap gap-2">
                  {diasSemana.map((dia, idx) => (
                    <button
                      key={idx}
                      onClick={() => toggleDay(idx)}
                      className={`px-4 py-2 rounded-xl text-[11px] font-bold uppercase transition-all ${
                        currentPro?.availability.daysOfWeek.includes(idx)
                          ? 'bg-rose-500 text-white shadow-md'
                          : 'bg-gray-50 text-gray-400 border border-gray-100'
                      }`}
                    >
                      {dia}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Horário Início</label>
                  <input
                    type="time"
                    className="w-full p-4 bg-gray-50 border border-gray-100 rounded-2xl outline-none focus:ring-2 focus:ring-rose-200 transition-all text-sm text-gray-700"
                    value={currentPro?.availability.startTime}
                    onChange={(e) => updateTime('startTime', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Horário Fim</label>
                  <input
                    type="time"
                    className="w-full p-4 bg-gray-50 border border-gray-100 rounded-2xl outline-none focus:ring-2 focus:ring-rose-200 transition-all text-sm text-gray-700"
                    value={currentPro?.availability.endTime}
                    onChange={(e) => updateTime('endTime', e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Intervalo entre Atendimentos</label>
                <div className="flex gap-2">
                  {[30, 45, 60, 90, 120].map(duration => (
                    <button
                      key={duration}
                      onClick={() => updateSlotDuration(duration)}
                      className={`flex-1 py-3 rounded-xl text-[11px] font-bold transition-all ${
                        currentPro?.availability.slotDuration === duration
                          ? 'bg-gray-800 text-white'
                          : 'bg-gray-50 text-gray-400 border border-gray-100'
                      }`}
                    >
                      {duration} min
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-zinc-900 text-white p-8 rounded-[2.5rem] space-y-6 shadow-2xl">
            <div className="flex items-center gap-3">
              <Bot className="text-rose-500" />
              <h3 className="font-serif italic text-xl">Gestão do Ateliê</h3>
            </div>
            
            <div className="space-y-6">
              <div className="space-y-4 border-b border-zinc-800 pb-6">
                <div className="flex items-center gap-2 text-rose-400">
                  <MapPin size={16} />
                  <h4 className="text-[10px] font-bold uppercase tracking-widest">Endereço de Atendimento</h4>
                </div>
                <div className="relative group">
                  <textarea 
                    rows={2}
                    className="w-full p-4 bg-zinc-800 rounded-xl outline-none text-xs text-zinc-300 border border-zinc-700 focus:border-rose-500 transition-all resize-none"
                    value={config.address}
                    onChange={e => onUpdateConfig({...config, address: e.target.value})}
                    placeholder="Digite o endereço completo aqui..."
                  />
                  <Edit className="absolute right-4 top-4 text-zinc-600 group-hover:text-rose-500" size={14} />
                </div>
              </div>

              {isAdminGeral && (
                <div className="space-y-6 animate-in slide-in-from-top">
                  <div className="space-y-2">
                    <label className="text-[9px] uppercase tracking-widest text-zinc-500 font-bold">Instrução de Comportamento IA</label>
                    <textarea 
                      rows={4}
                      className="w-full p-4 bg-zinc-800 rounded-xl outline-none text-xs text-zinc-300 border border-zinc-700"
                      placeholder="Ex: Você é um assistente gentil..."
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[9px] uppercase tracking-widest text-zinc-500 font-bold">Instance ID</label>
                      <input type="text" className="w-full p-4 bg-zinc-800 rounded-xl outline-none text-xs border border-zinc-700" placeholder="ID WhatsApp" value={config.whatsappInstanceId} onChange={e => onUpdateConfig({...config, whatsappInstanceId: e.target.value})} />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[9px] uppercase tracking-widest text-zinc-500 font-bold">API Key</label>
                      <input type="password" className="w-full p-4 bg-zinc-800 rounded-xl outline-none text-xs border border-zinc-700" placeholder="••••••••" value={config.whatsappApiKey} onChange={e => onUpdateConfig({...config, whatsappApiKey: e.target.value})} />
                    </div>
                  </div>
                </div>
              )}

              <button onClick={() => alert('Configurações salvas com sucesso!')} className="w-full py-4 bg-rose-500 text-white rounded-xl font-bold uppercase tracking-widest shadow-lg hover:bg-rose-600 transition-all">Salvar Todas as Alterações</button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'estoque' && (
        <div className="space-y-4 animate-in fade-in">
          <div className="flex justify-between items-center">
            <h3 className="font-serif italic text-rose-800">Materiais</h3>
            <button onClick={() => setShowProductForm(!showProductForm)} className="bg-rose-500 text-white p-2 rounded-full"><Plus/></button>
          </div>
          {showProductForm && (
            <div className="bg-rose-50 p-6 rounded-3xl border border-rose-100 space-y-4">
              <input type="text" placeholder="Item" className="w-full p-4 rounded-xl border-none outline-none" value={newProduct.name} onChange={e => setNewProduct({...newProduct, name: e.target.value})} />
              <div className="grid grid-cols-2 gap-4">
                <input type="number" placeholder="Qtd" className="w-full p-4 rounded-xl border-none outline-none" value={newProduct.quantity} onChange={e => setNewProduct({...newProduct, quantity: Number(e.target.value)})} />
                <input type="date" className="w-full p-4 rounded-xl border-none outline-none" value={newProduct.expiryDate} onChange={e => setNewProduct({...newProduct, expiryDate: e.target.value})} />
              </div>
              <button onClick={addProduct} className="w-full py-4 bg-rose-500 text-white rounded-xl font-bold uppercase tracking-widest">Adicionar</button>
            </div>
          )}
          {products.map(p => (
            <div key={p.id} className="bg-white p-5 rounded-[2rem] shadow-sm flex items-center justify-between">
              <div className="flex gap-4 items-center">
                <div className="w-10 h-10 rounded-xl bg-gray-50 flex items-center justify-center text-rose-300"><Package size={20}/></div>
                <div>
                  <h4 className="font-bold text-gray-800 text-sm">{p.name}</h4>
                  <p className="text-[9px] text-gray-400 uppercase">Estoque: {p.quantity}</p>
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => onUpdateProducts(products.map(pr => pr.id === p.id ? {...pr, quantity: Math.max(0, pr.quantity - 1)} : pr))} className="w-8 h-8 rounded bg-gray-50 text-gray-400">-</button>
                <button onClick={() => onUpdateProducts(products.map(pr => pr.id === p.id ? {...pr, quantity: pr.quantity + 1} : pr))} className="w-8 h-8 rounded bg-gray-50 text-gray-400">+</button>
                <button onClick={() => onUpdateProducts(products.filter(pr => pr.id !== p.id))} className="w-8 h-8 rounded bg-rose-50 text-rose-400 flex items-center justify-center"><Trash2 size={14}/></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default function App() {
  const [view, setView] = useState<'client' | 'admin' | 'login'>('client');
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [professionalSettings, setProfessionalSettings] = useState<ProfessionalSettings[]>(PROFESSIONALS);
  const [config, setConfig] = useState<IntegrationConfig>({ 
    whatsappApiKey: '', 
    whatsappInstanceId: '', 
    autoReminders: true, 
    googleSheetId: '',
    address: ATELIE_ADDRESS 
  });
  const [loginForm, setLoginForm] = useState({ user: '', pass: '' });
  const [loggedProId, setLoggedProId] = useState<string>('');

  useEffect(() => {
    const savedApps = localStorage.getItem('ad_apps_v7');
    const savedConfig = localStorage.getItem('ad_config_v7');
    const savedProSettings = localStorage.getItem('ad_pro_settings_v7');
    
    if (savedApps) setAppointments(JSON.parse(savedApps));
    if (savedConfig) setConfig(JSON.parse(savedConfig));
    if (savedProSettings) setProfessionalSettings(JSON.parse(savedProSettings));
  }, []);

  useEffect(() => {
    localStorage.setItem('ad_apps_v7', JSON.stringify(appointments));
    localStorage.setItem('ad_config_v7', JSON.stringify(config));
    localStorage.setItem('ad_pro_settings_v7', JSON.stringify(professionalSettings));
  }, [appointments, config, professionalSettings]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (loginForm.user.toLowerCase() === 'damas' && loginForm.pass === 'premium') { setLoggedProId('admin'); setView('admin'); }
    else if ((loginForm.user === 'viviane' || loginForm.user === 'pamela') && loginForm.pass === '1234') { setLoggedProId(loginForm.user); setView('admin'); }
    else alert('Login inválido.');
  };

  const updateProSettings = (updatedPro: ProfessionalSettings) => {
    setProfessionalSettings(prev => prev.map(p => p.id === updatedPro.id ? updatedPro : p));
  };

  return (
    <Layout title={view === 'admin' ? 'Gestão' : 'Agendamento'} isAdmin={view === 'admin'}>
      {view === 'client' && (
        <div className="space-y-12 animate-in fade-in duration-700">
          <div className="text-center space-y-4 pt-8">
            <h2 className="text-4xl font-serif italic text-rose-800">Ateliê das Damas</h2>
            <p className="text-rose-400 text-[10px] uppercase tracking-[0.4em] font-medium">Beleza de alto padrão em cada detalhe</p>
          </div>
          
          <ClientBooking 
            appointments={appointments} 
            professionalSettings={professionalSettings} 
            onBook={a => setAppointments([a, ...appointments])} 
            currentAddress={config.address}
          />
          
          <div className="flex flex-col items-center gap-6">
            <div className="text-center bg-white p-6 rounded-3xl shadow-sm border border-rose-50">
              <p className="text-[10px] text-rose-400 uppercase tracking-widest font-bold mb-2 flex items-center justify-center gap-2"><MapPin size={12}/> Localização do Ateliê</p>
              <p className="text-sm text-rose-900 font-serif italic max-w-xs">{config.address}</p>
            </div>
            <button onClick={() => setView('login')} className="text-rose-200 text-[8px] uppercase tracking-[0.3em] font-bold hover:text-rose-500 transition-all flex items-center gap-2 border border-rose-50 px-6 py-3 rounded-full">
              <Settings size={10}/> Área Administrativa
            </button>
          </div>
        </div>
      )}

      {view === 'login' && (
        <div className="max-w-md mx-auto py-12 animate-in zoom-in">
          <div className="bg-white p-10 rounded-[2.5rem] shadow-xl border border-rose-50">
             <div className="w-12 h-12 bg-rose-50 rounded-full flex items-center justify-center mx-auto mb-6"><span className="text-rose-500 font-serif italic">AD</span></div>
             <form onSubmit={handleLogin} className="space-y-5">
                <input type="text" className="w-full p-4 bg-gray-50 border border-gray-100 rounded-2xl outline-none" placeholder="Usuário" value={loginForm.user} onChange={e => setLoginForm({...loginForm, user: e.target.value})}/>
                <input type="password" className="w-full p-4 bg-gray-50 border border-gray-100 rounded-2xl outline-none" placeholder="Senha" value={loginForm.pass} onChange={e => setLoginForm({...loginForm, pass: e.target.value})}/>
                <button className="w-full py-5 bg-rose-500 text-white rounded-2xl font-bold uppercase tracking-widest shadow-lg">Acessar Painel</button>
                <button type="button" onClick={() => setView('client')} className="w-full text-gray-400 text-[10px] uppercase tracking-widest py-2">Voltar ao Agendamento</button>
             </form>
          </div>
        </div>
      )}

      {view === 'admin' && (
        <AdminView 
          appointments={appointments} 
          onUpdateStatus={(id, s) => setAppointments(appointments.map(a => a.id === id ? {...a, status: s} : a))}
          products={products}
          onUpdateProducts={setProducts}
          onLogout={() => { setView('client'); setLoggedProId(''); }}
          loggedProfessionalId={loggedProId}
          professionalSettings={professionalSettings}
          onUpdateSettings={updateProSettings}
          config={config}
          onUpdateConfig={setConfig}
        />
      )}
    </Layout>
  );
}
