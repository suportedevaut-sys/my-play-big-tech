// Base de conhecimento — dados oficiais da Clinica Acqua Desenvolver
// Fonte: Portfolio oficial em PDF (extraido para texto).
// REGRA: Sofia deve usar APENAS o conteudo deste arquivo. Nada de inventar.

export const CLINICA = {
  nome: 'Clinica Acqua Desenvolver',
  endereco: 'Av. Regiao Sudeste, 1137 — Barcelona, Serra/ES',
  telefones: ['(27) 3209-1056', '(27) 99311-1551', '(27) 99236-7830'],
  instagram: '@acquadesenvolver',
  email: 'acquadesenvolver@gmail.com',
  horario: 'segunda a sexta das 7h as 21h, sabado das 7h as 13h',
  infraestrutura: '22 salas estruturadas para oferecer atendimentos terapeuticos com conforto, acessibilidade e acolhimento. Possui piscina aquecida, sala de musculacao terapeutica e studio de Pilates.',
  sobre: 'A Acqua Desenvolver e uma clinica localizada na Serra/ES, referencia em terapias transdisciplinares voltadas a saude mental, comportamental e fisica de criancas, adolescentes e adultos. A clinica nasceu do desejo de transformar vidas por meio da escuta, do acolhimento e da ciencia, respeitando as singularidades de cada individuo. Promove um ambiente humano, etico, seguro e sustentavel.',
  missao: 'Oferecer cuidado etico e acolhedor a saude integral de pacientes e familias, promovendo inclusao, autonomia e respeito ao coletivo e ao meio ambiente.',
  visao: 'Ser referencia em terapias transdisciplinares, promovendo um cuidado humanizado, baseado na escuta, no acolhimento e na excelencia profissional.',
  valores: 'Etica, responsabilidade e respeito a diversidade e dignidade de cada pessoa. Comunicacao empatica, atendimento centrado no paciente, sigilo e conformidade com a LGPD. Apresentacao adequada, escuta ativa, trabalho em equipe e aprimoramento continuo. Consciencia social e ambiental, praticas sustentaveis. Compromisso com gentileza, acolhimento e bem comum.',
};

