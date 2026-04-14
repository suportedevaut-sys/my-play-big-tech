# CONTEXTO DE CONSTRUCAO — Sistema Clinica Karine

**Referencia:** ver `arquitetura-sistema-clinica.md` para detalhes de stack, modelos e endpoints.

> Este documento e o guia sequencial de construcao. Cada passo tem criterio de "pronto"
> para nao seguir em frente sem terminar o anterior. Marcar [x] conforme avanca.

---

## FASE 0 — Preparacao do Ambiente

### 0.1 Estrutura do projeto
- [x] Criar repositorio (monorepo)
- [x] Estrutura de pastas:

```
erp-karine/
├── backend/                     # Spring Boot project
│   ├── pom.xml
│   ├── Dockerfile
│   ├── src/main/java/com/clinicakarine/
│   │   ├── ClinicaKarineApplication.java
│   │   ├── config/              # Security, JWT, CORS, DataLoader
│   │   ├── core/                # User, Auth
│   │   ├── pacientes/           # Paciente, PacientePlano
│   │   ├── terapeutas/          # Terapeuta, DadosBancarios
│   │   ├── planos/              # PlanoSaude, TabelaProcedimento
│   │   ├── atendimentos/        # Atendimento, validacao pre-atendimento
│   │   ├── tiss/                # GuiaTISS, LoteTISS, geracao XML
│   │   ├── glosas/              # Glosa, importacao retorno, contestacao
│   │   ├── financeiro/          # Lancamento, CategoriaLancamento, dashboard
│   │   ├── payroll/             # FolhaPagamento, Adiantamento, calculo
│   │   ├── alertas/             # Alerta, @Scheduled tasks
│   │   └── relatorios/          # Geracao PDF/Excel
│   └── src/main/resources/
│       └── application.yml
├── frontend/                    # Next.js project
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   ├── lib/
│   │   └── hooks/
│   ├── package.json
│   └── Dockerfile
├── docker-compose.dev.yml
├── .env.example
├── Makefile
└── docs/
```

### 0.2 Docker Compose (dev)
- [x] Criar `docker-compose.dev.yml` com:
  - `db`: PostgreSQL 16, volume persistente, porta 5432
  - `redis`: Redis 7, porta 6379
  - `backend`: Spring Boot, porta 8000
  - `frontend`: Next.js com hot-reload, porta 3000
- [x] Criar `.env.example` com todas variaveis necessarias
- [x] Testar: `docker compose -f docker-compose.dev.yml up` sobe tudo sem erro

**Pronto quando:** `docker compose up` sobe os servicos, Spring Boot responde em localhost:8000, Next.js em localhost:3000, ambos conectam no PostgreSQL.

### 0.3 Spring Boot base
- [x] Criar projeto Spring Boot 3.4 com Maven (pom.xml)
- [x] Configurar application.yml com variaveis de ambiente
- [x] Dependencias: spring-boot-starter-web, data-jpa, validation, security, jjwt, postgresql, lombok
- [x] Configurar Spring Security + JWT (JwtService, JwtAuthFilter, SecurityConfig)
- [x] Criar User entity com role field (ADMIN, FINANCEIRO, RECEPCAO, TERAPEUTA)
- [x] DataLoader cria superuser na inicializacao
- [x] Hibernate ddl-auto=update cria tabelas automaticamente

**Pronto quando:** `./mvnw spring-boot:run` roda, login retorna JWT, superuser funciona.

### 0.4 Next.js base
- [x] `npx create-next-app@latest frontend --typescript --tailwind --app --src-dir`
- [x] Instalar shadcn/ui: `npx shadcn@latest init`
- [x] Configurar API client (`src/lib/api.ts`) apontando pro backend
- [x] Criar layout base com sidebar (esqueleto)
- [x] Configurar auth context (JWT token em cookie httpOnly)
- [x] Tela de login funcional conectando no backend

**Pronto quando:** usuario loga no frontend, token JWT e armazenado, requisicoes autenticadas funcionam.

---

## FASE 1 — Cadastros Base (Mes 1)

### 1.1 Pacientes
- [x] Entity `Paciente` (JPA):
  - nome, cpf (unico, validado), telefone, email
  - dataNascimento, endereco (opcional)
  - statusFinanceiro: enum (EM_DIA, INADIMPLENTE)
  - observacoes, ativo, createdAt, updatedAt
- [x] Entity `PacientePlano` (M2M com campos extras):
  - paciente (FK), planoSaude (FK)
  - numeroCarteirinha, validadeCarteirinha
  - planoPrincipal (bool)
