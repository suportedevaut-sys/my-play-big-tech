# CONTEXTO DE CONSTRUCAO — Sistema Clinica Karine

**Referencia:** ver `arquitetura-sistema-clinica.md` para detalhes de stack, modelos e endpoints.

> Este documento e o guia sequencial de construcao. Cada passo tem criterio de "pronto"
> para nao seguir em frente sem terminar o anterior. Marcar [x] conforme avanca.

---

## FASE 0 — Preparacao do Ambiente

### 0.1 Estrutura do projeto
- [ ] Criar repositorio `clinica-karine` (monorepo)
- [ ] Estrutura de pastas:

```
clinica-karine/
├── backend/                 # Django project
│   ├── config/              # settings, urls, wsgi, celery
│   ├── apps/
│   │   ├── core/            # User customizado, utils, base models
│   │   ├── pacientes/       # Paciente, PacientePlano
│   │   ├── terapeutas/      # Terapeuta, Especialidade, DadosBancarios
│   │   ├── planos/          # PlanoSaude, TabelaProcedimento
│   │   ├── atendimentos/    # Atendimento, validacao pre-atendimento
│   │   ├── tiss/            # GuiaTISS, LoteTISS, geracao XML
│   │   ├── glosas/          # Glosa, importacao retorno, contestacao
│   │   ├── financeiro/      # Lancamento, CategoriaLancamento, dashboard
│   │   ├── payroll/         # FolhaPagamento, Adiantamento, calculo
│   │   ├── alertas/         # Alerta, Celery tasks agendadas
│   │   └── relatorios/      # Geracao PDF/Excel, views de relatorio
│   ├── requirements/
│   │   ├── base.txt
│   │   ├── dev.txt
│   │   └── prod.txt
│   ├── manage.py
│   └── Dockerfile
├── frontend/                # Next.js project
│   ├── src/
│   │   ├── app/             # App Router (pages)
│   │   ├── components/      # Componentes reutilizaveis
│   │   ├── lib/             # API client, utils, types
│   │   └── hooks/           # Custom hooks
│   ├── package.json
│   └── Dockerfile
├── docker-compose.yml
├── docker-compose.dev.yml
├── .env.example
├── Makefile                 # Atalhos: make up, make migrate, make test
└── docs/
    ├── arquitetura-sistema-clinica.md
    └── CONTEXTO-CONSTRUCAO.md
```

### 0.2 Docker Compose (dev)
- [ ] Criar `docker-compose.dev.yml` com:
  - `db`: PostgreSQL 16, volume persistente, porta 5432
  - `redis`: Redis 7, porta 6379
  - `backend`: Django com hot-reload, porta 8000
  - `frontend`: Next.js com hot-reload, porta 3000
  - `celery`: worker apontando pro mesmo codigo do backend
  - `celery-beat`: agendador
- [ ] Criar `.env.example` com todas variaveis necessarias
- [ ] Testar: `docker compose -f docker-compose.dev.yml up` sobe tudo sem erro

**Pronto quando:** `docker compose up` sobe os 6 servicos, Django responde em localhost:8000, Next.js em localhost:3000, ambos conectam no PostgreSQL.

### 0.3 Django base
- [ ] `django-admin startproject config backend/`
- [ ] Configurar settings com django-environ (ler .env)
- [ ] Settings separados: `base.py`, `dev.py`, `prod.py`
- [ ] Instalar dependencias base:
  ```
  django==5.1
  djangorestframework
  djangorestframework-simplejwt
  django-cors-headers
  django-filter
  django-environ
  psycopg[binary]
  celery[redis]
  django-celery-beat
  ```
- [ ] Configurar Celery (`config/celery.py`)
- [ ] Criar User customizado em `apps/core/` (AbstractUser + role field)
- [ ] Rodar `makemigrations` + `migrate` sem erro
- [ ] Criar superuser de teste

**Pronto quando:** `python manage.py runserver` roda, admin acessivel em `/admin/`, superuser loga.

### 0.4 Next.js base
- [ ] `npx create-next-app@latest frontend --typescript --tailwind --app --src-dir`
- [ ] Instalar shadcn/ui: `npx shadcn@latest init`
- [ ] Configurar API client (`src/lib/api.ts`) apontando pro backend
- [ ] Criar layout base com sidebar (esqueleto)
- [ ] Configurar auth context (JWT token em cookie httpOnly)
- [ ] Tela de login funcional conectando no backend

