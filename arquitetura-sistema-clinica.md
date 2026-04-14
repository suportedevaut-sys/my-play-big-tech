# Arquitetura — Sistema de Gestao Financeira para Clinica

**Projeto:** SaaS de gestao financeira para clinica de fisioterapia
**Cliente:** Karine
**Data:** 10/04/2026

---

## 1. Visao Geral

```
+--------------------------------------------------+
|              FRONTEND (Next.js)                   |
|                                                   |
|  +------------+  +----------+  +---------------+  |
|  | Recepcao   |  | Financ.  |  | Dashboard     |  |
|  | (Desktop)  |  | (Desktop)|  | (Mobile/Web)  |  |
|  +------------+  +----------+  +---------------+  |
+------------------------+-------------------------+
                         |
                      HTTPS/REST
                         |
+------------------------+-------------------------+
|         BACKEND (Spring Boot 3 + JPA)            |
|                                                   |
|  +----------+ +--------+ +-------+ +-----------+ |
|  | Auth/    | | Atend. | | TISS  | | Financ.   | |
|  | Security | | Module | | Engine| | Module    | |
|  +----------+ +--------+ +-------+ +-----------+ |
|  +----------+ +--------+ +-------+ +-----------+ |
|  | Pacientes| | Planos | | Glosa | | RH +      | |
|  | Module   | | Module | | Module| | Payroll   | |
|  +----------+ +--------+ +-------+ +-----------+ |
|  +----------+ +---------------------------+      |
|  | Alertas  | | Relatorios (PDF/Excel)    |      |
|  | (Sched.) | |                           |      |
|  +----------+ +---------------------------+      |
+------------------------+-------------------------+
                         |
              +----------+----------+
              |                     |
        +-----+------+    +--------+--------+
        | PostgreSQL |    | Redis (Cache)   |
        | (Dados)    |    |                 |
        +------------+    +-----------------+
```

---

## 2. Stack Tecnologico

| Camada       | Tecnologia                    | Justificativa                                                    |
| ------------ | ----------------------------- | ---------------------------------------------------------------- |
| Frontend     | **Next.js 14+ (React)**       | SSR, responsivo (mobile pra Karine), App Router                  |
| UI           | **Tailwind + shadcn/ui**      | Componentes prontos, tema claro, rapido de montar dashboards     |
| Backend      | **Spring Boot 3 + JPA**       | Java tipado, robusto para producao, dono do sistema sabe Java    |
| TISS/XML     | **JAXB + Jakarta XML**        | Geracao e parse de XML TISS no padrao ANS                        |
| Banco        | **PostgreSQL 16**             | Confiavel, suporta JSON, bom pra relatorios complexos            |
| Cache        | **Redis**                     | Cache de sessao, dashboard, dados frequentes                     |
| Relatorios   | **iText (PDF) + Apache POI (Excel)** | Geracao server-side de relatorios                        |
| Auth         | **Spring Security + JWT**     | Robusto, seguro, suporta roles (recepcao/financeiro/admin)       |
| Deploy       | **Docker + Docker Compose**   | Facil de subir, replicar, atualizar                              |
| Hosting      | **VPS (Hetzner/Contabo)** ou **AWS Lightsail** | Custo baixo, ~R$50-100/mes              |

---

## 3. Modulos do Sistema

### 3.1 Cadastros Base

```
Paciente
├── nome, cpf, telefone, email
├── plano_saude (FK) — pode ter mais de um
├── numero_carteirinha
├── validade_carteirinha
├── status_financeiro (em_dia | inadimplente)
└── historico_atendimentos

Terapeuta (cadastro profissional — dados clinicos)
├── nome, cpf, registro_conselho (CREFITO)
├── especialidades[] (M2M → Especialidade)
├── telefone, email
└── ativo

Especialidade
├── nome (Fisioterapia, Pilates, Hidroterapia, etc.)
└── ativo
(8 especialidades pre-carregadas via DataLoader)

PlanoSaude
├── nome (Unimed, Bradesco, Amil...)
├── codigo_operadora_ans
├── prazo_faturamento (dia do mes limite pra envio)
├── prazo_pagamento_dias (30, 45, 60 dias)
├── dataInicioContrato
├── dataFimContrato (nullable — sem prazo = indeterminado)
├── statusContrato: ATIVO | SUSPENSO | ENCERRADO
├── contato, portal_url
├── tabela_procedimentos[] ──┐
└── regras_autorizacao        │
                              │
TabelaProcedimento            │
├── plano (FK) ◄──────────────┘
├── codigo_tuss (ex: 50000470)
├── descricao (ex: "Sessao fisioterapia")
├── valor_plano (R$) — quanto o plano paga
└── requer_autorizacao (bool)

FaturamentoPlano (controle de pagamento por competencia)
├── plano (FK)
├── competencia (ex: "2026-01")
├── totalFaturado (R$ — soma das guias enviadas)
├── totalPago (R$ — quanto o plano pagou de fato)
├── totalGlosado (R$)
├── dataEnvio (quando mandou o lote TISS)
├── dataVencimento (dataEnvio + prazoPagamentoDias do plano)
├── dataPagamento (null = nao pagou ainda)
├── status: ENVIADO | PAGO_TOTAL | PAGO_PARCIAL | ATRASADO | INADIMPLENTE
```

