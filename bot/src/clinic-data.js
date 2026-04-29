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
    sinonimos: ['hidroginastica'],
    publico: 'qualquer idade, especialmente idosos e gestantes',
    descricao: 'A Hidroginastica e uma atividade aquatica que promove diversos beneficios, como o aumento da forca muscular e a melhora do condicionamento cardiorrespiratorio. Por ser realizada na agua, reduz o impacto nas articulacoes e membros inferiores, proporcionando uma forma segura e eficaz de se exercitar. Pode ser praticada em qualquer idade, sendo especialmente recomendada para idosos e gestantes, pois alivia dores nos membros inferiores e contribui para o bem-estar geral.',
  },
  {
    nome: 'Hidroterapia',
    sinonimos: ['hidro', 'fisioterapia aquatica'],
    publico: 'todas as idades',
    descricao: 'A Hidroterapia, tambem chamada de Fisioterapia Aquatica, tem como principal finalidade contribuir para o tratamento de diversas condicoes fisicas e lesoes. E bastante eficaz na reabilitacao de pacientes com lesoes ortopedicas, bem como em casos de problemas neurologicos e reumatologicos. Essa modalidade terapeutica acelera os ganhos motores e funcionais, tornando o processo de recuperacao mais eficiente. E tambem uma excelente opcao para gestantes, pois melhora a circulacao periferica e reduz o inchaco nos membros inferiores.',
  },
  {
    nome: 'Fonoaudiologia',
    sinonimos: ['fono', 'fala', 'linguagem', 'voz', 'audicao', 'degluticao'],
    publico: 'todas as idades',
    descricao: 'A fonoaudiologia e uma area da saude que estuda, previne, avalia e trata os disturbios da comunicacao humana. Isso inclui problemas relacionados a fala, linguagem, voz, audicao e funcoes como degluticao, respiracao e mastigacao. O profissional fonoaudiologo atua em diversas areas, buscando aprimorar a comunicacao e a qualidade de vida dos pacientes em diferentes fases da vida.',
  },
  {
    nome: 'Fisioterapia',
    sinonimos: ['fisio'],
    publico: 'todas as idades',
    descricao: 'E uma area da saude que se dedica ao estudo, prevencao e tratamento de disturbios do movimento e da funcao corporal, utilizando recursos como exercicios terapeuticos, tecnicas manuais e equipamentos especificos. Seu objetivo principal e restaurar, manter e promover a saude e o bem-estar do paciente, buscando a recuperacao da mobilidade, alivio da dor e melhora da qualidade de vida.',
  },
  {
    nome: 'Nutricao',
    sinonimos: ['nutricionista', 'dieta', 'alimentacao'],
    publico: 'todas as idades',
    descricao: 'A nutricao desempenha um papel fundamental em todas as fases da vida, sendo essencial para a saude e o bem-estar geral do individuo. Uma alimentacao equilibrada fornece ao corpo os nutrientes necessarios para o bom funcionamento, previne doencas e contribui para uma melhor qualidade de vida.',
  },
  {
    nome: 'Psicologia',
    sinonimos: ['psi', 'psicologo', 'terapia psicologica'],
    publico: 'todas as idades',
    descricao: 'A psicologia estuda e compreende o comportamento humano, promovendo o bem-estar mental e emocional. Ela auxilia no autoconhecimento, no desenvolvimento pessoal, no enfrentamento de desafios, na melhoria dos relacionamentos e na busca por uma vida mais feliz e equilibrada.',
  },
  {
    nome: 'Psicopedagogia',
    sinonimos: ['psicopedagoga', 'aprendizagem', 'dificuldade escolar', 'dislexia', 'tdah', 'discalculia'],
    publico: 'criancas e adolescentes',
    descricao: 'Trata-se de uma abordagem mais ampla e aprofundada, que permite identificar dificuldades, deficiencias e disturbios emocionais que afetam o processo de aprendizagem. A atuacao do psicopedagogo e essencial em casos como: Autismo, Dislexia, TDAH, Reprovacao escolar, Bullying, Discalculia e Desmotivacao para aprender.',
  },
  {
    nome: 'Psicomotricidade',
    sinonimos: ['psicomotora', 'corpo e mente'],
    publico: 'criancas',
    descricao: 'Psicomotricidade e uma ciencia que explora a relacao entre o corpo e a mente, focando no desenvolvimento motor, emocional e cognitivo do individuo. Ela estuda como o movimento corporal influencia e e influenciado por processos psicologicos e emocionais, considerando o corpo como um instrumento para a expressao e interacao com o mundo. A psicomotricidade e aplicada em diversas areas, como educacao, saude e reabilitacao, buscando promover o bem-estar e o desenvolvimento integral.',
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
    sinonimos: ['to', 'terapia ocupacional', 'integracao sensorial'],
    publico: 'todas as idades',
    descricao: 'Terapia Ocupacional e a area responsavel por promover a saude e bem estar das pessoas com problemas fisicos, sensoriais, sociais e motores. A intervencao estimula a participacao ativa dos pacientes ao longo do processo terapeutico com o intuito de auxiliar os individuos na recuperacao das suas capacidades funcionais e sociais.',
  },
  {
    nome: 'Terapias Integrativas',
    sinonimos: ['ventosa', 'agulhamento', 'massagem', 'integrativa'],
    publico: 'adultos',
    descricao: 'E uma abordagem terapeutica que combina praticas tradicionais e complementares, visando a saude integral do individuo, considerando aspectos fisicos, mentais e emocionais. Essa abordagem busca equilibrar o corpo e a mente, promovendo bem-estar e qualidade de vida, e pode ser usada em conjunto com tratamentos convencionais. Inclui: Agulhamento, Ventosa e Massagem terapeutica.',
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
  'Funssest',
  'Nipomed',
  'ArcelorMittal',
  'Petrobras',
  'Meridional Saude',
  'Nova Saude',
  'Bluzz',
];

// Convenios que cobrem terapia ABA (lista oficial atualizada pela Mara — gerente)
export const PLANOS_ABA = ['Petrobras', 'ArcelorMittal', 'Funssest', 'Bluzz', 'Meridional Saude'];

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