**Pronto quando:** usuario loga no frontend, token JWT e armazenado, requisicoes autenticadas funcionam.

---

## FASE 1 — Cadastros Base (Mes 1)

### 1.1 App `pacientes`
- [ ] Model `Paciente`:
  - nome, cpf (unico, validado), telefone, email
  - data_nascimento
  - endereco (opcional)
  - status_financeiro: choices (em_dia, inadimplente)
  - observacoes
  - ativo (bool)
  - created_at, updated_at
- [ ] Model `PacientePlano` (M2M com campos extras):
  - paciente (FK)
  - plano_saude (FK)
  - numero_carteirinha
  - validade_carteirinha (date)
  - plano_principal (bool) — um paciente pode ter mais de um plano
- [ ] Serializers: PacienteSerializer, PacienteListSerializer (resumido), PacientePlanoSerializer
- [ ] ViewSet com:
  - CRUD completo
  - Filtros: nome, cpf, status_financeiro, plano
  - Busca por nome (search)
  - Action `validar` — retorna status de carteirinha + inadimplencia
- [ ] Testes:
  - [ ] Test model: criacao, validacao CPF, unicidade
  - [ ] Test API: CRUD, filtros, validacao
- [ ] Admin: registrar com list_display, search, filters

**Pronto quando:** CRUD de pacientes funciona via API, teste `GET /api/pacientes/1/validar/` retorna status correto, testes passam.

### 1.2 App `terapeutas`
- [ ] Model `Terapeuta`:
  - user (OneToOne com User — pra login)
  - nome, cpf, registro_conselho (CREFITO)
  - telefone, email
  - tipo_contrato: choices (pj, clt, autonomo)
  - valor_por_sessao (DecimalField)
  - data_pagamento: choices (ultimo_dia_util, dia_5, dia_7, dia_15)
  - ativo (bool)
- [ ] Model `DadosBancarios`:
  - terapeuta (OneToOne)
  - banco, agencia, conta, tipo_conta, pix
- [ ] Model `TerapeutaEspecialidade` (ou M2M simples)
- [ ] Serializers + ViewSet CRUD
- [ ] Testes + Admin

**Pronto quando:** CRUD de terapeutas funciona, dados bancarios associados, testes passam.

### 1.3 App `planos`
- [ ] Model `PlanoSaude`:
  - nome, codigo_operadora_ans
  - tipo: choices (cooperativa, seguradora, autogestao, filantropia)
  - prazo_faturamento_dia (IntegerField — dia do mes limite, ex: 10)
  - prazo_pagamento_dias (IntegerField — dias apos envio, ex: 30)
  - portal_url (URLField, opcional)
  - contato_nome, contato_telefone, contato_email
  - ativo (bool)
- [ ] Model `TabelaProcedimento`:
  - plano (FK)
  - codigo_tuss (CharField, ex: "50000470")
  - descricao (ex: "Sessao de fisioterapia")
  - valor (DecimalField — quanto o plano paga)
  - requer_autorizacao (bool)
  - ativo (bool)
- [ ] Serializers + ViewSet
  - PlanoSaude ViewSet com nested TabelaProcedimento
  - Filtro de procedimentos por plano
- [ ] Fixtures: carregar tabela TUSS basica (codigos mais usados em fisioterapia)
- [ ] Testes + Admin

**Pronto quando:** cadastro de plano com tabela de procedimentos funciona, fixture TUSS carregada, testes passam.

### 1.4 App `core` — Auth e Permissoes
- [ ] Model `User` customizado:
  - email como username (login por email)
  - role: choices (admin, financeiro, recepcao, terapeuta)
  - clinica_nome (pra futuro multi-tenant, por ora fixo)
- [ ] Permissions por role:
  - admin: tudo
  - financeiro: financeiro, payroll, tiss, glosas, relatorios
  - recepcao: pacientes (leitura), atendimentos, validacao
  - terapeuta: propria agenda, marcar realizado
- [ ] JWT config (SimpleJWT): access 60min, refresh 7 dias
- [ ] Middleware de permissao por role
- [ ] Testes: cada role so acessa o que pode

**Pronto quando:** login retorna JWT, permissoes bloqueiam acesso correto por role, testes passam.

### 1.5 Frontend — Telas de cadastro
- [ ] Layout autenticado com sidebar:
  - Links variam por role do usuario logado
  - Header com nome do usuario + sino de alertas (vazio por ora)
