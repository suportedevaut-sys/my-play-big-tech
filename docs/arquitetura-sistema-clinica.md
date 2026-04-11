# Arquitetura — Sistema de Gestao Financeira para Clinica

**Projeto:** SaaS de gestao financeira para clinica de fisioterapia
**Cliente:** Karine
**Data:** 05/04/2026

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
|              BACKEND (Django + DRF)               |
|                                                   |
|  +----------+ +--------+ +-------+ +-----------+ |
|  | Auth/    | | Atend. | | TISS  | | Financ.   | |
|  | Usuarios | | Module | | Engine| | Module    | |
|  +----------+ +--------+ +-------+ +-----------+ |
|  +----------+ +--------+ +-------+ +-----------+ |
|  | Pacientes| | Planos | | Glosa | | Payroll   | |
|  | Module   | | Module | | Module| | Module    | |
|  +----------+ +--------+ +-------+ +-----------+ |
|  +----------+ +---------------------------+      |
|  | Alertas  | | Relatorios (PDF/Excel)    |      |
|  | (Celery) | |                           |      |
|  +----------+ +---------------------------+      |
+------------------------+-------------------------+
                         |
              +----------+----------+
              |                     |
        +-----+------+    +--------+--------+
        | PostgreSQL |    | Redis (Cache +  |
        | (Dados)    |    | Fila Celery)    |
        +------------+    +-----------------+
```

---

## 2. Stack Tecnologico

| Camada       | Tecnologia          | Justificativa                                                   |
| ------------ | ------------------- | --------------------------------------------------------------- |
| Frontend     | **Next.js 14+ (React)** | SSR, responsivo (mobile pra Karine), App Router                |
| UI           | **Tailwind + shadcn/ui** | Componentes prontos, tema claro, rapido de montar dashboards  |
| Backend      | **Django 5 + DRF**  | Ecossistema Python maduro, ORM robusto, admin gratis            |
| TISS/XML     | **lxml + lib tiss** | Lib `dudanogueira/tiss` pra parsear XML TISS, lxml pra gerar  |
| Banco        | **PostgreSQL 16**   | Confiavel, suporta JSON, bom pra relatorios complexos          |
| Fila/Async   | **Celery + Redis**  | Geracao de lotes TISS, alertas, relatorios pesados em background|
| Cache        | **Redis**           | Cache de sessao, dashboard, dados frequentes                    |
| Relatorios   | **WeasyPrint (PDF) + openpyxl (Excel)** | Geracao server-side de relatorios       |
| Auth         | **Django Auth + JWT** | Simples, seguro, suporta roles (recepcao/financeiro/admin)    |
| Deploy       | **Docker + Docker Compose** | Facil de subir, replicar, atualizar                      |
| Hosting      | **VPS (Hetzner/Contabo)** ou **AWS Lightsail** | Custo baixo, ~R$50-100/mes          |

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

Terapeuta
├── nome, cpf, registro_conselho (CREFITO)
├── especialidades[]
├── valor_por_sessao (pode variar por plano)
├── tipo_contrato (PJ | CLT | autonomo)
├── dados_bancarios (banco, ag, conta, pix)
├── data_pagamento (ultimo_dia_util | dia_5 | dia_7 | dia_15)
└── adiantamentos[]

PlanoSaude
├── nome (Unimed, Bradesco, Amil...)
├── codigo_operadora_ans
├── prazo_faturamento (dia do mes limite pra envio)
├── prazo_pagamento_dias (30, 45, 60 dias)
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

```python
def validar_atendimento(paciente, procedimento):
    erros = []

    # 1. Paciente inadimplente?
    if paciente.status_financeiro == 'inadimplente':
        erros.append("BLOQUEADO: paciente com pagamento pendente")

    # 2. Carteirinha valida?
    if paciente.validade_carteirinha < date.today():
        erros.append("ALERTA: carteirinha vencida")

    # 3. Procedimento autorizado?
    if procedimento.requer_autorizacao:
        if not tem_autorizacao_vigente(paciente, procedimento):
            erros.append("ALERTA: procedimento sem autorizacao")

    return {
        'liberado': len(erros) == 0,
        'erros': erros
    }
```

**Tela da recepcao:**

```
+------------------------------------------+
|  Buscar paciente: [João Silva_______]    |
+------------------------------------------+
|                                          |
|  JOAO SILVA                              |
|  Unimed - Cart: 0089123456001            |
|  Validade: 12/2026                       |
|                                          |
|  Status: ✅ EM DIA                       |
|                                          |
|  [ LIBERAR ATENDIMENTO ]                 |
|                                          |
+------------------------------------------+