// Descricoes vindas DIRETAMENTE do portfolio oficial
export const SERVICOS = [
  {
    nome: 'Avaliacao Neuropsicologica',
    sinonimos: ['neuropsicologica', 'neuropsi', 'avaliacao'],
    publico: 'todas as idades',
    descricao: 'A avaliacao neuropsicologica investiga o funcionamento do cerebro por meio de testes que analisam atencao, memoria, linguagem, raciocinio e comportamento. E indicada para identificar dificuldades cognitivas, emocionais ou comportamentais em todas as idades, auxiliando no diagnostico e no planejamento de intervencoes. Realizada de forma etica e acolhedora, busca promover o bem-estar e a qualidade de vida do paciente.',
  },
  {
    nome: 'Estimulacao Motora Aquatica',
    sinonimos: ['estimulacao aquatica', 'aquatica', 'motora aquatica'],
    publico: 'criancas e bebes',
    descricao: 'A Estimulacao Motora Aquatica, diferentemente do que muitos imaginam, nao se trata de natacao. Trata-se de uma pratica que desperta percepcoes tateis, visuais, auditivas e sinestesicas nos aprendizes. E uma terapia individual e personalizada, voltada para o desenvolvimento das habilidades motoras e cognitivas, com foco especial no equilibrio, na postura, no ritmo, na forca, na coordenacao motora, na lateralidade, entre outros aspectos fundamentais.',
  },
  {
    nome: 'Hidroginastica',
    sinonimos: ['hidroginastica', 'hidrogimnastica', 'idroginastica'],
    publico: 'todas as idades',
    descricao: 'A Hidroginastica e realizada em agua aquecida, garantindo muito mais conforto. E uma atividade de baixo impacto, mas com resultados incriveis: fortalece os musculos, melhora o condicionamento cardiovascular e pode queimar ate 500 kcal por hora. E ideal para todas as idades, promovendo saude e bem-estar em um ambiente acolhedor.',
  },
  {
    nome: 'Hidroterapia',
    sinonimos: ['hidro', 'hidroterapia'],
    publico: 'todas as idades',
    descricao: 'A Hidroterapia e uma modalidade terapeutica individualizada em piscina aquecida. Diferente da hidroginastica, o foco aqui e totalmente terapeutico e reabilitador, com acompanhamento direto de um profissional especializado para tratar dores, lesoes ou auxiliar na mobilidade. Disponivel apenas via atendimento particular ou convenio medico (nao atendemos via Wellhub/TotalPass nesta modalidade).',
  },
  {
    nome: 'Fonoaudiologia',
    sinonimos: ['fono', 'fonoaudiologia', 'fonoadiologia', 'fonoaudiologa', 'fala', 'linguagem', 'voz', 'audicao', 'degluticao'],
    publico: 'todas as idades',
    descricao: 'Atendimento clinico realizado na Acqua Desenvolver. Para seguir corretamente, a Sofia deve perguntar se o atendimento sera por plano de saude ou no formato particular. No particular, nao e necessario encaminhamento medico para iniciar; se houver laudo, relatorio escolar ou pedido anterior, o cliente pode enviar foto. Por plano, a recepcao valida convenio, documentos, carteirinha e encaminhamento quando obrigatorio.',
  },
  {
    nome: 'Fisioterapia',
    sinonimos: ['fisio', 'fisioterapia', 'fisoterapia', 'fisioterapeuta', 'reabilitacao', 'dor muscular', 'dor na coluna'],
    publico: 'todas as idades',
    descricao: 'Atendimento de cuidado e reabilitacao fisica para recuperar bem-estar, mobilidade e alivio da dor. A clinica trabalha com conceito de cuidado integrado e humanizado, avaliando o historico do paciente e tratando o corpo de forma individualizada. Pode ser realizado no particular ou por planos de saude atendidos pelo setor, conforme cobertura e documentacao.',
  },
  {
    nome: 'Nutricao',
    sinonimos: ['nutricionista', 'dieta', 'alimentacao', 'nutricional', 'bioimpedancia'],
    publico: 'todas as idades',
    descricao: 'Atendimento personalizado para objetivos e rotina do paciente, com orientacoes de alimentacao, saude, qualidade de vida e possibilidade de avaliacao fisica/bioimpedancia. Pode ser realizado no particular ou por planos de saude atendidos pela clinica, conforme cobertura e documentacao.',
  },
  {
    nome: 'Psicologia',
    sinonimos: ['psi', 'psicologia', 'psicologo', 'psicologa', 'terapia psicologica', 'terapia clinica'],
    publico: 'todas as idades',
    descricao: 'Atendimento clinico realizado na Acqua Desenvolver. Para seguir corretamente, a Sofia deve perguntar se o atendimento sera por plano de saude ou no formato particular. No particular, nao e necessario encaminhamento medico para iniciar; se houver laudo, relatorio escolar ou pedido anterior, o cliente pode enviar foto. Por plano, a recepcao valida convenio, documentos, carteirinha e encaminhamento quando obrigatorio.',
  },
  {
    nome: 'Psicopedagogia',
    sinonimos: ['psicopedagogia', 'psicopedagoga', 'psicopedagogo', 'aprendizagem', 'dificuldade escolar', 'dislexia', 'tdah', 'discalculia'],
    publico: 'criancas e adolescentes',
    descricao: 'Atendimento clinico realizado na Acqua Desenvolver. Para seguir corretamente, a Sofia deve perguntar se o atendimento sera por plano de saude ou no formato particular. No particular, nao e necessario encaminhamento medico para iniciar; se houver laudo, relatorio escolar ou pedido anterior, o cliente pode enviar foto. Por plano, a recepcao valida convenio, documentos, carteirinha e encaminhamento quando obrigatorio.',
  },
  {
    nome: 'Psicomotricidade',
    sinonimos: ['psicomotricidade', 'psicomotora', 'psicomotricista', 'corpo e mente'],
    publico: 'criancas',
    descricao: 'Atendimento clinico realizado na Acqua Desenvolver. Para seguir corretamente, a Sofia deve perguntar se o atendimento sera por plano de saude ou no formato particular. No particular, nao e necessario encaminhamento medico para iniciar; se houver laudo, relatorio escolar ou pedido anterior, o cliente pode enviar foto. Por plano, a recepcao valida convenio, documentos, carteirinha e encaminhamento quando obrigatorio.',
  },
  {
    nome: 'Pilates',
    sinonimos: ['pilates', 'solo', 'aparelhos'],
    publico: 'adultos',
    descricao: 'O pilates e um metodo de exercicio fisico que visa fortalecer o corpo de forma equilibrada, combinando movimentos controlados com respiracao consciente e promovendo a conexao entre corpo e mente. Ele busca melhorar a forca muscular, a flexibilidade, a postura, o equilibrio e a coordenacao motora, alem de aumentar a consciencia corporal e a capacidade respiratoria.',
  },
  {
    nome: 'Terapia ABA',
    sinonimos: ['aba', 'autismo', 'tea', 'nexus'],
    publico: 'TEA, TDAH e atraso global do desenvolvimento',
    descricao: 'E considerada a ciencia com mais evidencias para o tratamento e ensino de pessoas com Transtorno de Espectro Autista. Possibilita maximizar o potencial de cada individuo, identificando de modo eficiente, o que ensinar e a melhor forma de ensinar. A Analise do Comportamento Aplicada (ABA) tem como objetivo estudar e melhorar o comportamento humano socialmente relevante. A ABA nao e um metodo e nem se aplica somente ao Transtorno do Espectro Autista. Oferecemos o Plano Integrativo Acqua ABA Nexus.',
  },
  {
    nome: 'Terapia Ocupacional',
    sinonimos: ['to', 'terapia ocupacional', 'terapeuta ocupacional', 'ocupacional', 'integracao sensorial'],
    publico: 'todas as idades',
    descricao: 'Atendimento clinico realizado na Acqua Desenvolver. Para seguir corretamente, a Sofia deve perguntar se o atendimento sera por plano de saude ou no formato particular. No particular, nao e necessario encaminhamento medico para iniciar; se houver laudo, relatorio escolar ou pedido anterior, o cliente pode enviar foto. Por plano, a recepcao valida convenio, documentos, carteirinha e encaminhamento quando obrigatorio.',
  },
  {
    nome: 'Terapias Integrativas',
    sinonimos: ['ventosa', 'ventosaterapia', 'massagem', 'massagem terapeutica', 'integrativa'],
    publico: 'adultos',
    descricao: 'Servicos realizados pelo setor de Fisioterapia com seguranca e cuidado. Inclui Massagem Terapeutica, focada em liberar pontos de tensao muscular, aliviar dores contraturais e proporcionar relaxamento profundo, e Ventosaterapia, que usa copos de succao para melhorar a circulacao sanguinea, oxigenar tecidos e acelerar a recuperacao muscular.',
  },
  {
    nome: 'Musculacao Terapeutica',
    sinonimos: ['musculacao'],
    publico: 'reabilitacao pos-lesao',
    descricao: 'Modalidade de exercicio focada em reabilitacao, prevencao de lesoes e melhora da qualidade de vida.',
  },
];