- [x] DTOs: PacienteRequest, PacienteResponse, PacientePlanoRequest, PacientePlanoResponse
- [x] Repository com queries customizadas
- [x] Service com logica de negocio + validacao
- [x] Controller REST com CRUD + endpoint `validar`
- [x] Testes:
  - [x] Test entity: criacao, validacao CPF, unicidade (8 testes)
  - [x] Test API: CRUD, filtros, validacao (12 testes)

**Pronto quando:** CRUD de pacientes funciona via API, `GET /api/pacientes/1/validar` retorna status correto, testes passam.

### 1.2 Terapeutas
- [x] Entity `Terapeuta` (JPA):
  - user (OneToOne com User — pra login)
  - nome, cpf, registroConselho (CREFITO)
  - telefone, email, tipoContrato, valorPorSessao, dataPagamento
  - ativo, createdAt, updatedAt
- [x] Entity `DadosBancarios` (OneToOne):
  - banco, agencia, conta, tipoConta, pix
- [x] Entity `Especialidade` + M2M com Terapeuta (8 especialidades da clinica via DataLoader)
- [x] DTOs + Service + Controller CRUD
- [x] Testes (8 entity + 10 API = 18 testes)

**Pronto quando:** CRUD de terapeutas funciona, dados bancarios associados, testes passam.

### 1.3 Planos de Saude
- [x] Entity `PlanoSaude`:
  - nome, codigoOperadoraAns, tipo, prazoFaturamentoDia
  - prazoPagamentoDias, portalUrl, contato*, ativo
- [x] Entity `TabelaProcedimento`:
  - plano (FK), codigoTuss, descricao, valor, requerAutorizacao, ativo
- [x] DTOs + Service + Controller
  - Endpoint procedimentos por plano
- [x] Fixtures: carregar tabela TUSS basica via DataLoader (10 procedimentos para plano Particular)
- [x] Testes (8 entity + 12 API = 20 testes)

**Pronto quando:** cadastro de plano com tabela de procedimentos funciona, testes passam.

### 1.4 Auth e Permissoes
- [x] Entity `User` customizado:
  - email como username (login por email)
  - role: enum (ADMIN, FINANCEIRO, RECEPCAO, TERAPEUTA)
- [x] Spring Security com JWT (access 60min, refresh 7 dias)
- [x] CORS configurado
- [x] GlobalExceptionHandler para retornos limpos
- [x] @PreAuthorize por role nos endpoints (todos os 6 controllers)
- [x] Testes: cada role so acessa o que pode (27 testes de autorização)
- [x] GlobalExceptionHandler trata BadCredentialsException → 401

**Pronto quando:** login retorna JWT, permissoes bloqueiam acesso correto por role, testes passam.

### 1.5 Frontend — Telas de cadastro
- [x] Layout autenticado com sidebar
- [x] Tela Pacientes (lista, cadastro, edicao, vinculacao plano)
- [x] Tela Terapeutas (lista, cadastro, dados bancarios)
- [x] Tela Planos de Saude (lista, procedimentos editavel)
- [x] Componentes reutilizaveis (DataTable, FormModal, StatusBadge, CPFInput, MoneyInput)

**Pronto quando:** cadastros funcionam end-to-end (frontend → API → banco).

---

## FASE 2 — Atendimentos + Recepcao (Mes 2)

### 2.1 Atendimentos
- [x] Entity `Atendimento` com status, validacao pre-atendimento
- [x] Service com validacao (inadimplente, carteirinha, autorizacao)
- [x] Controller: CRUD + endpoints confirmar, realizar, hoje
- [x] Testes de validacao

**Pronto quando:** fluxo completo funciona — agendar, validar, bloquear/liberar, confirmar, realizar.

### 2.2 Caixa da Recepcao (pagamento particular)
- [x] Quando atendimento for PARTICULAR, recepção cobra na hora
- [x] Selecionar forma de pagamento (DINHEIRO, PIX, CARTAO_CREDITO, CARTAO_DEBITO, TRANSFERENCIA)
- [x] Confirmar valor do procedimento
- [x] Ao confirmar pagamento, lançamento ENTRADA cai automaticamente no financeiro com forma de pagamento
- [x] Se for PLANO, não cobra na recepção — vai pro faturamento TISS

**Pronto quando:** recepção registra pagamento particular, lançamento aparece no financeiro com forma de pagamento correta.

### 2.3 Frontend — Tela da Recepcao
- [x] Pagina /recepcao (busca, card paciente, liberar/bloquear)
- [x] Pagina /recepcao/agenda (agenda do dia)
- [x] Componente Caixa: formulario de pagamento dentro da tela de recepcao (aparece quando atendimento e particular)