--- OU ---

+------------------------------------------+
|  MARIA SOUZA                             |
|  Bradesco - Cart: 0012345678002          |
|                                          |
|  Status: 🔴 INADIMPLENTE                |
|  Debito: R$ 420,00 (2 meses)            |
|                                          |
|  [ BLOQUEADO ] [ REGULARIZAR ]           |
|                                          |
+------------------------------------------+
```

### 3.3 Modulo TISS — Faturamento Eletronico

```
GuiaTISS
├── atendimento (FK)
├── tipo_guia (consulta | sp_sadt | internacao)
├── numero_guia (sequencial por plano)
├── codigo_tuss
├── valor_procedimento
├── valor_cobrado
├── xml_gerado (TextField — XML da guia individual)
├── status (gerada | enviada | paga | glosada | contestada)
└── lote (FK → LoteTISS)

LoteTISS
├── plano_saude (FK)
├── competencia (mes/ano — ex: "2026-03")
├── data_geracao
├── data_envio
├── prazo_limite (calculado a partir do plano)
├── quantidade_guias
├── valor_total_faturado
├── valor_total_recebido (preenchido apos retorno)
├── arquivo_xml (FileField — XML do lote completo)
├── arquivo_retorno_xml (FileField — retorno do plano)
├── status (rascunho | pronto | enviado | pago_parcial | pago_total | contestado)
└── glosas[] (FK → Glosa)
```

**Fluxo automatizado:**

```
Atendimento realizado
       │
       ▼
Guia TISS gerada automaticamente (XML padrao ANS)
       │
       ▼
Final do mes: sistema agrupa guias por plano → monta LoteTISS
       │
       ▼
Alerta 3 dias antes do prazo → financeiro envia pelo portal do plano
       │
       ▼
Plano paga → financeiro importa retorno XML
       │
       ▼
Sistema cruza faturado vs recebido → gera lista de glosas
       │
       ▼
Alerta prazo de contestacao → financeiro contesta ou aceita
```

### 3.4 Modulo de Glosas

```
Glosa
├── lote (FK → LoteTISS)
├── guia (FK → GuiaTISS)
├── atendimento (FK)
├── valor_faturado
├── valor_pago
├── valor_glosado (faturado - pago)
├── motivo_glosa (codigo + descricao do plano)
├── status (pendente | contestada | aceita | recuperada)
├── prazo_contestacao
├── data_contestacao
└── observacoes

# Tela de glosas:
+-------------------------------------------------------------------+
| GLOSAS — Marco/2026                                               |
+-------------------------------------------------------------------+
| Plano     | Faturado   | Recebido   | Glosa      | Status        |
|-----------|------------|------------|------------|---------------|
| Unimed    | R$15.000   | R$13.200   | R$1.800    | 3 pendentes   |
| Bradesco  | R$ 8.000   | R$ 8.000   | R$    0    | OK            |
| Amil      | R$ 6.500   | R$ 5.900   | R$  600    | 1 contestada  |
+-------------------------------------------------------------------+
| TOTAL     | R$29.500   | R$27.100   | R$2.400    |               |
+-------------------------------------------------------------------+
|                                                                   |
| [Ver detalhes Unimed]  ← expande cada guia glosada               |
+-------------------------------------------------------------------+
```

### 3.5 Modulo Financeiro

```
Lancamento
├── tipo (entrada | saida)
├── categoria ──────────────────────────────────────────┐
│   Entradas: plano_saude | particular_dinheiro |       │
│             particular_cartao | particular_pix |      │
│             outros                                    │
│   Saidas:   salario_terapeuta | aluguel | conta |     │
│             fornecedor | material | imposto | outros  │
├── descricao                                           │
├── valor                                               │
├── data_vencimento                                     │
├── data_pagamento                                      │
├── plano_saude (FK, nullable)                          │
├── terapeuta (FK, nullable)                            │
├── comprovante (FileField, nullable)                   │
└── status (pendente | pago | atrasado | cancelado)     │
                                                        │