export const PLANOS = [
  'Unimed',
  'ArcelorMittal',
  'Petrobras',
  'Meridional',
  'Bluzz',
  'Funssest',
];

// Convenios parceiros informados para o fluxo de Terapia ABA.
// Se o plano nao estiver nesta lista, Sofia oferece reembolso ou Plano Integrativo ABA Acqua Nexus.
export const PLANOS_ABA = [
  'Bluzz Saúde',
  'Saúde Meridional',
  'Arcelor Mittal',
  'Funssest',
  'Unimed Seguros',
];

// Lista de planos de saude conhecidos que NAO atendemos.
// Quando cliente menciona um deles, Sofia ja responde com confianca + oferta de reembolso/particular.
export const PLANOS_NAO_ATENDIDOS = [
  'Amil', 'SulAmérica', 'SulAmerica', 'Bradesco', 'Bradesco Saúde', 'Bradesco Saude',
  'Hapvida', 'Notre Dame', 'Notre Dame Intermédica', 'Cassi', 'Geap', 'Postal Saúde',
  'Postal Saude', 'Nipomed', 'Nova Saúde', 'Nova Saude',
];

// Tabela canonica oficial — quais servicos cada plano de saude cobre + documentacao necessaria.
// Atualizado em: 04/05/2026 (PDF oficial fornecido pela clinica).
// Terapia ABA tem fluxo proprio em server.js/PROMPT_ABA, com acolhimento inicial.
export const PLANOS_COBERTURA = {
  'Unimed': {
    nome: 'Unimed',
    servicos: ['Psicologia Clínica', 'Nutrição', 'Terapia Ocupacional Clínica'],
    documentacao: 'Encaminhamento médico e autorização/liberação da Unimed. Atendimentos exclusivamente via Gvix, em agenda contratual reduzida',
  },
  'ArcelorMittal': {
    nome: 'ArcelorMittal',
    servicos: ['Fisioterapia', 'Fonoaudiologia', 'Psicologia', 'Terapia Ocupacional', 'Nutrição', 'Avaliação Neuropsicológica'],
    documentacao: 'Pedido médico para Fonoaudiologia e Avaliação Neuropsicológica',
  },
  'Petrobras': {
    nome: 'Petrobras',
    servicos: ['Fisioterapia', 'Fonoaudiologia', 'Psicologia', 'Psicopedagogia', 'Psicomotricidade', 'Terapia Ocupacional', 'Nutrição', 'Avaliação Neuropsicológica'],
    documentacao: 'Pedido médico para Fonoaudiologia, Psicopedagogia (se for por PAE), Psicomotricidade, Terapia Ocupacional e Avaliação Neuropsicológica',
  },
  'Meridional': {
    nome: 'Meridional',
    servicos: ['Fonoaudiologia', 'Psicologia', 'Psicopedagogia', 'Terapia Ocupacional'],
    documentacao: 'Pedido médico para todos os serviços',
  },
  'Bluzz': {
    nome: 'Bluzz Saúde',
    servicos: ['Fonoaudiologia', 'Psicologia', 'Psicopedagogia', 'Terapia Ocupacional'],
    documentacao: 'Pedido médico para Fonoaudiologia, Psicopedagogia e Terapia Ocupacional',
  },
  'Funssest': {
    nome: 'Funssest',
    servicos: ['Fonoaudiologia', 'Psicologia', 'Terapia Ocupacional', 'Nutrição', 'Avaliação Neuropsicológica'],
    documentacao: 'Pedido médico para Fonoaudiologia e Avaliação Neuropsicológica',
  },
};