### 3.2 Modulo de Atendimentos

```
Atendimento
├── paciente (FK)
├── terapeuta (FK)
├── procedimento (FK → TabelaProcedimento)
├── plano_saude (FK)
├── data_hora
├── status (agendado | confirmado | realizado | cancelado | bloqueado)
├── numero_guia_tiss
├── assinatura_paciente (confirmacao presenca)
└── lote_faturamento (FK → LoteTISS, null ate ser faturado)
```

**Regra de negocio critica — validacao pre-atendimento:**

```java
public ValidacaoResponse validarAtendimento(Paciente paciente, AtendimentoRequest req) {
    List<String> erros = new ArrayList<>();

    // 1. Paciente inadimplente?
    if (paciente.isInadimplente()) {
        erros.add("BLOQUEADO: paciente com pagamento pendente");
    }

    // 2. Carteirinha valida?
    if (pacientePlano != null && pacientePlano.getValidadeCarteirinha().isBefore(LocalDate.now())) {
        erros.add("ALERTA: carteirinha vencida");
    }

    // 3. Procedimento autorizado?
    if (procedimento != null && procedimento.isRequerAutorizacao()) {
        erros.add("ALERTA: procedimento requer autorização");
    }

    // 4. Plano suspenso por inadimplencia?
    if (plano != null && plano.getStatusContrato() == StatusContrato.SUSPENSO) {
        erros.add("BLOQUEADO: plano " + plano.getNome() + " suspenso por inadimplência — converter para particular ou cancelar");
    }

    return new ValidacaoResponse(erros.isEmpty(), erros);
}
```

### 3.2.1 Caixa da Recepcao (pagamento particular)

```
Fluxo PARTICULAR:
  Paciente chega → Recepcao valida (carteirinha/inadimplencia)
    → PARTICULAR: cobra na hora
        → Seleciona forma de pagamento (dinheiro, PIX, cartao...)
        → Confirma valor do procedimento
        → Gera lancamento ENTRADA automatico no financeiro
    → PLANO: nao cobra — vai pro faturamento TISS
```

### 3.3 Modulo TISS — Faturamento Eletronico

```
GuiaTISS, LoteTISS — geracao XML padrao ANS

FaturamentoPlano — controle de pagamento por competencia
  Regras automaticas (@Scheduled):
    - dataVencimento passou + dataPagamento null → status ATRASADO + alerta
    - 2 competencias consecutivas ATRASADO → plano.statusContrato = SUSPENSO + alerta critico
    - Plano SUSPENSO → recepcao NAO agenda por ele (validacao pre-atendimento bloqueia)
    - Somente Admin (Karine) pode reativar plano manualmente apos pagamento
```

### 3.4 Modulo de Glosas

(Mesma estrutura do doc original — Glosa, dashboard)

### 3.5 Modulo Financeiro

```
Lancamento
├── tipo (ENTRADA | SAIDA)
├── categoria (FK → CategoriaLancamento)
├── descricao, valor
├── formaPagamento (DINHEIRO | PIX | CARTAO_CREDITO | CARTAO_DEBITO | PLANO | TRANSFERENCIA)
├── dataVencimento, dataPagamento
├── planoSaude (FK, opcional)
├── terapeuta (FK, opcional)
├── paciente (FK, opcional)
├── status (PENDENTE | PAGO | ATRASADO | CANCELADO)
└── comprovante
```

### 3.6 Modulo de RH + Payroll