CategoriaLancamento ◄───────────────────────────────────┘
├── nome
├── tipo (entrada | saida)
└── cor (pra dashboard)
```

### 3.6 Modulo de Payroll (Folha de Pagamento)

```
FolhaPagamento
├── terapeuta (FK)
├── competencia (mes/ano)
├── total_atendimentos
├── valor_por_sessao
├── valor_bruto (atendimentos × valor_sessao)
├── adiantamentos (valor ja adiantado no mes)
├── outros_descontos
├── valor_liquido (bruto - adiantamentos - descontos)
├── data_pagamento (calculada pela regra do terapeuta)
├── status (calculada | conferida | paga)
└── atendimentos[] (lista dos atendimentos que geraram)

# Calculo automatico:
def calcular_folha(terapeuta, competencia):
    atendimentos = Atendimento.objects.filter(
        terapeuta=terapeuta,
        data_hora__month=competencia.month,
        data_hora__year=competencia.year,
        status='realizado'
    )

    bruto = atendimentos.count() * terapeuta.valor_por_sessao
    adiantamentos = Adiantamento.objects.filter(
        terapeuta=terapeuta,
        competencia=competencia
    ).aggregate(total=Sum('valor'))['total'] or 0

    return {
        'total_atendimentos': atendimentos.count(),
        'bruto': bruto,
        'adiantamentos': adiantamentos,
        'liquido': bruto - adiantamentos,
        'data_pagamento': calcular_data_pagamento(
            terapeuta.data_pagamento, competencia
        )
    }
```

**Tela de folha:**

```
+---------------------------------------------------------------------+
| FOLHA DE PAGAMENTO — Marco/2026                                     |
+---------------------------------------------------------------------+
| Pagamento: Ultimo dia util (31/03)                                  |
+---------------------------------------------------------------------+
| Terapeuta     | Sessoes | Bruto      | Adiant. | Liquido    | Status|
|---------------|---------|------------|---------|------------|-------|
| Ana Silva     | 52      | R$ 3.640   | R$ 500  | R$ 3.140   | Paga  |
| Carlos Lima   | 48      | R$ 3.360   | R$ 0    | R$ 3.360   | Paga  |
| Maria Santos  | 61      | R$ 4.270   | R$ 800  | R$ 3.470   | Paga  |
+---------------------------------------------------------------------+
| Pagamento: 5o dia util (07/04)                                      |
+---------------------------------------------------------------------+
| Pedro Souza   | 44      | R$ 3.080   | R$ 0    | R$ 3.080   | Pend. |
| Julia Costa   | 55      | R$ 3.850   | R$ 300  | R$ 3.550   | Pend. |
+---------------------------------------------------------------------+
```

### 3.7 Modulo de Alertas (Celery Tasks)

```python
# Tasks agendadas (rodam diariamente via Celery Beat)

ALERTAS = [
    {
        'nome': 'prazo_faturamento',
        'regra': 'plano.prazo_faturamento - hoje <= 3 dias',
        'acao': 'Notifica financeiro: "Unimed: faturar ate dia 10"',
    },
    {
        'nome': 'prazo_contestacao_glosa',
        'regra': 'glosa.prazo_contestacao - hoje <= 5 dias',
        'acao': 'Notifica financeiro: "3 glosas Amil vencem dia 20"',
    },
    {
        'nome': 'carteirinha_vencendo',
        'regra': 'paciente.validade_carteirinha - hoje <= 15 dias',
        'acao': 'Notifica recepcao: "Carteirinha de Joao vence dia 20"',
    },
    {
        'nome': 'dia_pagamento_terapeuta',
        'regra': 'folha.data_pagamento - hoje <= 2 dias',
        'acao': 'Notifica financeiro: "5 terapeutas pra pagar dia 07"',
    },
]
```

**Canal de notificacao:** email + notificacao no sistema (sino no canto superior). Opcionalmente WhatsApp via API (Evolution API ou similar) pra Karine.

---

## 4. Modelo de Dados (ER simplificado)

```
┌──────────────┐     ┌──────────────┐     ┌──────────────────┐
│   Paciente   │────▶│  PlanoSaude  │◀────│ TabelaProcedim.  │
└──────┬───────┘     └──────┬───────┘     └────────┬─────────┘
       │                    │                      │
       │              ┌─────┘                      │
       ▼              ▼                            ▼
┌──────────────────────────────────┐    ┌──────────────────┐
│         Atendimento              │───▶│   Terapeuta      │
│  (paciente, terapeuta, plano,    │    └────────┬─────────┘
│   procedimento, data, status)    │             │
└──────────────┬───────────────────┘             │
               │                                 │
               ▼                                 ▼