- [ ] Tela Pacientes:
  - Lista com busca, filtro por status
  - Modal/pagina de cadastro + edicao
  - Vinculacao paciente-plano com carteirinha
- [ ] Tela Terapeutas:
  - Lista, cadastro, edicao
  - Dados bancarios
- [ ] Tela Planos de Saude:
  - Lista de planos
  - Tabela de procedimentos editavel inline
- [ ] Componentes reutilizaveis criados nesta fase:
  - DataTable (com busca, filtro, paginacao)
  - FormModal
  - StatusBadge (em_dia/inadimplente)
  - CPFInput (com mascara e validacao)
  - MoneyInput (formato R$ brasileiro)

**Pronto quando:** cadastros funcionam end-to-end (frontend → API → banco), dados aparecem nas listas, filtros funcionam.

---

## FASE 2 — Atendimentos + Recepcao (Mes 2)

### 2.1 App `atendimentos`
- [ ] Model `Atendimento`:
  - paciente (FK)
  - paciente_plano (FK → PacientePlano) — qual plano esta usando neste atendimento
  - terapeuta (FK)
  - procedimento (FK → TabelaProcedimento)
  - data_hora (DateTimeField)
  - status: choices (agendado, confirmado, realizado, cancelado, bloqueado)
  - observacoes
  - created_by (FK → User, quem agendou)
- [ ] Validacao pre-atendimento (service layer, nao no model):
  ```python
  # apps/atendimentos/services.py
  def validar_pre_atendimento(paciente, paciente_plano, procedimento):
      """Retorna dict com {liberado: bool, alertas: list, bloqueios: list}"""
      # 1. Checar status_financeiro do paciente
      # 2. Checar validade_carteirinha do paciente_plano
      # 3. Checar se procedimento requer autorizacao
      # Bloqueio = impede atendimento
      # Alerta = avisa mas permite (ex: carteirinha vence em 15 dias)
  ```
- [ ] Endpoint `POST /api/atendimentos/` roda validacao automaticamente
  - Se tem bloqueio: retorna 400 com lista de bloqueios
  - Se tem alerta: retorna 201 com warnings no response
- [ ] Endpoint `GET /api/atendimentos/hoje/` — agenda do dia
  - Filtro por terapeuta (opcional)
  - Ordena por hora
- [ ] Endpoint `PUT /api/atendimentos/:id/confirmar/` — recepcao confirma chegada
- [ ] Endpoint `PUT /api/atendimentos/:id/realizar/` — terapeuta marca como feito
- [ ] Testes:
  - [ ] Paciente em dia → atendimento criado
  - [ ] Paciente inadimplente → 400, atendimento bloqueado
  - [ ] Carteirinha vencida → alerta
  - [ ] Procedimento sem autorizacao → alerta
  - [ ] Confirmar e realizar mudam status corretamente

**Pronto quando:** fluxo completo funciona — agendar, validar, bloquear/liberar, confirmar, realizar. Testes cobrem todos os cenarios de validacao.

### 2.2 Frontend — Tela da Recepcao
- [ ] Pagina `/recepcao` (acesso: role recepcao + admin):
  - Campo de busca grande no topo (busca por nome ou CPF)
  - Ao buscar, mostra card do paciente com:
    - Nome, plano, carteirinha, validade
    - Status financeiro (badge verde/vermelho)
    - Se inadimplente: valor da divida, meses em atraso
  - Botao "Liberar Atendimento" (abre modal pra selecionar terapeuta + procedimento + horario)
  - Se bloqueado: botao desabilitado, mensagem clara do motivo
  - Botao "Regularizar" → abre tela de lancamento financeiro pra quitar
- [ ] Pagina `/recepcao/agenda` — agenda do dia:
  - Lista de atendimentos do dia, ordenados por hora
  - Coluna: hora, paciente, terapeuta, procedimento, status
  - Botao "Confirmar chegada" em cada linha
  - Cores: agendado (cinza), confirmado (azul), realizado (verde), bloqueado (vermelho)

**Pronto quando:** recepcao consegue buscar paciente, ver status, liberar ou bloquear atendimento, ver agenda do dia, confirmar chegada. Fluxo testado manualmente end-to-end.