// Gera o texto canonico de cobertura para um plano especifico (formato WhatsApp).
export function planoDetalhado(planoKey) {
  const plano = PLANOS_COBERTURA[planoKey];
  if (!plano) return null;
  const servicosBullet = plano.servicos.map(s => `• ${s}`).join('\n');
  let texto = `Sim, aceitamos ${plano.nome}! 💙\n\nPelo ${plano.nome} cobrimos:\n${servicosBullet}`;
  if (plano.documentacao) {
    texto += `\n\n📋 *Documentação necessária:* ${plano.documentacao}.`;
  }
  texto += '\n\nPosso te direcionar pra um especialista pra confirmar agenda?';
  return texto;
}

// Gera o bloco da lista geral de planos (Cenario 1 — cliente pergunta vago).
// Lista APENAS os nomes dos planos. Cliente responde com o nome do plano e o
// atalho deterministico de plano isolado (server.js) ja despacha a cobertura completa.
export function planosListaGeral() {
  const convenios = Object.values(PLANOS_COBERTURA)
    .map(p => `• ${p.nome}`)
    .join('\n');
  const parcerias = [
    '• Gympass Silver',
    '• Gympass Silver+',
    '• TotalPass TP3',
    '• TotalPass TP4',
  ].join('\n');
  return `Atendemos pelos seguintes planos 💙\n\n*📋 Convênios de saúde:*\n${convenios}\n\n*🤝 Parcerias corporativas:*\n${parcerias}\n\n💡 _Para Terapia ABA, temos um fluxo próprio com acolhimento inicial e validação específica de convênio, reembolso ou Plano Integrativo ABA Acqua Nexus._\n\nSobre qual deles você quer mais informações? Posso te detalhar a cobertura e a documentação necessária 😊`;
}

