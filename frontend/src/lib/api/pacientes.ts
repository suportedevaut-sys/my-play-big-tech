import api from "./client";
import type { Paciente, PacienteRequest, PacientePlanoRequest, PacientePlano } from "../types/paciente";

export const pacientesApi = {
  listar: (nome?: string) =>
    api.get<Paciente[]>("/pacientes", { params: nome ? { nome } : {} }).then((r) => r.data),

  buscar: (id: number) =>
    api.get<Paciente>(`/pacientes/${id}`).then((r) => r.data),

  criar: (data: PacienteRequest) =>
    api.post<Paciente>("/pacientes", data).then((r) => r.data),

  atualizar: (id: number, data: PacienteRequest) =>
    api.put<Paciente>(`/pacientes/${id}`, data).then((r) => r.data),

  validar: (id: number) =>
    api.get(`/pacientes/${id}/validar`).then((r) => r.data),

  vincularPlano: (id: number, data: PacientePlanoRequest) =>
    api.post<PacientePlano>(`/pacientes/${id}/planos`, data).then((r) => r.data),
};