### 2.3 Frontend — Tela do Terapeuta
- [ ] Pagina `/minha-agenda` (acesso: role terapeuta):
  - Lista de atendimentos do dia do terapeuta logado
  - Botao "Marcar como realizado" em cada atendimento confirmado
  - Historico de atendimentos do mes (contador)

**Pronto quando:** terapeuta ve sua agenda, marca como realizado, contador do mes funciona.

---

## FASE 3 — Financeiro (Mes 3)

### 3.1 App `financeiro`
- [ ] Model `CategoriaLancamento`:
  - nome, tipo (entrada/saida), cor (hex), icone (opcional)
  - Fixture com categorias padrao:
    - Entradas: plano_saude, particular_dinheiro, particular_cartao, particular_pix, outros
    - Saidas: salario_terapeuta, aluguel, agua_luz, internet, material, fornecedor, imposto, outros
- [ ] Model `Lancamento`:
  - tipo: choices (entrada, saida)
  - categoria (FK → CategoriaLancamento)
  - descricao
  - valor (DecimalField, max_digits=10, decimal_places=2)
  - data_vencimento (date)
  - data_pagamento (date, null — preenchido quando pago)
  - plano_saude (FK, null — pra entradas de plano)
  - terapeuta (FK, null — pra saidas de salario)
  - paciente (FK, null — pra entradas de particular)
  - comprovante (FileField, null)
  - status: choices (pendente, pago, atrasado, cancelado)
  - created_by (FK → User)
  - created_at, updated_at
- [ ] Manager customizado:
  ```python
  class LancamentoManager(models.Manager):
      def entradas_periodo(self, inicio, fim):
          return self.filter(tipo='entrada', data_pagamento__range=[inicio, fim], status='pago')

      def saidas_periodo(self, inicio, fim):
          return self.filter(tipo='saida', data_pagamento__range=[inicio, fim], status='pago')

      def dashboard(self, mes, ano):
          # retorna: total_entradas, total_saidas, lucro, por_categoria
  ```
- [ ] Signal: quando data_vencimento < hoje e status == pendente → mudar pra atrasado (via Celery task diaria)
- [ ] ViewSet com filtros: tipo, categoria, periodo, plano, terapeuta, status
- [ ] Endpoint `GET /api/financeiro/dashboard/` — retorna resumo do mes
- [ ] Testes

**Pronto quando:** CRUD de lancamentos funciona, dashboard retorna totais corretos, filtros funcionam, testes passam.

### 3.2 Frontend — Dashboard Financeiro
- [ ] Pagina `/dashboard` (acesso: admin):
  - Cards no topo: Entradas | Saidas | Lucro | Inadimplentes
  - Grafico de barras: entradas vs saidas (ultimos 6 meses)
  - Grafico de pizza: entradas por categoria
  - Lista: proximos vencimentos (contas a pagar)
  - Lista: glosas pendentes (vazio por ora, preenchido na fase 5)
  - Lista: alertas (vazio por ora, preenchido na fase 6)
  - Filtro de periodo (mes/ano)
- [ ] Pagina `/financeiro/lancamentos`:
  - DataTable com todos lancamentos
  - Filtros: tipo, categoria, periodo, status
  - Botao "Novo lancamento" → modal
  - Botao "Marcar como pago" em lancamentos pendentes
  - Total no rodape da tabela
- [ ] Pagina `/financeiro/contas`:
  - Tab "A pagar" / "A receber"
  - Ordenado por data de vencimento
  - Destaque vermelho pra atrasados

**Pronto quando:** Karine abre o dashboard no celular e ve entradas, saidas, lucro do mes. Financeiro consegue lancar entradas/saidas e marcar como pago.

### 3.3 Lancamento automatico de particular
- [ ] Quando paciente particular (sem plano) faz atendimento:
  - Sistema cria Lancamento de entrada automaticamente (status: pendente)
  - Recepcao marca como pago quando paciente paga (dinheiro/cartao/pix)
- [ ] Se lancamento fica pendente por X dias → paciente vira inadimplente automaticamente
- [ ] Configurar X dias nas configuracoes da clinica (padrao: 30)

**Pronto quando:** atendimento particular gera lancamento, nao pagar em X dias muda status do paciente pra inadimplente.

---

## FASE 4 — Folha de Pagamento (Mes 4)

### 4.1 App `payroll`
- [ ] Model `Adiantamento`:
  - terapeuta (FK)
  - valor (Decimal)
  - data
  - competencia (mes/ano a que se refere)
  - observacao