export const ABA_NEXUS = `O Plano Integrativo Acqua ABA Nexus e um plano especializado para criancas com TEA, TDAH ou atraso global do desenvolvimento. Inclui:
- Avaliacao multidisciplinar inicial (Terapia Ocupacional + Fonoaudiologia + Psicologia + Psicomotricidade).
- Tratamento personalizado combinando ABA com terapias complementares.
- Acompanhamento de profissional ABA em sessoes estruturadas.`;

// Conteudo oficial do site para o plano PARTICULAR ABA Nexus
export const ABA_NEXUS_PARTICULAR = `Muitas familias acreditam que, sem convenio, o acesso a uma clinica especializada em ABA e impossivel. O Plano Integrativo Acqua ABA Nexus veio para quebrar essa barreira.

Oferecemos Terapia ABA com um diferencial: valores acessiveis e intervencoes qualificadas.

O que voce encontra no Plano Integrativo Acqua ABA Nexus:
✅ Corpo Clinico Especializado
✅ Infraestrutura Completa
✅ Processo Estruturado

Nao abra mao da qualidade. Escolha um plano que respeita seu orcamento e prioriza o potencial do seu filho.`;

export const PUBLICO_ALVO = 'criancas, adolescentes e adultos';

export function servicosResumo() {
  return SERVICOS.map(s => `- ${s.nome} (${s.publico})`).join('\n');
}

// Catalogo COMPLETO com descricoes oficiais — usar dentro do prompt da Sofia
// para que ela use semantica (nao string matching) ao identificar qual servico o cliente pergunta.
export function servicosCatalogoCompleto() {
  return SERVICOS.map(s => `### ${s.nome}
Publico: ${s.publico}
Descricao oficial: ${s.descricao}`).join('\n\n');
}

// ---------------------------------------------------------------
// PILATES — servico parceiro coordenado pelo Sandro (externo, fora do Chatwoot).
// NAO trabalha com plano de saude. Apenas Particular ou parcerias Wellhub/TotalPass.
// ---------------------------------------------------------------
export const PILATES_PARCEIRO = {
  responsavel: 'Sandro',
  telefone: '(27) 99811-4371',
  modalidades: ['Particular', 'Gympass (Wellhub)', 'TotalPass'],
  observacao: 'Pilates nao trabalha com plano de saude. Apenas particular ou parcerias com Gympass/TotalPass.',
};

// Texto canonico inicial quando cliente menciona Wellhub/Gympass.
export const WELLHUB_INICIAL = `Olá! Sim, atendemos via Wellhub (Gympass). Atualmente, nosso espaço está disponível para alunos a partir do plano Silver. Para garantir sua vaga, basta realizar o agendamento prévio pelo aplicativo. Posso te ajudar a orientar melhor sobre esse agendamento, você gostaria?`;

// Texto canonico do TotalPass — mandar literalmente quando cliente menciona TotalPass.
// Cobre Pilates (TP4), Hidroginastica (TP3) e Musculacao terapeutica (a confirmar plano).
export const TOTALPASS_INFO = `Total Pass é uma plataforma de benefícios corporativos focada em saúde e bem-estar, funcionando de forma muito semelhante ao Gympass (agora Wellhub).

Nós do Estúdio Acqua Desenvolver aceitamos Total Pass! ✅ Atualmente, nossos serviços estão disponíveis a partir dos seguintes planos:
• Pilates: Disponível a partir do plano TP4
• Hidroginástica: Disponível a partir do plano TP3
• Musculação terapêutica: Disponível a partir do plano TP4

🛠️ Guia Prático para você não errar:
Onde Agendar?

1. Abra o App TotalPass.
2. Busque por "Estúdio Acqua Desenvolver" na barra de pesquisa.
3. Selecione a nossa unidade.
4. Veja se aparece o botão "Reservar" ou se é apenas check-in na entrada.
5. Para Pilates: clique em "Agendar aula", escolha seu horário e confirme.`;