┌──────────────────────┐            ┌────────────────────┐
│      GuiaTISS        │            │  FolhaPagamento    │
│  (XML, valor, status)│            │  (sessoes, bruto,  │
└──────────┬───────────┘            │   liquido, data)   │
           │                        └────────────────────┘
           ▼
┌──────────────────────┐
│      LoteTISS        │───▶ ┌──────────────┐
│  (plano, competencia,│     │    Glosa      │
│   valor_faturado,    │     │  (valor_glosa,│
│   valor_recebido)    │     │   motivo,     │
└──────────────────────┘     │   status)     │
                             └──────────────┘
┌──────────────────────┐
│    Lancamento        │
│  (tipo, categoria,   │
│   valor, data,       │
│   status)            │
└──────────────────────┘
```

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
GET    /api/pacientes/:id/validar          ← checa carteirinha + inadimplencia

# Atendimentos
GET    /api/atendimentos
POST   /api/atendimentos                   ← roda validacao automatica
GET    /api/atendimentos/hoje              ← agenda do dia
PUT    /api/atendimentos/:id/confirmar     ← recepcao confirma presenca
PUT    /api/atendimentos/:id/realizar      ← terapeuta marca como realizado

# Planos de Saude
GET    /api/planos
GET    /api/planos/:id/procedimentos       ← tabela de valores
GET    /api/planos/:id/faturamento/:comp   ← resumo do mes

# TISS
POST   /api/tiss/gerar-lote/:plano/:comp   ← gera XML do lote
GET    /api/tiss/lotes                      ← lista lotes
POST   /api/tiss/lotes/:id/importar-retorno ← importa XML de retorno

# Glosas
GET    /api/glosas
GET    /api/glosas/dashboard               ← resumo faturado vs recebido
PUT    /api/glosas/:id/contestar
PUT    /api/glosas/:id/aceitar

# Financeiro
GET    /api/financeiro/dashboard            ← entradas, saidas, lucro
GET    /api/financeiro/lancamentos
POST   /api/financeiro/lancamentos
GET    /api/financeiro/dre/:periodo         ← demonstrativo de resultado

# Folha de Pagamento
GET    /api/payroll/:competencia            ← folha do mes
POST   /api/payroll/:competencia/calcular   ← recalcula
PUT    /api/payroll/:id/confirmar           ← marca como conferida
PUT    /api/payroll/:id/pagar               ← marca como paga

# Terapeutas
GET    /api/terapeutas
GET    /api/terapeutas/:id/producao/:comp   ← producao do mes

# Relatorios
GET    /api/relatorios/por-terapeuta/:comp
GET    /api/relatorios/por-plano/:comp
GET    /api/relatorios/financeiro/:periodo
GET    /api/relatorios/inadimplentes
GET    /api/relatorios/export/:tipo/:formato ← pdf ou xlsx

# Alertas
GET    /api/alertas                         ← alertas pendentes do usuario
PUT    /api/alertas/:id/lida
```

---

## 6. Perfis de Acesso

| Perfil          | Acesso                                                          |
| --------------- | --------------------------------------------------------------- |
| **Admin (Karine)** | Tudo — dashboard, relatorios, configuracoes, usuarios         |
| **Financeiro**  | Lancamentos, folha, TISS, glosas, relatorios financeiros        |
| **Recepcao**    | Buscar paciente, validar, liberar/bloquear atendimento          |
| **Terapeuta**   | Ver propria agenda, marcar atendimento como realizado            |

---

## 7. Telas Principais