- [ ] Model `FolhaPagamento`:
  - terapeuta (FK)
  - competencia (CharField, "2026-03")
  - total_atendimentos (int)
  - valor_por_sessao (Decimal — snapshot do valor na data do calculo)
  - valor_bruto (Decimal)
  - total_adiantamentos (Decimal)
  - outros_descontos (Decimal)
  - valor_liquido (Decimal)
  - data_pagamento (Date — calculada pela regra do terapeuta)
  - status: choices (calculada, conferida, paga)
  - atendimentos (M2M → Atendimento, read-only, quais atendimentos geraram)
  - calculado_em (datetime)
  - conferido_por (FK → User, null)
  - pago_em (datetime, null)
- [ ] Service `calcular_folha_mensal(competencia)`:
  ```python
  def calcular_folha_mensal(competencia):
      """
      Calcula folha de todos terapeutas ativos para a competencia.
      1. Busca atendimentos realizados no mes
      2. Agrupa por terapeuta
      3. Calcula bruto = qtd * valor_sessao
      4. Subtrai adiantamentos da competencia
      5. Calcula data_pagamento pela regra do terapeuta
      6. Cria/atualiza FolhaPagamento
      """
  ```
- [ ] Funcao `calcular_data_pagamento(regra, competencia)`:
  ```python
  def calcular_data_pagamento(regra, ano, mes):
      """
      regra: 'ultimo_dia_util' | 'dia_5' | 'dia_7' | 'dia_15'
      Retorna a data exata considerando fins de semana e feriados.
      Usar lib 'workalendar' para feriados brasileiros.
      """
  ```
- [ ] Endpoints:
  - `GET /api/payroll/2026-03/` — folha do mes, agrupada por data_pagamento
  - `POST /api/payroll/2026-03/calcular/` — recalcula
  - `PUT /api/payroll/:id/conferir/` — financeiro confere
  - `PUT /api/payroll/:id/pagar/` — marca como pago + cria Lancamento de saida automaticamente
- [ ] Quando marca como "paga" → criar Lancamento de saida no modulo financeiro automaticamente
- [ ] Testes:
  - [ ] Calculo correto com adiantamentos
  - [ ] Datas de pagamento calculadas corretamente para cada regra
  - [ ] Ultimo dia util considera feriados
  - [ ] Marcar paga gera lancamento financeiro

**Pronto quando:** `POST calcular` gera folha de todos terapeutas, agrupada por data, valores conferem. Marcar como paga gera lancamento de saida. Testes passam.

### 4.2 Frontend — Tela de Folha de Pagamento
- [ ] Pagina `/payroll`:
  - Seletor de competencia (mes/ano)
  - Botao "Calcular folha"
  - Tabela agrupada por data de pagamento:
    - Grupo: "Ultimo dia util (31/03/2026)"
      - Terapeuta | Sessoes | Bruto | Adiant. | Liquido | Status | Acoes
    - Grupo: "5o dia util (07/04/2026)"
      - ...
  - Botoes: Conferir (individual ou em massa), Marcar como pago
  - Totais por grupo e geral
- [ ] Pagina `/payroll/adiantamentos`:
  - Registrar adiantamento: terapeuta, valor, competencia
  - Lista de adiantamentos do mes
- [ ] Detalhe por terapeuta:
  - Lista de todos atendimentos que geraram aquela folha
  - Terapeuta pode contestar (abrir observacao)

**Pronto quando:** financeiro calcula folha, confere, marca como paga. Valores estao corretos. Adiantamentos sao descontados.

---

## FASE 5 — TISS e Glosas (Mes 5)

### 5.1 App `tiss`
- [ ] Estudar especificacao TISS vigente (versao 4.x):
  - Esquema XML da guia SP/SADT (mais usada em fisio)
  - Esquema XML do lote de guias
  - Esquema XML do protocolo de retorno
- [ ] Model `GuiaTISS`:
  - atendimento (OneToOne)
  - tipo_guia: choices (consulta, sp_sadt)
  - numero_guia (CharField — sequencial por plano)
  - registro_ans_operadora
  - dados_beneficiario (snapshot: nome, carteirinha, validade)
  - dados_executante (snapshot: CNES clinica, nome terapeuta, conselho)
  - codigo_tuss
  - valor_procedimento
  - valor_cobrado
  - data_realizacao
  - xml_guia (TextField — XML individual gerado)
  - status: choices (gerada, em_lote, enviada, paga, glosada, contestada)
  - lote (FK → LoteTISS, null)
