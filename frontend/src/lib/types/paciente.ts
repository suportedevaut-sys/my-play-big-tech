export interface PacientePlano {
  id: number;
  planoSaudeId: number;
  planoSaudeNome: string;
  numeroCarteirinha: string;
  validadeCarteirinha: string;
  planoPrincipal: boolean;
  carteirinhaValida: boolean;
}

export interface Paciente {
  id: number;
  nome: string;
  cpf: string;
  telefone: string;
  email: string;
  dataNascimento: string | null;
  endereco: string | null;
  statusFinanceiro: "EM_DIA" | "INADIMPLENTE";
  observacoes: string | null;
  ativo: boolean;
  createdAt: string;
  planos: PacientePlano[];
}

export interface PacienteRequest {
  nome: string;
  cpf: string;
  telefone?: string;
  email?: string;
  dataNascimento?: string;
  endereco?: string;
  observacoes?: string;
}

export interface PacientePlanoRequest {
  planoSaudeId: number;
  numeroCarteirinha: string;
  validadeCarteirinha: string;
  planoPrincipal?: boolean;
}
