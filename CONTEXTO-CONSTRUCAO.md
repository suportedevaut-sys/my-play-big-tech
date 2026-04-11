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
- [ ] Fixtures: carregar tabela TUSS basica (data.sql ou CommandLineRunner)
- [ ] Testes

**Pronto quando:** cadastro de plano com tabela de procedimentos funciona, testes passam.

### 1.4 Auth e Permissoes
- [x] Entity `User` customizado:
  - email como username (login por email)
  - role: enum (ADMIN, FINANCEIRO, RECEPCAO, TERAPEUTA)
- [x] Spring Security com JWT (access 60min, refresh 7 dias)
- [x] CORS configurado
- [x] GlobalExceptionHandler para retornos limpos
- [ ] @PreAuthorize por role nos endpoints
- [ ] Testes: cada role so acessa o que pode

**Pronto quando:** login retorna JWT, permissoes bloqueiam acesso correto por role, testes passam.

### 1.5 Frontend — Telas de cadastro
- [x] Layout autenticado com sidebar
- [x] Tela Pacientes (lista, cadastro, edicao, vinculacao plano)
- [x] Tela Terapeutas (lista, cadastro, dados bancarios)
- [x] Tela Planos de Saude (lista, procedimentos editavel)
- [ ] Componentes reutilizaveis (DataTable, FormModal, StatusBadge, CPFInput, MoneyInput)

**Pronto quando:** cadastros funcionam end-to-end (frontend → API → banco).

---

## FASE 2 — Atendimentos + Recepcao (Mes 2)

### 2.1 Atendimentos
- [x] Entity `Atendimento` com status, validacao pre-atendimento
- [x] Service com validacao (inadimplente, carteirinha, autorizacao)
- [x] Controller: CRUD + endpoints confirmar, realizar, hoje
- [ ] Testes de validacao

**Pronto quando:** fluxo completo funciona — agendar, validar, bloquear/liberar, confirmar, realizar.

### 2.2 Caixa da Recepcao (pagamento particular)
- [ ] Quando atendimento for PARTICULAR, recepção cobra na hora
- [ ] Selecionar forma de pagamento (DINHEIRO, PIX, CARTAO_CREDITO, CARTAO_DEBITO, TRANSFERENCIA)
- [ ] Confirmar valor do procedimento
- [ ] Ao confirmar pagamento, lançamento ENTRADA cai automaticamente no financeiro com forma de pagamento
- [ ] Se for PLANO, não cobra na recepção — vai pro faturamento TISS

**Pronto quando:** recepção registra pagamento particular, lançamento aparece no financeiro com forma de pagamento correta.

### 2.3 Frontend — Tela da Recepcao
- [x] Pagina /recepcao (busca, card paciente, liberar/bloquear)
- [x] Pagina /recepcao/agenda (agenda do dia)
- [ ] Componente Caixa: formulario de pagamento dentro da tela de recepcao (aparece quando atendimento e particular)

### 2.4 Frontend — Tela do Terapeuta
- [x] Pagina /minha-agenda

---

## FASE 3 — Financeiro (Mes 3)

### 3.1 Financeiro
- [x] Entity `CategoriaLancamento` + `Lancamento`
- [ ] Adicionar campo `formaPagamento` no Lancamento: enum (DINHEIRO, PIX, CARTAO_CREDITO, CARTAO_DEBITO, PLANO, TRANSFERENCIA)
- [x] Service com dashboard (entradas, saidas, lucro)
- [x] Controller com CRUD + dashboard + marcar como pago
- [ ] Task agendada: pendente + vencido → atrasado (@Scheduled)
- [ ] Testes

### 3.2 Frontend — Dashboard Financeiro
- [x] Pagina /dashboard, /financeiro/lancamentos, /financeiro/contas

### 3.3 Lancamento automatico de particular
- [x] Atendimento particular → cria lancamento de entrada
- [ ] Inadimplencia automatica apos X dias

---

## FASE 4 — Folha de Pagamento (Mes 4)

### 4.1 Payroll
- [x] Entity `Adiantamento` + `FolhaPagamento`
- [x] Service com calculo (sessoes x valor, adiantamentos, data pagamento)
- [x] Controller: calcular, conferir, pagar
- [x] Pagar gera lancamento de saida automaticamente
- [ ] Testes

### 4.2 Frontend — Tela de Folha de Pagamento
- [x] Pagina /payroll (seletor competencia, tabela, acoes)
- [x] Pagina /payroll/adiantamentos

---

## FASE 5 — TISS e Glosas (Mes 5)

### 5.1 TISS
- [ ] Estudar spec TISS vigente
- [ ] Entity `GuiaTISS` + `LoteTISS`
- [ ] Service geracao XML com JAXB
- [ ] Endpoints: gerar lote, download XML, importar retorno
- [ ] Testes

### 5.2 Glosas
- [ ] Entity `Glosa`
- [ ] Service processar retorno do plano
- [ ] Endpoints: listar, dashboard, contestar, aceitar
- [ ] Testes

### 5.3 Frontend — Telas TISS e Glosas
- [ ] Pagina /faturamento
- [ ] Pagina /glosas

---

## FASE 6 — Relatorios + Alertas (Mes 6)

### 6.1 Relatorios
- [ ] Services de geracao (por terapeuta, por plano, financeiro, inadimplentes)
- [ ] PDF com iText, Excel com Apache POI
- [ ] Endpoints com formato (json, pdf, xlsx)

### 6.2 Alertas
- [ ] Entity `Alerta`
- [ ] @Scheduled tasks (prazo faturamento, glosa, carteirinha, pagamento)
- [ ] Endpoints: listar, marcar lida, contagem

### 6.3 Frontend — Relatorios e Alertas
- [ ] NotificationBell no header
- [ ] Pagina /relatorios

---

## FASE 7 — Polimento e Entrega

### 7.1 Testes finais
- [ ] Teste de fluxo completo end-to-end

### 7.2 Seed data
- [ ] CommandLineRunner com dados de exemplo

### 7.3 Deploy producao
- [ ] docker-compose.yml producao com Nginx + SSL
- [ ] CI basico (GitHub Actions)
- [ ] Backup automatico PostgreSQL

### 7.4 Treinamento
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