### 2.4 Frontend — Tela do Terapeuta
- [x] Pagina /minha-agenda

---

## FASE 3 — Financeiro (Mes 3)

### 3.1 Financeiro
- [x] Entity `CategoriaLancamento` + `Lancamento`
- [x] Adicionar campo `formaPagamento` no Lancamento: enum (DINHEIRO, PIX, CARTAO_CREDITO, CARTAO_DEBITO, PLANO, TRANSFERENCIA)
- [x] Service com dashboard (entradas, saidas, lucro)
- [x] Controller com CRUD + dashboard + marcar como pago
- [x] Task agendada: pendente + vencido → atrasado (@Scheduled)
- [x] Testes

### 3.2 Frontend — Dashboard Financeiro
- [x] Pagina /dashboard, /financeiro/lancamentos, /financeiro/contas

### 3.3 Lancamento automatico de particular
- [x] Atendimento particular → cria lancamento de entrada
- [x] Inadimplencia automatica apos X dias

---

## FASE 4 — Folha de Pagamento (Mes 4)

### 4.1 Payroll
- [x] Entity `Adiantamento` + `FolhaPagamento`
- [x] Service com calculo (sessoes x valor, adiantamentos, data pagamento)
- [x] Controller: calcular, conferir, pagar
- [x] Pagar gera lancamento de saida automaticamente
- [x] Testes

### 4.2 Frontend — Tela de Folha de Pagamento
- [x] Pagina /payroll (seletor competencia, tabela, acoes)
- [x] Pagina /payroll/adiantamentos

---

## FASE 5 — TISS e Glosas (Mes 5)

### 5.1 TISS
- [x] Estudar spec TISS vigente
- [x] Entity `GuiaTISS` + `LoteTISS`
- [x] Entity `FaturamentoPlano` (controle de pagamento por competencia)
  - competencia, totalFaturado, totalPago, totalGlosado
  - dataEnvio, dataVencimento, dataPagamento
  - status: ENVIADO | PAGO_TOTAL | PAGO_PARCIAL | ATRASADO | INADIMPLENTE
- [x] Adicionar campos em `PlanoSaude`: dataInicioContrato, dataFimContrato, statusContrato (ATIVO | SUSPENSO | ENCERRADO)
- [x] Service geracao XML com JAXB
- [x] @Scheduled: detectar FaturamentoPlano atrasado → marcar ATRASADO → 2 meses consecutivos → suspender plano automaticamente
- [x] Validacao pre-atendimento: plano SUSPENSO bloqueia na recepcao (converter pra particular ou cancelar)
- [x] Endpoints: gerar lote, download XML, importar retorno, faturamentos por plano
- [x] Testes

### 5.2 Glosas
- [x] Entity `Glosa`
- [x] Service processar retorno do plano
- [x] Endpoints: listar, dashboard, contestar, aceitar
- [x] Testes

### 5.3 Frontend — Telas TISS e Glosas
- [x] Pagina /faturamento
- [x] Pagina /glosas

---

## FASE 6 — Relatorios + Alertas (Mes 6)

### 6.1 Relatorios
- [x] Services de geracao (por terapeuta, por plano, financeiro, inadimplentes)
- [x] PDF com iText, Excel com Apache POI
- [x] Endpoints com formato (json, pdf, xlsx)

### 6.2 Alertas
- [x] Entity `Alerta`
- [x] @Scheduled tasks (prazo faturamento, glosa, carteirinha, pagamento)
- [x] Endpoints: listar, marcar lida, contagem

### 6.3 Frontend — Relatorios e Alertas
- [x] NotificationBell no header
- [x] Pagina /relatorios

---

## FIXES PRE-PRODUCAO (entre Fase 6 e 7)

### Robustez para 50+ usuarios simultaneos
- [x] Optimistic Locking: `@Version` em Atendimento, Lancamento, Glosa, FaturamentoPlano + handler 409 CONFLICT
- [x] Queries filtradas: `RelatorioService` usa `findByDataVencimentoBetween()` e `findByPlanoIdAndDataEnvioBetween()` em vez de `findAll()` + filter em memoria
- [x] ShedLock: lock distribuido em todos os 8 `@Scheduled` methods (FinanceiroService, TissService, AlertaService) — impede execucao duplicada com multiplas instancias
- [x] 154 testes passando apos fixes

---

## FASE 7 — Prontuario Eletronico (Mes 7)