```
Colaborador (vinculo empregaticio/contratual do terapeuta)
├── terapeuta (FK → Terapeuta, OneToOne)
├── tipoContrato (PJ | CLT | AUTONOMO)
├── valorPorSessao (R$)
├── cargaHorariaSemanal (horas, opcional)
├── dataAdmissao
├── dataDemissao (null = ativo)
├── dataPagamento (ULTIMO_DIA_UTIL | DIA_5 | DIA_7 | DIA_15)
├── status (ATIVO | INATIVO | FERIAS | AFASTADO)
├── observacoes
└── dadosBancarios (OneToOne)

DadosBancarios (migrado de Terapeuta → Colaborador)
├── colaborador (FK)
├── banco, agencia, conta, tipoConta
└── pix

HistoricoSalarial (registro de alteracoes)
├── colaborador (FK)
├── valorAnterior, valorNovo
├── dataAlteracao
└── motivo

FolhaPagamento (ja existente, agora referencia Colaborador)
├── colaborador (FK) — antes era terapeuta direto
├── competencia, totalAtendimentos
├── valorBruto, totalAdiantamentos, outrosDescontos, valorLiquido
├── dataPagamento, status
└── atendimentos[]

Adiantamento (ja existente, agora referencia Colaborador)
├── colaborador (FK) — antes era terapeuta direto
├── valor, data, competencia, descricao
```

**Fluxo de admissao:**
  Terapeuta cadastrado (dados profissionais)
    → RH cria Colaborador (contrato, valor, banco)
    → Sistema calcula folha a partir do Colaborador

**Fluxo de demissao:**
  RH preenche dataDemissao → status = INATIVO
    → Terapeuta continua no historico mas sai do calculo de folha

### 3.7 Modulo de Alertas

Alertas serao implementados com `@Scheduled` do Spring (substitui Celery).

### 3.8 Modulo de Prontuario Eletronico

Prontuario por especialidade — cada especialidade tem seu modelo de campos.

```
ProntuarioModelo (template por especialidade)
├── id
├── especialidade (FK → Especialidade)
├── nome (ex: "Avaliacao Fisioterapeutica")
├── campos[] ──────────────────────────┐
                                       │
CampoModelo                            │
├── id                                 │
├── prontuarioModelo (FK) ◄────────────┘
├── nome (ex: "Diagnostico Clinico")
├── tipo (TEXTO | NUMERO | CHECKBOX | TEXTAREA | SELECT | DATA | FOTO)
├── opcoes (JSON, para tipo SELECT — ex: ["Leve","Moderado","Grave"])
├── obrigatorio (bool)
└── ordem (int, para ordenar na tela)

Prontuario (instancia por paciente + especialidade)
├── id
├── paciente (FK)
├── terapeuta (FK)
├── especialidade (FK)
├── avaliacaoInicial (JSON — campos preenchidos do modelo)
├── dataAbertura
├── status (ABERTO | ALTA | ENCERRADO)
├── evolucoes[] ──────────────────────┐
                                      │
Evolucao                              │
├── id                                │
├── prontuario (FK) ◄─────────────────┘
├── atendimento (FK → Atendimento, opcional)
├── terapeuta (FK)
├── data
├── descricao (texto livre da evolucao)
├── dadosEspecificos (JSON — campos do modelo preenchidos)
└── createdAt
```

**Modelos pre-carregados por especialidade (DataLoader):**

| Especialidade | Campos exemplo |
|---|---|
| Fisioterapia | Diagnostico clinico, Queixa principal, Objetivos, Condutas, Escala de dor (0-10) |
| Pilates | Avaliacao postural, Nivel (iniciante/intermediario/avancado), Exercicios prescritos |
| Hidroterapia | Diagnostico, Objetivos aquaticos, Temperatura da agua, Condutas |
| Nutricao | Peso, Altura, IMC, Circunferencias, Plano alimentar |
| Psicopedagogia | Queixa, Historico escolar, Avaliacao cognitiva, Plano de intervencao |

---

## 4. Modelo de Dados (ER simplificado)

(Mesmo diagrama ER do doc original)

---

## 5. API — Endpoints Principais