- [ ] Model `LoteTISS`:
  - plano_saude (FK)
  - competencia (CharField "2026-03")
  - numero_lote (sequencial)
  - data_geracao, data_envio
  - prazo_limite (Date — calculado: plano.prazo_faturamento_dia do mes seguinte)
  - quantidade_guias (int)
  - valor_total (Decimal)
  - valor_recebido (Decimal, null — preenchido apos retorno)
  - arquivo_xml (FileField)
  - arquivo_retorno (FileField, null)
  - status: choices (rascunho, gerado, enviado, processado, pago_parcial, pago_total)
  - observacoes
- [ ] Service `gerar_guia_tiss(atendimento)`:
  - Chamado automaticamente quando atendimento muda pra "realizado"
  - Gera XML da guia individual no padrao TISS
  - Usar `lxml` pra construir o XML (nao string concatenation)
- [ ] Service `gerar_lote_tiss(plano, competencia)`:
  - Busca todas guias do plano/competencia com status "gerada"
  - Monta XML do lote (envelope + guias)
  - Salva arquivo XML no FileField
  - Retorna LoteTISS com status "gerado"
- [ ] Endpoint `POST /api/tiss/gerar-lote/` — body: {plano_id, competencia}
- [ ] Endpoint `GET /api/tiss/lotes/` — lista lotes com filtros
- [ ] Endpoint `GET /api/tiss/lotes/:id/download-xml/` — download do XML
- [ ] Endpoint `POST /api/tiss/lotes/:id/importar-retorno/` — upload XML de retorno
- [ ] Testes:
  - [ ] Guia gerada tem XML valido contra schema TISS
  - [ ] Lote agrupa guias corretamente
  - [ ] Numeros sequenciais nao repetem

**Pronto quando:** atendimento realizado → guia TISS gerada automaticamente → lote gerado com XML valido → financeiro faz download do XML pra enviar ao plano. Testes passam.

### 5.2 App `glosas`
- [ ] Model `Glosa`:
  - lote (FK → LoteTISS)
  - guia (FK → GuiaTISS)
  - valor_faturado (Decimal)
  - valor_pago (Decimal)
  - valor_glosado (Decimal — property: faturado - pago)
  - codigo_glosa (CharField — codigo padrao ANS)
  - motivo (TextField)
  - status: choices (pendente, contestada, aceita, recuperada)
  - prazo_contestacao (Date)
  - data_contestacao (Date, null)
  - justificativa_contestacao (TextField, null)
  - observacoes
- [ ] Service `processar_retorno_plano(lote, arquivo_xml)`:
  - Parseia XML de retorno do plano
  - Compara cada guia: valor cobrado vs valor pago
  - Se diferente → cria Glosa
  - Atualiza LoteTISS com valor_recebido e status
  - Atualiza GuiaTISS status (paga ou glosada)
  - Cria Lancamento de entrada no financeiro (valor recebido)
- [ ] Endpoints:
  - `GET /api/glosas/` — lista com filtros (plano, competencia, status)
  - `GET /api/glosas/dashboard/` — resumo: faturado vs recebido vs glosado por plano
  - `PUT /api/glosas/:id/contestar/` — body: {justificativa}
  - `PUT /api/glosas/:id/aceitar/`
- [ ] Testes:
  - [ ] Retorno com pagamento total → sem glosas
  - [ ] Retorno com pagamento parcial → glosas criadas corretamente
  - [ ] Valores batem: sum(glosado) = faturado - recebido

**Pronto quando:** importar retorno do plano gera glosas automaticamente, dashboard mostra faturado vs recebido por plano, contestacao funciona. Testes passam.

### 5.3 Frontend — Telas TISS e Glosas
- [ ] Pagina `/faturamento`:
  - Selecionar plano + competencia
  - Ver guias geradas (quantidade, valor total)
  - Botao "Gerar lote XML" → gera e oferece download
  - Status do lote: rascunho → gerado → enviado → processado
  - Botao "Importar retorno" → upload XML
- [ ] Pagina `/glosas`:
  - Dashboard: tabela plano | faturado | recebido | glosado | status
  - Detalhe por plano: lista de guias glosadas
  - Acoes: contestar (com justificativa), aceitar
  - Filtro por competencia, plano, status