```
1. Login
2. Dashboard (admin) — resumo geral com graficos
3. Recepcao
   3.1 Buscar paciente + validar
   3.2 Agenda do dia
   3.3 Confirmar atendimento
4. Pacientes
   4.1 Lista / busca
   4.2 Cadastro / edicao
   4.3 Historico do paciente
5. Atendimentos
   5.1 Agenda (calendario)
   5.2 Registro de atendimento
6. Planos de Saude
   6.1 Lista de planos
   6.2 Tabela de procedimentos por plano
   6.3 Prazos e regras
7. TISS / Faturamento
   7.1 Lotes por competencia
   7.2 Gerar lote XML
   7.3 Importar retorno
8. Glosas
   8.1 Dashboard de glosas
   8.2 Detalhe por plano
   8.3 Contestar / aceitar
9. Financeiro
   9.1 Dashboard financeiro (entrada/saida/lucro)
   9.2 Lancamentos
   9.3 Contas a pagar / receber
10. Folha de Pagamento
    10.1 Folha do mes (agrupada por data pagamento)
    10.2 Detalhe por terapeuta
    10.3 Adiantamentos
11. Relatorios
    11.1 Por terapeuta
    11.2 Por plano
    11.3 Financeiro / DRE
    11.4 Inadimplentes
12. Configuracoes
    12.1 Usuarios e permissoes
    12.2 Categorias financeiras
    12.3 Dados da clinica
```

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
    [ Next.js App ]        [ Django API ]
    (porta 3000)           (porta 8000)
                                  │
                      ┌───────────┼───────────┐
                      │           │           │
               [ PostgreSQL ] [ Redis ]  [ Celery Worker ]
               (porta 5432)  (porta 6379)  (background tasks)
```

**Docker Compose com 5 servicos:**

```yaml
services:
  nginx:        # reverse proxy + SSL (Let's Encrypt)
  frontend:     # Next.js
  backend:      # Django + Gunicorn
  db:           # PostgreSQL 16
  redis:        # Redis 7 (cache + Celery broker)
  celery:       # Celery worker (alertas, relatorios, TISS)
  celery-beat:  # Agendador (tasks diarias)
```

**Custo estimado de hospedagem:**
- VPS com 4GB RAM, 2 vCPU, 80GB SSD: ~R$ 50-100/mes
- Dominio .com.br: ~R$ 40/ano
- SSL: gratis (Let's Encrypt)

---

## 9. Cronograma Sugerido (6 meses)

| Mes | Entregas                                                      |
| --- | ------------------------------------------------------------- |
| 1   | Cadastros base (pacientes, terapeutas, planos, procedimentos) |
|     | Auth + perfis de acesso                                       |
|     | Infra Docker + deploy inicial                                 |
| 2   | Modulo de atendimentos com validacao                          |
|     | Tela da recepcao (busca + verde/vermelho)                     |
|     | Agenda do dia                                                 |
| 3   | Modulo financeiro (lancamentos, categorias)                   |
|     | Dashboard financeiro (entrada/saida/lucro)                    |
|     | Contas a pagar e receber                                      |
| 4   | Folha de pagamento automatica                                 |
|     | Agrupamento por data de pagamento                             |
|     | Adiantamentos e descontos                                     |
| 5   | Modulo TISS (geracao de guias e lotes XML)                    |
|     | Importacao de retorno                                         |
|     | Controle de glosas                                            |
| 6   | Relatorios completos (PDF + Excel)                            |
|     | Sistema de alertas (Celery)                                   |
|     | Testes finais, ajustes, treinamento                           |

**Entrega incremental:** a cada mes a Karine ja pode usar o que foi entregue. No mes 2 a recepcao ja bloqueia inadimplente. No mes 3 o financeiro ja tem dashboard.

---

## 10. Decisoes Tecnicas Importantes

### Por que Django e nao Node.js?
- Lib `tiss` pra XML TISS e Python
- ORM do Django e mais produtivo pra CRUD pesado
- Admin do Django da um backoffice gratis pra configuracoes
- WeasyPrint (PDF) e openpyxl (Excel) sao libs Python maduras

### Por que Next.js e nao Django templates?
- Dashboard precisa ser interativo (graficos, filtros dinamicos)
- Karine quer ver no celular — precisa ser responsivo de verdade
- Separar front/back facilita manutencao futura

### Por que PostgreSQL?
- Views materializadas pra dashboards rapidos
- Suporte a JSON (util pra guardar XML parseado)
- Confiavel pra dados financeiros

### Por que nao SPA pura (React sem Next.js)?
- Next.js da SSR — dashboard carrega rapido no celular
- SEO nao importa aqui, mas o roteamento e DX sao melhores

---

## 11. Seguranca

- **HTTPS** obrigatorio (certificado Let's Encrypt)
- **JWT** com refresh token (access: 15min, refresh: 7 dias)
- **Senhas** com bcrypt (padrao Django)
- **CORS** restrito ao dominio do frontend
- **Rate limiting** na API (django-ratelimit)
- **Backup automatico** diario do PostgreSQL (pg_dump + cron para storage externo)
- **Dados sensiveis** (CPF, dados bancarios) criptografados em repouso
- **Audit log** — toda alteracao financeira registra quem, quando, o que mudou