```
# Auth
POST   /api/auth/login
POST   /api/auth/refresh

# Pacientes
GET    /api/pacientes
GET    /api/pacientes/:id
POST   /api/pacientes
PUT    /api/pacientes/:id
GET    /api/pacientes/:id/validar
POST   /api/pacientes/:id/planos

# Atendimentos
GET    /api/atendimentos
POST   /api/atendimentos
GET    /api/atendimentos/hoje
PUT    /api/atendimentos/:id/confirmar
PUT    /api/atendimentos/:id/realizar

# Planos de Saude
GET    /api/planos
GET    /api/planos/:id
POST   /api/planos
PUT    /api/planos/:id
GET    /api/planos/:id/procedimentos
POST   /api/planos/procedimentos

# Financeiro
GET    /api/financeiro/dashboard?mes=X&ano=Y
GET    /api/financeiro/lancamentos
POST   /api/financeiro/lancamentos
PUT    /api/financeiro/lancamentos/:id/pagar

# RH — Colaboradores
GET    /api/rh/colaboradores                       # listar colaboradores ativos
GET    /api/rh/colaboradores/:id                   # detalhe do colaborador
POST   /api/rh/colaboradores                       # admitir (criar vinculo)
PUT    /api/rh/colaboradores/:id                   # atualizar contrato/valor
PUT    /api/rh/colaboradores/:id/demitir           # demissao (preenche dataDemissao)
PUT    /api/rh/colaboradores/:id/reativar          # reativar colaborador
GET    /api/rh/colaboradores/:id/historico-salarial # historico de alteracoes

# Folha de Pagamento
GET    /api/payroll/:competencia
POST   /api/payroll/:competencia/calcular
PUT    /api/payroll/:id/conferir
PUT    /api/payroll/:id/pagar

# Terapeutas
GET    /api/terapeutas
GET    /api/terapeutas/:id
POST   /api/terapeutas
PUT    /api/terapeutas/:id

# Prontuario
GET    /api/prontuarios/modelos                          # modelos por especialidade
GET    /api/prontuarios/paciente/:pacienteId             # prontuarios do paciente
GET    /api/prontuarios/:id                              # prontuario com evolucoes
POST   /api/prontuarios                                  # abrir prontuario
PUT    /api/prontuarios/:id                              # atualizar (avaliacao, status)
POST   /api/prontuarios/:id/evolucoes                    # registrar evolucao
GET    /api/prontuarios/:id/evolucoes                    # listar evolucoes
```

---

## 6. Perfis de Acesso

| Perfil          | Acesso                                                          |
| --------------- | --------------------------------------------------------------- |
| **Admin (Karine)** | Tudo — dashboard, relatorios, configuracoes, usuarios         |
| **Financeiro**  | Lancamentos, folha, TISS, glosas, relatorios financeiros        |
| **Recepcao**    | Buscar paciente, validar, liberar/bloquear atendimento, caixa (cobrar particular) |
| **Terapeuta**   | Ver propria agenda, marcar atendimento como realizado, registrar evolucao no prontuario |

---

## 7. Estrutura do Projeto (Backend Java)

```
backend/
├── pom.xml
├── Dockerfile
├── src/main/java/com/clinicakarine/
│   ├── ClinicaKarineApplication.java
│   ├── config/                    # Security, JWT, CORS, DataLoader
│   ├── core/                      # User, Auth
│   │   ├── model/
│   │   ├── repository/
│   │   ├── dto/
│   │   ├── service/
│   │   └── controller/
│   ├── pacientes/                 # Paciente, PacientePlano
│   ├── terapeutas/                # Terapeuta, DadosBancarios
│   ├── planos/                    # PlanoSaude, TabelaProcedimento
│   ├── atendimentos/              # Atendimento, validacao
│   ├── financeiro/                # Lancamento, Categoria, dashboard
│   ├── rh/                        # Colaborador, DadosBancarios, HistoricoSalarial
│   ├── payroll/                   # FolhaPagamento, Adiantamento
│   ├── tiss/                      # GuiaTISS, LoteTISS (fase 5)
│   ├── glosas/                    # Glosa (fase 5)
│   ├── alertas/                   # Alerta, @Scheduled (fase 6)
│   ├── prontuarios/               # ProntuarioModelo, Prontuario, Evolucao (fase 7)
│   └── relatorios/                # PDF/Excel (fase 6)
└── src/main/resources/
    └── application.yml
```

Cada modulo segue: `model/`, `repository/`, `dto/`, `service/`, `controller/`
- **Logica de negocio em service/** — controllers so orquestram
- **DTOs separados** para request e response

---

## 8. Infraestrutura e Deploy

```
                    Internet
                       │
                   [ Nginx ]
                   (reverse proxy + SSL)
                       │
            ┌──────────┴──────────┐
            │                     │
    [ Next.js App ]     [ Spring Boot API ]
    (porta 3000)        (porta 8000)
                               │
                   ┌───────────┤
                   │           │
            [ PostgreSQL ] [ Redis ]
            (porta 5432)  (porta 6379)
```

**Docker Compose com 4 servicos:**

```yaml
services:
  backend:      # Spring Boot + JPA
  frontend:     # Next.js
  db:           # PostgreSQL 16
  redis:        # Redis 7
```

---

## 9. Seguranca

- **HTTPS** obrigatorio (certificado Let's Encrypt)
- **JWT** com refresh token (access: 60min, refresh: 7 dias)
- **Senhas** com BCrypt (Spring Security)
- **CORS** restrito ao dominio do frontend
- **Backup automatico** diario do PostgreSQL
- **Dados sensiveis** (CPF, dados bancarios) tratados com cuidado