- [ ] Alerta visual no dashboard principal quando ha glosas pendentes

**Pronto quando:** fluxo completo TISS funciona end-to-end no frontend. Karine consegue ver glosas no dashboard.

---

## FASE 6 — Relatorios + Alertas (Mes 6)

### 6.1 App `relatorios`
- [ ] Service de geracao de relatorios (nao models — sao views agregadas):
  - `relatorio_por_terapeuta(competencia)`:
    - Terapeuta, qtd atendimentos, valor produzido, valor pago, atendimentos por plano
  - `relatorio_por_plano(competencia)`:
    - Plano, qtd guias, faturado, recebido, glosado, % glosa
  - `relatorio_financeiro(periodo)`:
    - DRE simplificado: receitas - despesas = resultado
    - Detalhamento por categoria
    - Comparativo com mes anterior
  - `relatorio_inadimplentes()`:
    - Paciente, valor devido, dias em atraso, ultimo atendimento
- [ ] Geracao PDF com WeasyPrint:
  - Template HTML → CSS → WeasyPrint renderiza
  - Cabecalho com logo e dados da clinica
  - Rodape com data de geracao
- [ ] Geracao Excel com openpyxl:
  - Formatacao de moeda brasileira
  - Cabecalho com filtros aplicados
- [ ] Endpoints:
  - `GET /api/relatorios/por-terapeuta/2026-03/?formato=json` — dados
  - `GET /api/relatorios/por-terapeuta/2026-03/?formato=pdf` — download PDF
  - `GET /api/relatorios/por-terapeuta/2026-03/?formato=xlsx` — download Excel
  - Mesma logica pra cada tipo de relatorio
- [ ] Relatorios pesados (muitos dados) rodam via Celery → retorna task_id → frontend faz polling

**Pronto quando:** todos os 4 relatorios geram PDF e Excel corretamente, dados batem com o que esta no sistema.

### 6.2 App `alertas`
- [ ] Model `Alerta`:
  - tipo: choices (prazo_faturamento, prazo_glosa, carteirinha_vencendo, dia_pagamento, inadimplente)
  - titulo (CharField)
  - mensagem (TextField)
  - destinatario_role: choices (admin, financeiro, recepcao)
  - referencia_tipo (ContentType — generic FK)
  - referencia_id (int)
  - lido (bool)
  - lido_por (FK → User, null)
  - lido_em (datetime, null)
  - created_at
- [ ] Celery tasks (rodam diariamente via beat, ex: 7h da manha):
  ```python
  @shared_task
  def verificar_prazos_faturamento():
      """Planos com prazo de faturamento nos proximos 3 dias"""

  @shared_task
  def verificar_prazos_glosa():
      """Glosas com prazo de contestacao nos proximos 5 dias"""

  @shared_task
  def verificar_carteirinhas():
      """Pacientes com carteirinha vencendo em 15 dias"""

  @shared_task
  def verificar_pagamentos_terapeutas():
      """Folhas com data_pagamento nos proximos 2 dias"""

  @shared_task
  def atualizar_inadimplentes():
      """Lancamentos pendentes ha mais de X dias → paciente inadimplente"""

  @shared_task
  def atualizar_lancamentos_atrasados():
      """Lancamentos com vencimento passado e status pendente → atrasado"""
  ```
- [ ] Configurar Celery Beat schedule no Django admin (ou em settings)
- [ ] Endpoint `GET /api/alertas/` — alertas nao lidos do usuario (filtrado por role)
- [ ] Endpoint `PUT /api/alertas/:id/lido/`
- [ ] Endpoint `GET /api/alertas/contagem/` — quantos nao lidos (pra badge no sino)

**Pronto quando:** alertas sao criados automaticamente, aparecem no sino, marcar como lido funciona. Tasks rodam no Celery Beat.

### 6.3 Frontend — Relatorios e Alertas
- [ ] Componente `NotificationBell` no header:
  - Sino com badge (numero de alertas nao lidos)
  - Dropdown com lista de alertas recentes
  - Clicar no alerta → navega pra tela relevante
- [ ] Pagina `/relatorios`:
  - Selecionar tipo de relatorio
  - Selecionar periodo/competencia
  - Preview dos dados na tela (tabela)
  - Botoes: "Exportar PDF" / "Exportar Excel"