### 7.1 Modelos de Prontuario por Especialidade
- [x] Entity `ProntuarioModelo` (template por especialidade)
- [x] Entity `CampoModelo` (campos configuráveis: tipo TEXTO, NUMERO, CHECKBOX, TEXTAREA, SELECT, DATA, FOTO)
- [x] DataLoader com modelos pre-carregados para cada especialidade:
  - Fisioterapia: diagnostico, queixa, objetivos, condutas, escala de dor
  - Pilates: avaliacao postural, nivel, exercicios
  - Hidroterapia: diagnostico, objetivos aquaticos, temperatura, condutas
  - Nutricao: peso, altura, IMC, circunferencias, plano alimentar
  - Psicopedagogia: queixa, historico escolar, avaliacao cognitiva, plano intervencao
- [x] DTOs + Service + Controller (CRUD modelos)

**Pronto quando:** modelos de prontuario carregados por especialidade, admin pode customizar campos.

### 7.2 Prontuario do Paciente
- [x] Entity `Prontuario` (paciente + terapeuta + especialidade)
  - avaliacaoInicial (JSON), status (ABERTO, ALTA, ENCERRADO)
- [x] Entity `Evolucao` (registro por sessao/atendimento)
  - descricao (texto livre), dadosEspecificos (JSON com campos do modelo)
- [x] Service com regras:
  - Abrir prontuario vinculando ao modelo da especialidade
  - Registrar evolucao (pode vincular a um atendimento)
  - Fechar prontuario (alta/encerramento)
- [x] Controller REST (endpoints prontuarios + evolucoes)
- [x] Testes (20 testes: 5 modelos, 10 prontuarios, 4 evolucoes, 1 seguranca)

**Pronto quando:** terapeuta abre prontuario do paciente na especialidade, registra evolucoes por sessao, dados salvos como JSON flexivel.

### 7.3 Frontend — Telas de Prontuario
- [x] Pagina /prontuarios (lista por paciente)
- [x] Formulario dinamico que renderiza campos do modelo da especialidade
- [x] Timeline de evolucoes (historico visual)
- [x] Terapeuta registra evolucao apos marcar atendimento como realizado

**Pronto quando:** terapeuta ve prontuario do paciente, preenche avaliacao com campos da especialidade, registra evolucoes por sessao.

---

## FASE 8 — Polimento e Entrega

### 8.1 Design System — Identidade Visual Acqua
- [x] Redesign completo do sistema com identidade visual Acqua Desenvolver
- [x] Cores primarias: #126B93 (Acqua Blue), #0e9aa7 (Teal), #578860 (Green)
- [x] Tela de login redesenhada — estilo VITALIS design system com branding Acqua
- [x] Sidebar com icone HeartPulse, active states em teal, labels uppercase
- [x] Navbar com glass effect (backdrop-blur), busca estilizada, notificacoes com gradiente
- [x] StatusBadge customizado com dots coloridos por variante (success, danger, warning, info, neutral)
- [x] Layout autenticado com bg-slate-50/50, spinner em Acqua Blue
- [x] CSS variables atualizadas: primary, sidebar, accents, charts

### 8.2 Dashboard
- [x] Dashboard completo com dados reais do backend
- [x] 4 KPI cards: Receita, Despesas, Saldo, Inadimplentes
- [x] 6 botoes de atalho rapido
- [x] Graficos: AreaChart Receita x Despesa (6 meses), PieChart Despesas por Categoria, BarChart Atendimentos do mes

### 8.3 Separacao Agenda vs Recepcao
- [x] Agenda (/recepcao/agenda): somente visualizacao + agendamento de consultas
  - Calendario com dots vermelhos nos dias com consulta
  - Lista de consultas do dia selecionado (view-only, sem botoes de acao)
  - Dialog para agendar nova consulta
- [x] Recepcao (/recepcao): painel operacional do dia com fluxo completo
  - Cards de resumo: Aguardando, Confirmados, Realizados, Total
  - AGENDADO → botao Confirmar
  - CONFIRMADO → botao Realizar (verde)
  - REALIZADO → botao Cobrar (somente particulares, abre dialog de pagamento)
  - CANCELADO → somente visualizacao

### 8.4 Deploy Producao
- [x] docker-compose.prod.yml com PostgreSQL 16, Redis 7, Backend, Frontend
- [x] VPS: 147.93.185.60 — Ubuntu 22.04
- [x] Dominio: clinica.logoschat.com.br
- [x] Nginx reverse proxy: /api/ → backend:8000, / → frontend:3002
- [x] SSL via Let's Encrypt (Certbot)
- [x] Frontend em modo standalone (Next.js output: "standalone")
- [x] Porta 3002 para nao conflitar com LogosChat (porta 3000/3001)
- [ ] CI basico (GitHub Actions)
- [ ] Backup automatico PostgreSQL

