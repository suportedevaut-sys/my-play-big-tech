export interface CampoModelo {
  id: number;
  nome: string;
  label: string;
  tipo: "TEXTO" | "NUMERO" | "CHECKBOX" | "TEXTAREA" | "SELECT" | "DATA" | "FOTO";
  obrigatorio: boolean;
  ordem: number;
  opcoes: string | null;
}

export interface ProntuarioModelo {
  id: number;
  nome: string;
  especialidadeId: number;
  especialidadeNome: string;
  ativo: boolean;
  campos: CampoModelo[];
}

export interface Prontuario {
  id: number;
  pacienteId: number;
  pacienteNome: string;
  terapeutaId: number;
  terapeutaNome: string;
  especialidadeId: number;
  especialidadeNome: string;
  modeloId: number | null;
  avaliacaoInicial: string | null;
  status: "ABERTO" | "ALTA" | "ENCERRADO";
  totalEvolucoes: number;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface Evolucao {
  id: number;
  prontuarioId: number;
  atendimentoId: number | null;
  descricao: string | null;
  dadosEspecificos: string | null;
  dataRegistro: string;
  createdAt: string;
}
