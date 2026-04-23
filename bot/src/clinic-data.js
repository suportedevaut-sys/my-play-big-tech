// Base de conhecimento — dados oficiais do Estudio Acqua Desenvolver (portfolio 2026-04)
// Fonte unica de verdade para todos os agentes. Atualizar aqui reflete em todos os especialistas.

export const CLINICA = {
  nome: 'Estudio Acqua Desenvolver',
  endereco: 'Av. Regiao Sudeste, 1137 — Barcelona, Serra/ES',
  telefones: ['(27) 3209-1056', '(27) 99311-1551', '(27) 99236-7830'],
  instagram: '@acquadesenvolver',
  email: 'acquadesenvolver@gmail.com',
  horario: 'segunda a sexta das 7h as 21h, sabado das 7h as 13h',
  infraestrutura: '22 salas estruturadas, piscina aquecida, sala de musculacao terapeutica e studio de Pilates',
  missao: 'oferecer atendimento humanizado, etico e acolhedor em reabilitacao multidisciplinar',
  valores: 'etica, acolhimento, escuta ativa, humanizacao e conformidade com a LGPD',
};

export const SERVICOS = [
  { nome: 'Avaliacao Neuropsicologica', sinonimos: ['neuropsicologica', 'neuropsi', 'avaliacao'], publico: 'criancas, adolescentes e adultos', descricao: 'Avaliacao com testes padronizados para mapear habilidades cognitivas, atencao, memoria e funcoes executivas.' },
  { nome: 'Estimulacao Motora Aquatica', sinonimos: ['estimulacao aquatica', 'aquatica'], publico: 'bebes e criancas atipicas', descricao: 'Estimulacao motora em piscina aquecida, ideal para bebes e criancas com atraso de desenvolvimento.' },
  { nome: 'Fonoaudiologia', sinonimos: ['fono', 'fala', 'linguagem', 'degluticao'], publico: 'todas as idades', descricao: 'Avaliacao e tratamento de fala, linguagem, voz e degluticao.' },
  { nome: 'Fisioterapia', sinonimos: ['fisio'], publico: 'todas as idades', descricao: 'Fisioterapia ortopedica, neurologica e respiratoria. Reabilitacao pos-lesao, pos-cirurgia e manutencao.' },
  { nome: 'Hidroterapia', sinonimos: ['hidro'], publico: 'todas as idades', descricao: 'Fisioterapia em piscina aquecida — reduz impacto, facilita movimentos, acelera reabilitacao.' },
  { nome: 'Hidroginastica', sinonimos: ['hidroginastica'], publico: 'adultos e idosos', descricao: 'Aulas em grupo na piscina, condicionamento fisico com baixo impacto.' },
  { nome: 'Musculacao Terapeutica', sinonimos: ['musculacao'], publico: 'reabilitacao pos-lesao', descricao: 'Musculacao orientada por fisioterapeuta, em sala equipada, para fortalecimento e reabilitacao.' },
  { nome: 'Nutricao', sinonimos: ['nutricionista', 'dieta', 'alimentacao'], publico: 'todas as idades', descricao: 'Atendimento nutricional individual, planos alimentares personalizados.' },
  { nome: 'Psicologia', sinonimos: ['psi', 'psicologo', 'terapia psicologica'], publico: 'todas as idades', descricao: 'Psicoterapia clinica, abordagem cognitivo-comportamental entre outras.' },
  { nome: 'Psicopedagogia', sinonimos: ['psicopedagoga', 'aprendizagem', 'dificuldade escolar'], publico: 'criancas e adolescentes', descricao: 'Intervencao em dificuldades de aprendizagem, alfabetizacao, leitura e escrita.' },
  { nome: 'Psicomotricidade', sinonimos: ['psicomotora', 'corpo e mente'], publico: 'criancas', descricao: 'Trabalho integrado corpo-mente, desenvolvimento motor e cognitivo.' },
  { nome: 'Pilates', sinonimos: ['pilates', 'solo', 'aparelhos'], publico: 'adultos', descricao: 'Pilates solo e em aparelhos, fortalecimento, postura e mobilidade.' },
  { nome: 'Terapia ABA', sinonimos: ['aba', 'autismo', 'tea', 'nexus'], publico: 'TEA e neurodivergentes', descricao: 'Analise do Comportamento Aplicada. Oferecemos o Plano Integrativo Acqua ABA Nexus.' },
  { nome: 'Terapia Ocupacional', sinonimos: ['to', 'terapia ocupacional', 'integracao sensorial'], publico: 'todas as idades', descricao: 'Integracao sensorial, atividades de vida diaria, autonomia e independencia.' },
  { nome: 'Terapias Integrativas', sinonimos: ['ventosa', 'agulhamento', 'massagem', 'integrativa'], publico: 'adultos', descricao: 'Ventosaterapia, agulhamento e massagem terapeutica como complemento ao tratamento.' },
];

export const PLANOS = [
  'Unimed',
  'Funssest',
  'Nipomed',
  'ArcelorMittal',
  'Petrobras',
  'Meridional Saude',
  'Nova Saude',
];

export const ABA_NEXUS = `O Plano Integrativo Acqua ABA Nexus e um programa especializado para criancas com TEA, TDAH ou atraso global do desenvolvimento. Inclui:
- Avaliacao multidisciplinar inicial (Terapia Ocupacional + Fonoaudiologia + Psicologia + Psicomotricidade).
- Plano terapeutico personalizado combinando ABA com terapias complementares.
- Acompanhamento de profissional ABA em sessoes estruturadas.
- Relatorios periodicos para familia e escola.
- Integracao entre a equipe da Acqua e a escola da crianca quando necessario.`;

export const PUBLICO_ALVO = 'bebes, criancas, adolescentes, adultos e idosos';

export function servicosResumo() {
  return SERVICOS.map(s => `- ${s.nome} (${s.publico})`).join('\n');
}

export function servicoDetalhado(nomeOuSinonimo) {
  const alvo = nomeOuSinonimo.toLowerCase();
  return SERVICOS.find(s =>
    s.nome.toLowerCase().includes(alvo) ||
    s.sinonimos.some(sin => alvo.includes(sin) || sin.includes(alvo))
  );
}

export function hojePtBr() {
  return new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
}