---

## FASE 9 — Modulo de RH (Separacao Terapeuta vs Colaborador)

### 9.1 Refatorar: mover dados de contrato/pagamento de Terapeuta para Colaborador
- [x] Entity `Colaborador`:
  - terapeuta (FK, OneToOne)
  - tipoContrato (PJ | CLT | AUTONOMO)
  - valorPorSessao, cargaHorariaSemanal (opcional)
  - dataAdmissao, dataDemissao (null = ativo)
  - dataPagamento (ULTIMO_DIA_UTIL | DIA_5 | DIA_7 | DIA_15)
  - status (ATIVO | INATIVO | FERIAS | AFASTADO)
  - observacoes
- [x] Entity `DadosBancarios` migrado de Terapeuta → Colaborador (rh_dados_bancarios)
- [x] Entity `HistoricoSalarial`:
  - colaborador (FK), valorAnterior, valorNovo, dataAlteracao, motivo
- [x] Remover de `Terapeuta`: tipoContrato, valorPorSessao, dataPagamento, dadosBancarios
- [x] DTOs: ColaboradorRequest, ColaboradorResponse, HistoricoSalarialResponse
- [x] Service com regras de admissao/demissao/reativacao + historico salarial automatico
- [x] Controller REST: CRUD + demitir + reativar + historico
- [x] RelatorioService adaptado para buscar valorPorSessao do Colaborador

**Pronto quando:** Terapeuta tem apenas dados profissionais, Colaborador tem vinculo contratual, admissao e demissao funcionam via API.

### 9.2 Adaptar Payroll para usar Colaborador
- [x] FolhaPagamento: FK terapeuta → FK colaborador
- [x] Adiantamento: FK terapeuta → FK colaborador
- [x] PayrollService: calcular folha a partir de Colaborador (valor, dataPagamento)
- [x] Apenas colaboradores com status ATIVO entram no calculo
- [x] Testes adaptados — 172 testes passando

**Pronto quando:** folha de pagamento calcula a partir do Colaborador, nao mais do Terapeuta.

### 9.3 Frontend — Tela de RH
- [ ] Pagina /rh/colaboradores (lista com status, tipo contrato, valor)
- [ ] Dialog de Admissao (selecionar terapeuta, preencher contrato, banco)
- [ ] Dialog de Demissao (data, motivo)
- [ ] Historico salarial na ficha do colaborador
- [ ] Remover campos de contrato/valor/banco da tela de Terapeutas
- [ ] Adaptar tela de Payroll para exibir dados do Colaborador

**Pronto quando:** RH admite/demite pela tela propria, terapeutas tem so dados profissionais, folha funciona end-to-end.

---

### 8.5 Testes finais
- [ ] Teste de fluxo completo end-to-end

### 8.6 Seed data
- [ ] CommandLineRunner com dados de exemplo

### 8.7 Treinamento
- [ ] Videos curtos de cada fluxo
- [ ] FAQ

---

## REGRAS GERAIS DE CONSTRUCAO

### Padrao de codigo backend (Java/Spring Boot)
- Cada modulo segue: `model/`, `repository/`, `dto/`, `service/`, `controller/`
- Logica de negocio em `service/` — controllers so orquestram
- DTOs separados para request (validacao) e response (saida)
- Testes em `src/test/java/` com @SpringBootTest ou @WebMvcTest
- Nao colocar logica de negocio em entities

### Padrao de codigo frontend
- Paginas em `src/app/(auth)/` (rotas autenticadas) e `src/app/(public)/` (login)
- Componentes de UI em `src/components/ui/` (shadcn)
- Componentes de dominio em `src/components/`
- API calls em `src/lib/api/` organizadas por dominio
- Types em `src/lib/types/`
- Usar React Query (TanStack Query) pra cache e mutations
- Formularios com React Hook Form + Zod validation

### Ordem de trabalho em cada feature
1. Entity JPA + Hibernate gera tabela
2. Repository (Spring Data JPA)
3. DTOs (request + response)
4. Service (logica de negocio)
5. Controller REST
6. Testes backend
7. Types no frontend
8. API client no frontend
9. Componentes + pagina
10. Testar manualmente end-to-end

### O que NAO fazer
- Nao otimizar antes de ter o fluxo funcionando
- Nao criar abstracoes pra coisas usadas uma vez
- Nao adicionar features que a Karine nao pediu
- Nao pular testes das regras de negocio criticas
- Nao guardar segredos no repositorio (usar .env / application.yml com env vars)
- Nao fazer deploy sem backup automatico configurado