// Parte 2 (segunda mensagem disparada logo apos TOTALPASS_INFO).
export const TOTALPASS_INFO_P2 = `⚠️ Regras de Ouro:
• Check-in Único: lembre-se que você não pode fazer Hidro e Pilates no mesmo dia pelo TotalPass. Escolha uma modalidade por dia.
• Cancelamento: se agendar o Pilates e não puder ir, cancele com pelo menos 2 a 4 horas de antecedência (verifique a regra exata da unidade no app) para evitar o bloqueio por "No-show".

Importante: as disponibilidades de vagas são de acordo com as disponíveis no aplicativo da TotalPass.

Ficou clara a explicação? Se tiver mais alguma dúvida, estou aqui! Caso contrário, posso te ajudar a encerrar este chamado ou, se preferir, te direcionar agora mesmo para um de nossos especialistas. O que você prefere?`;

// Passo a passo completo (mandar SO quando cliente confirmar que quer orientacao).
export const WELLHUB_PASSO_A_PASSO = `Agendar suas aulas pelo Wellhub (antigo Gympass) é um processo simples que pode ser feito diretamente pelo celular. Para garantir que você consiga marcar seus horários de forma rápida e sem erros, siga este passo a passo:

🚀 Como Agendar Rapidamente
1.    Abra o App Wellhub: Certifique-se de que está logado na sua conta.
2.    Vá em "Explorar": No menu inferior, toque na lupa ou no botão de busca.
3.    Filtre por "Aulas": Use os filtros no topo para selecionar atividades presenciais ou online. Você também pode digitar o nome da modalidade (ex: "Pilates") ou da Estúdio Acqua Desenvolver- estúdio parceiro.
4.    Escolha o Horário: No perfil da Acqua, toque em "Ver horários" ou navegue pelo calendário para ver as aulas disponíveis. Os horários disponíveis semanalmente podem ser modificados sem aviso prévio.
5.    Confirme a Reserva: Toque na aula desejada, confira os detalhes (local e regras de cancelamento) e clique em "Confirmar reserva". Você receberá um e-mail de confirmação.`;

// Parte 2 (segunda mensagem disparada logo apos WELLHUB_PASSO_A_PASSO).
export const WELLHUB_PASSO_A_PASSO_P2 = `💡 Dicas para não perder tempo
* Check-in Automático: Lembre-se que reservar a aula não substitui o check-in. O botão de check-in aparece no app 30 minutos antes da aula começar. Você precisa clicar nele quando chegar a Clínica Acqua Desenvolver para validar sua entrada. Confira seu limite de aulas mensal.
* Janela de Cancelamento: Fique atento ao tempo limite para cancelar (geralmente algumas horas antes). Se você faltar sem cancelar, o sistema pode bloquear seus agendamentos futuros por um período.

* Geolocalização: Mantenha o GPS do celular ligado. O app utiliza sua localização para validar o check-in quando você estiver no Estúdio acqua .
* Favoritos: Salve k Estúdio Acqua Desenvolver nos preferidos tocando no ícone de "coração". Assim, eles aparecem logo na tela inicial, agilizando o próximo agendamento.`;

// Parte 3 (terceira mensagem disparada logo apos WELLHUB_PASSO_A_PASSO_P2).
export const WELLHUB_PASSO_A_PASSO_P3 = `✨ Outras Modalidades Disponíveis:
Além do Pilates, você também pode aproveitar nosso padrão de excelência em outras atividades através do Wellhub:
* 🌊 Hidroginástica: Disponível a partir do plano Silver.
* 🏋️ Musculação Terapêutica: Disponível a partir do plano Silver+ (atendimento especializado mediado por fisioterapeuta).
Escolha a sua modalidade e venha cuidar da sua saúde com a gente!`;

function normalizar(s) {
  return (s || '').toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
}

export function servicoDetalhado(nomeOuSinonimo) {
  const alvo = normalizar(nomeOuSinonimo);
  if (!alvo) return null;
  return SERVICOS.find(s => {
    const nomeNorm = normalizar(s.nome);
    if (nomeNorm.includes(alvo) || alvo.includes(nomeNorm)) return true;
    return s.sinonimos.some(sin => {
      const sinNorm = normalizar(sin);
      return alvo.includes(sinNorm) || sinNorm.includes(alvo);
    });
  });
}

export function hojePtBr() {
  return new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
}