- [ ] Integrar alertas no dashboard:
  - Card "Alertas" mostrando os mais recentes/urgentes

**Pronto quando:** alertas aparecem no sino, relatorios exportam PDF e Excel, dashboard mostra alertas.

---

## FASE 7 — Polimento e Entrega

### 7.1 Testes finais
- [ ] Teste de fluxo completo end-to-end:
  1. Cadastrar plano com procedimentos
  2. Cadastrar terapeuta
  3. Cadastrar paciente com plano
  4. Agendar atendimento (recepcao)
  5. Confirmar chegada (recepcao)
  6. Marcar como realizado (terapeuta)
  7. Guia TISS gerada automaticamente
  8. Gerar lote TISS do mes
  9. Importar retorno do plano
  10. Glosas identificadas
  11. Calcular folha do mes
  12. Conferir e pagar folha
  13. Lancamentos financeiros gerados
  14. Dashboard mostra tudo correto
  15. Relatorios exportam com dados corretos
- [ ] Teste de paciente inadimplente sendo bloqueado
- [ ] Teste de alertas sendo gerados corretamente
- [ ] Teste de permissoes (recepcao nao acessa financeiro, etc.)

### 7.2 Seed data (dados de exemplo)
- [ ] Management command `seed_demo` que cria:
  - 3 planos de saude com procedimentos
  - 5 terapeutas com dados bancarios
  - 20 pacientes (15 com plano, 5 particulares, 2 inadimplentes)
  - Atendimentos dos ultimos 3 meses
  - Lancamentos financeiros
  - Guias e lotes TISS
  - Algumas glosas
- [ ] Usar pra demo com a Karine e testes manuais

### 7.3 Deploy producao
- [ ] `docker-compose.yml` (producao) com:
  - Nginx com SSL (certbot/Let's Encrypt)
  - Gunicorn com workers
  - PostgreSQL com volume persistente
  - Backup automatico diario (pg_dump → storage externo)
  - Variaveis de ambiente seguras
- [ ] CI basico (GitHub Actions):
  - Roda testes no push
  - Build das imagens Docker
- [ ] Dominio + DNS configurado
- [ ] HTTPS funcionando
- [ ] Primeiro deploy com seed data pra Karine testar

### 7.4 Treinamento
- [ ] Gravar video curto (5-10min) de cada fluxo:
  - Recepcao: buscar paciente, liberar, bloquear
  - Financeiro: lancar, faturar TISS, importar retorno, folha
  - Admin: dashboard, relatorios
- [ ] Documento de FAQ: problemas comuns e como resolver

---

## REGRAS GERAIS DE CONSTRUCAO

### Padrao de codigo backend
- Cada app Django segue: `models.py`, `serializers.py`, `views.py`, `services.py`, `urls.py`, `tests/`
- Logica de negocio em `services.py` — views so orquestram
- Testes em `tests/test_models.py`, `tests/test_api.py`, `tests/test_services.py`
- Usar `factory_boy` pra criar objetos de teste
- Nao colocar logica de negocio em models.save() ou signals (exceto coisas triviais)

### Padrao de codigo frontend
- Paginas em `src/app/(auth)/` (rotas autenticadas) e `src/app/(public)/` (login)
- Componentes de UI em `src/components/ui/` (shadcn)
- Componentes de dominio em `src/components/` (ex: PatientCard, PayrollTable)
- API calls em `src/lib/api/` organizadas por dominio (pacientes.ts, planos.ts, etc.)
- Types em `src/lib/types/` (espelhando serializers do Django)
- Usar React Query (TanStack Query) pra cache e mutations
- Formularios com React Hook Form + Zod validation

### Ordem de trabalho em cada feature
1. Model Django + migration
2. Serializer
3. Service (logica de negocio)
4. ViewSet + URLs
5. Testes backend (model, service, API)
6. Rodar testes, garantir que passam
7. Types no frontend
8. API client no frontend
9. Componentes + pagina
10. Testar manualmente end-to-end

### O que NAO fazer
- Nao otimizar antes de ter o fluxo funcionando
- Nao criar abstracoes pra coisas usadas uma vez
- Nao adicionar features que a Karine nao pediu
- Nao pular testes das regras de negocio criticas (validacao, calculo folha, glosa)
- Nao guardar segredos no repositorio (usar .env)
- Nao fazer deploy sem backup automatico configurado
