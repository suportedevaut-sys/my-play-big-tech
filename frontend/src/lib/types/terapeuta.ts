export interface Terapeuta {
  id: number;
  nome: string;
  cpf: string;
  registroConselho: string | null;
  telefone: string | null;
  email: string | null;
  ativo: boolean;
  createdAt: string;
  especialidades: string[] | null;
}

export interface TerapeutaRequest {
  nome: string;
  cpf: string;
  registroConselho?: string;
  telefone?: string;
  email?: string;
  especialidadeIds?: number[];
}
