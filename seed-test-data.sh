#!/bin/bash
# Script para popular ambiente de teste com dados realistas
# Clinica Karine — Fisioterapia Aquatica

BASE_URL="https://clinica.logoschat.com.br/api"

# Login
echo "=== LOGIN ==="
TOKEN=$(curl -s -X POST "$BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@clinicakarine.com","password":"admin123"}' | python3 -c "import sys,json; print(json.load(sys.stdin)['accessToken'])")

if [ -z "$TOKEN" ]; then
  echo "ERRO: Falha no login"
  exit 1
fi
echo "Token obtido com sucesso"

AUTH="Authorization: Bearer $TOKEN"
CT="Content-Type: application/json"

# Helper para POST
post() {
  local url="$1"
  local data="$2"
  curl -s -X POST "$BASE_URL$url" -H "$AUTH" -H "$CT" -d "$data"
}

put() {
  local url="$1"
  local data="$2"
  curl -s -X PUT "$BASE_URL$url" -H "$AUTH" -H "$CT" -d "$data"
}

get() {
  curl -s "$BASE_URL$1" -H "$AUTH"
}

# ============================
# 1. BUSCAR PLANOS EXISTENTES
# ============================
echo ""
echo "=== BUSCANDO PLANOS ==="
PLANOS=$(get "/planos")
echo "$PLANOS" | python3 -c "import sys,json; planos=json.load(sys.stdin); [print(f'  Plano {p[\"id\"]}: {p[\"nome\"]}') for p in planos]"

# Pegar IDs dos planos
PARTICULAR_ID=$(echo "$PLANOS" | python3 -c "import sys,json; planos=json.load(sys.stdin); print(next(p['id'] for p in planos if 'Particular' in p['nome']))")
UNIMED_ID=$(echo "$PLANOS" | python3 -c "import sys,json; planos=json.load(sys.stdin); print(next(p['id'] for p in planos if 'Unimed' in p['nome']))")
NOVA_SAUDE_ID=$(echo "$PLANOS" | python3 -c "import sys,json; planos=json.load(sys.stdin); print(next(p['id'] for p in planos if 'Nova' in p['nome']))")
PETROBRAS_ID=$(echo "$PLANOS" | python3 -c "import sys,json; planos=json.load(sys.stdin); print(next(p['id'] for p in planos if 'Petrobras' in p['nome']))")
ARCELOR_ID=$(echo "$PLANOS" | python3 -c "import sys,json; planos=json.load(sys.stdin); print(next(p['id'] for p in planos if 'Arcelor' in p['nome']))")
FUNSSEST_ID=$(echo "$PLANOS" | python3 -c "import sys,json; planos=json.load(sys.stdin); print(next(p['id'] for p in planos if 'Funssest' in p['nome']))")
BLUZZ_ID=$(echo "$PLANOS" | python3 -c "import sys,json; planos=json.load(sys.stdin); print(next(p['id'] for p in planos if 'Bluzz' in p['nome']))")

echo "  Particular=$PARTICULAR_ID Unimed=$UNIMED_ID NovaSaude=$NOVA_SAUDE_ID Petrobras=$PETROBRAS_ID Arcelor=$ARCELOR_ID Funssest=$FUNSSEST_ID Bluzz=$BLUZZ_ID"

# Buscar especialidades
ESPECIALIDADES=$(get "/terapeutas" | python3 -c "import sys,json; print('ok')" 2>/dev/null || echo "ok")

# ============================
# 2. CRIAR 20 TERAPEUTAS
# ============================
echo ""
echo "=== CRIANDO 20 TERAPEUTAS ==="

TERAPEUTAS_DATA=(
  '{"nome":"Ana Carolina Silva","cpf":"11122233301","registroConselho":"CREFITO-4/12345","telefone":"28999110001","email":"ana.carolina@clinica.com"}'
  '{"nome":"Bruno Oliveira Santos","cpf":"11122233302","registroConselho":"CREFITO-4/12346","telefone":"28999110002","email":"bruno.oliveira@clinica.com"}'
  '{"nome":"Camila Ferreira Costa","cpf":"11122233303","registroConselho":"CREFITO-4/12347","telefone":"28999110003","email":"camila.ferreira@clinica.com"}'
  '{"nome":"Daniel Rodrigues Lima","cpf":"11122233304","registroConselho":"CREFITO-4/12348","telefone":"28999110004","email":"daniel.rodrigues@clinica.com"}'
  '{"nome":"Eduarda Martins Souza","cpf":"11122233305","registroConselho":"CREFITO-4/12349","telefone":"28999110005","email":"eduarda.martins@clinica.com"}'
  '{"nome":"Felipe Almeida Pereira","cpf":"11122233306","registroConselho":"CREFITO-4/12350","telefone":"28999110006","email":"felipe.almeida@clinica.com"}'
  '{"nome":"Gabriela Nascimento","cpf":"11122233307","registroConselho":"CREFITO-4/12351","telefone":"28999110007","email":"gabriela.nasc@clinica.com"}'
  '{"nome":"Henrique Barbosa","cpf":"11122233308","registroConselho":"CREFITO-4/12352","telefone":"28999110008","email":"henrique.barbosa@clinica.com"}'
  '{"nome":"Isabela Carvalho","cpf":"11122233309","registroConselho":"CREFITO-4/12353","telefone":"28999110009","email":"isabela.carvalho@clinica.com"}'
  '{"nome":"Joao Pedro Mendes","cpf":"11122233310","registroConselho":"CREFITO-4/12354","telefone":"28999110010","email":"joao.pedro@clinica.com"}'
  '{"nome":"Karla Ribeiro","cpf":"11122233311","registroConselho":"CREFITO-4/12355","telefone":"28999110011","email":"karla.ribeiro@clinica.com"}'
  '{"nome":"Lucas Goncalves","cpf":"11122233312","registroConselho":"CREFITO-4/12356","telefone":"28999110012","email":"lucas.goncalves@clinica.com"}'
  '{"nome":"Marina Azevedo","cpf":"11122233313","registroConselho":"CREFITO-4/12357","telefone":"28999110013","email":"marina.azevedo@clinica.com"}'
  '{"nome":"Nicolas Teixeira","cpf":"11122233314","registroConselho":"CRN-4/12358","telefone":"28999110014","email":"nicolas.teixeira@clinica.com"}'
  '{"nome":"Olivia Campos","cpf":"11122233315","registroConselho":"CREFITO-4/12359","telefone":"28999110015","email":"olivia.campos@clinica.com"}'
  '{"nome":"Paulo Henrique Dias","cpf":"11122233316","registroConselho":"CREFITO-4/12360","telefone":"28999110016","email":"paulo.henrique@clinica.com"}'
  '{"nome":"Rafaela Moreira","cpf":"11122233317","registroConselho":"CREFITO-4/12361","telefone":"28999110017","email":"rafaela.moreira@clinica.com"}'
  '{"nome":"Sergio Lopes","cpf":"11122233318","registroConselho":"CREFITO-4/12362","telefone":"28999110018","email":"sergio.lopes@clinica.com"}'
  '{"nome":"Tatiana Vieira","cpf":"11122233319","registroConselho":"CRPp-16/12363","telefone":"28999110019","email":"tatiana.vieira@clinica.com"}'
  '{"nome":"Vinicius Araujo","cpf":"11122233320","registroConselho":"CREFITO-4/12364","telefone":"28999110020","email":"vinicius.araujo@clinica.com"}'
)

TERAPEUTA_IDS=()
for data in "${TERAPEUTAS_DATA[@]}"; do
  RESULT=$(post "/terapeutas" "$data")
  ID=$(echo "$RESULT" | python3 -c "import sys,json; print(json.load(sys.stdin).get('id','ERRO'))" 2>/dev/null)
  if [ "$ID" != "ERRO" ] && [ -n "$ID" ]; then
    TERAPEUTA_IDS+=("$ID")
    NOME=$(echo "$data" | python3 -c "import sys,json; print(json.load(sys.stdin)['nome'])")
    echo "  Terapeuta $ID: $NOME"
  else
    echo "  ERRO: $RESULT"
  fi
done
echo "Total terapeutas criados: ${#TERAPEUTA_IDS[@]}"

# ============================
# 3. CRIAR COLABORADORES (RH)
# ============================
echo ""
echo "=== CRIANDO COLABORADORES ==="

TIPOS_CONTRATO=("PJ" "PJ" "CLT" "PJ" "CLT" "AUTONOMO" "PJ" "CLT" "PJ" "AUTONOMO" "PJ" "CLT" "PJ" "PJ" "CLT" "AUTONOMO" "PJ" "CLT" "PJ" "PJ")
VALORES_SESSAO=("85.00" "90.00" "75.00" "80.00" "70.00" "95.00" "85.00" "72.00" "88.00" "100.00" "82.00" "68.00" "92.00" "78.00" "65.00" "105.00" "87.00" "70.00" "83.00" "90.00")
DATAS_PAGAMENTO=("ULTIMO_DIA_UTIL" "DIA_5" "DIA_15" "ULTIMO_DIA_UTIL" "DIA_7" "DIA_5" "ULTIMO_DIA_UTIL" "DIA_15" "DIA_5" "ULTIMO_DIA_UTIL" "DIA_7" "DIA_15" "ULTIMO_DIA_UTIL" "DIA_5" "DIA_15" "DIA_7" "ULTIMO_DIA_UTIL" "DIA_15" "DIA_5" "ULTIMO_DIA_UTIL")
BANCOS=("Itau" "Bradesco" "Banco do Brasil" "Caixa" "Santander" "Nubank" "Inter" "Sicoob" "Itau" "Bradesco" "Nubank" "Caixa" "Santander" "Itau" "Banco do Brasil" "Nubank" "Inter" "Bradesco" "Sicoob" "Itau")

COLABORADOR_IDS=()
for i in "${!TERAPEUTA_IDS[@]}"; do
  TID=${TERAPEUTA_IDS[$i]}
  DATA_ADM=$(date -d "-$((RANDOM % 730 + 180)) days" +%Y-%m-%d)
  PIX_KEY="terapeuta${TID}@clinica.com"

  COLAB_DATA=$(cat <<EEOF
{
  "terapeutaId": $TID,
  "tipoContrato": "${TIPOS_CONTRATO[$i]}",
  "valorPorSessao": ${VALORES_SESSAO[$i]},
  "cargaHorariaSemanal": $((20 + RANDOM % 21)),
  "dataAdmissao": "$DATA_ADM",
  "dataPagamento": "${DATAS_PAGAMENTO[$i]}",
  "dadosBancarios": {
    "banco": "${BANCOS[$i]}",
    "agencia": "$(printf '%04d' $((RANDOM % 9999)))",
    "conta": "$(printf '%05d' $((RANDOM % 99999)))-$(printf '%01d' $((RANDOM % 9)))",
    "tipoConta": "CORRENTE",
    "pix": "$PIX_KEY"
  }
}
EEOF
)
  RESULT=$(post "/rh/colaboradores" "$COLAB_DATA")
  CID=$(echo "$RESULT" | python3 -c "import sys,json; print(json.load(sys.stdin).get('id','ERRO'))" 2>/dev/null)
  if [ "$CID" != "ERRO" ] && [ -n "$CID" ]; then
    COLABORADOR_IDS+=("$CID")
    echo "  Colaborador $CID: terapeuta $TID (${TIPOS_CONTRATO[$i]}, R\$${VALORES_SESSAO[$i]})"
  else
    echo "  ERRO criando colaborador para terapeuta $TID: $RESULT"
  fi
done

# Demitir 2 colaboradores para ter inativos
if [ ${#COLABORADOR_IDS[@]} -ge 20 ]; then
  echo "  Demitindo colaborador ${COLABORADOR_IDS[17]}..."
  put "/rh/colaboradores/${COLABORADOR_IDS[17]}/demitir" '{"dataDemissao":"2026-03-15"}'
  echo "  Demitindo colaborador ${COLABORADOR_IDS[19]}..."
  put "/rh/colaboradores/${COLABORADOR_IDS[19]}/demitir" '{"dataDemissao":"2026-02-28"}'
fi

# ============================
# 4. CRIAR 60 PACIENTES
# ============================
echo ""
echo "=== CRIANDO 60 PACIENTES ==="

NOMES_PACIENTES=(
  "Maria Helena Santos" "Jose Carlos Oliveira" "Ana Paula Ferreira" "Pedro Augusto Lima"
  "Lucia Fernanda Costa" "Antonio Roberto Silva" "Sandra Regina Souza" "Francisco Jose Pereira"
  "Claudia Maria Rodrigues" "Marcos Vinicius Almeida" "Teresa Cristina Gomes" "Roberto Carlos Martins"
  "Vera Lucia Nascimento" "Geraldo Magela Barbosa" "Rosangela Aparecida Araujo" "Sebastiao Luiz Ribeiro"
  "Fatima Maria Carvalho" "Manoel Henrique Dias" "Eliane Cristina Moreira" "Joaquim Francisco Teixeira"
  "Neusa Maria Campos" "Carlos Eduardo Vieira" "Marlene Aparecida Lopes" "Joao Batista Mendes"
  "Ivone Maria Azevedo" "Luiz Fernando Goncalves" "Sonia Maria Correia" "Valdir Jose Nunes"
  "Rosemary Silva Santos" "Ademir Luiz Ferreira" "Ines Maria Oliveira" "Nilton Cesar Costa"
  "Conceicao Aparecida Lima" "Edson Roberto Souza" "Dalva Maria Pereira" "Adilson Carlos Rodrigues"
  "Sueli Aparecida Almeida" "Nelson Jose Gomes" "Angela Maria Martins" "Claudio Roberto Nascimento"
  "Marcia Helena Barbosa" "Wilson Luiz Araujo" "Denise Cristina Ribeiro" "Osvaldo Jose Carvalho"
  "Raquel Maria Dias" "Jorge Luiz Moreira" "Elisa Fernanda Teixeira" "Ailton Roberto Campos"
  "Noemia Aparecida Vieira" "Renato Jose Lopes" "Celina Maria Mendes" "Gilberto Carlos Azevedo"
  "Helena Cristina Goncalves" "Laercio Luiz Correia" "Aurora Maria Nunes" "Reginaldo Jose Santos"
  "Zelia Aparecida Ferreira" "Benedito Carlos Oliveira" "Odete Maria Costa" "Erivaldo Jose Lima"
)

TELEFONES_DDD=("28" "27" "28" "27")

PACIENTE_IDS=()
for i in "${!NOMES_PACIENTES[@]}"; do
  NOME="${NOMES_PACIENTES[$i]}"
  CPF=$(printf '%011d' $((10000000001 + i)))
  DDD=${TELEFONES_DDD[$((i % 4))]}
  TEL="${DDD}9$(printf '%04d' $((RANDOM % 9999)))$(printf '%04d' $((RANDOM % 9999)))"

  # Datas de nascimento variadas (30-80 anos)
  IDADE=$((30 + RANDOM % 51))
  ANO_NASC=$((2026 - IDADE))
  MES_NASC=$(printf '%02d' $((RANDOM % 12 + 1)))
  DIA_NASC=$(printf '%02d' $((RANDOM % 28 + 1)))

  EMAIL=$(echo "$NOME" | tr '[:upper:]' '[:lower:]' | tr ' ' '.' | sed 's/[^a-z.]//g')

  PAC_DATA=$(cat <<EEOF
{
  "nome": "$NOME",
  "cpf": "$CPF",
  "telefone": "$TEL",
  "email": "${EMAIL}@email.com",
  "dataNascimento": "${ANO_NASC}-${MES_NASC}-${DIA_NASC}",
  "endereco": "Rua $(echo $NOME | awk '{print $NF}'), $((RANDOM % 999 + 1)) - Cachoeiro de Itapemirim/ES"
}
EEOF
)
  RESULT=$(post "/pacientes" "$PAC_DATA")
  PID=$(echo "$RESULT" | python3 -c "import sys,json; print(json.load(sys.stdin).get('id','ERRO'))" 2>/dev/null)
  if [ "$PID" != "ERRO" ] && [ -n "$PID" ]; then
    PACIENTE_IDS+=("$PID")
    echo "  Paciente $PID: $NOME"
  else
    echo "  ERRO: $RESULT"
  fi
done
echo "Total pacientes criados: ${#PACIENTE_IDS[@]}"

# ============================
# 5. VINCULAR PLANOS AOS PACIENTES
# ============================
echo ""
echo "=== VINCULANDO PLANOS AOS PACIENTES ==="

PLANO_IDS_ARRAY=($UNIMED_ID $NOVA_SAUDE_ID $PETROBRAS_ID $ARCELOR_ID $FUNSSEST_ID $BLUZZ_ID)
PLANO_NOMES=("Unimed" "Nova Saude" "Petrobras" "ArcelorMittal" "Funssest" "Bluzz")

PACIENTE_PLANO_MAP=()

for i in "${!PACIENTE_IDS[@]}"; do
  PID=${PACIENTE_IDS[$i]}

  # 15 pacientes particulares (sem plano), 45 com plano
  if [ $i -lt 15 ]; then
    PACIENTE_PLANO_MAP+=("particular")
    continue
  fi

  # Distribuir planos
  PLANO_IDX=$(( (i - 15) % 6 ))
  PLANO_ID=${PLANO_IDS_ARRAY[$PLANO_IDX]}
  PLANO_NOME=${PLANO_NOMES[$PLANO_IDX]}

  CARTEIRINHA=$(printf '%012d' $((RANDOM * 1000 + i)))

  # Carteirinhas: maioria valida, algumas vencidas
  if [ $((i % 10)) -eq 0 ]; then
    # Vencida
    VALIDADE="2026-01-15"
  elif [ $((i % 8)) -eq 0 ]; then
    # Vence em breve
    VALIDADE="2026-05-01"
  else
    # Valida
    VALIDADE="2027-06-30"
  fi

  VINCULAR_DATA=$(cat <<EEOF
{
  "planoSaudeId": $PLANO_ID,
  "numeroCarteirinha": "$CARTEIRINHA",
  "validadeCarteirinha": "$VALIDADE",
  "planoPrincipal": true
}
EEOF
)
  RESULT=$(post "/pacientes/$PID/planos" "$VINCULAR_DATA")
  PPID=$(echo "$RESULT" | python3 -c "import sys,json; print(json.load(sys.stdin).get('id','ERRO'))" 2>/dev/null)
  if [ "$PPID" != "ERRO" ] && [ -n "$PPID" ]; then
    PACIENTE_PLANO_MAP+=("$PPID")
    echo "  Paciente $PID -> $PLANO_NOME (carteirinha $CARTEIRINHA, validade $VALIDADE)"
  else
    echo "  ERRO vincular plano ao paciente $PID: $RESULT"
    PACIENTE_PLANO_MAP+=("particular")
  fi
done

# ============================
# 6. CRIAR ATENDIMENTOS (AGENDAMENTOS)
# ============================
echo ""
echo "=== CRIANDO ATENDIMENTOS ==="

# Atendimentos nos ultimos 60 dias (para ter historico)
# + atendimentos de hoje e proximos dias

HORARIOS=("08:00" "08:30" "09:00" "09:30" "10:00" "10:30" "11:00" "11:30" "13:00" "13:30" "14:00" "14:30" "15:00" "15:30" "16:00" "16:30" "17:00")
ATENDIMENTO_COUNT=0

NUM_TERAPEUTAS=${#TERAPEUTA_IDS[@]}
NUM_PACIENTES=${#PACIENTE_IDS[@]}

# Atendimentos passados (ultimos 45 dias - ja realizados/pagos)
echo "  Criando atendimentos passados..."
for DIAS_ATRAS in $(seq 45 -1 1); do
  DATA=$(date -d "-${DIAS_ATRAS} days" +%Y-%m-%d)
  DOW=$(date -d "-${DIAS_ATRAS} days" +%u)

  # Pular fins de semana
  if [ "$DOW" -ge 6 ]; then
    continue
  fi

  # 8-15 atendimentos por dia
  NUM_ATEND=$((8 + RANDOM % 8))

  for j in $(seq 1 $NUM_ATEND); do
    T_IDX=$((RANDOM % NUM_TERAPEUTAS))
    P_IDX=$((RANDOM % NUM_PACIENTES))
    H_IDX=$((RANDOM % ${#HORARIOS[@]}))

    TID=${TERAPEUTA_IDS[$T_IDX]}
    PID=${PACIENTE_IDS[$P_IDX]}
    HORA=${HORARIOS[$H_IDX]}

    # Verificar se tem plano
    PPID_VAL=${PACIENTE_PLANO_MAP[$P_IDX]}

    if [ "$PPID_VAL" == "particular" ]; then
      PLANO_FIELD=""
    else
      PLANO_FIELD="\"pacientePlanoId\": $PPID_VAL,"
    fi

    ATEND_DATA=$(cat <<EEOF
{
  "pacienteId": $PID,
  $PLANO_FIELD
  "terapeutaId": $TID,
  "dataHora": "${DATA}T${HORA}:00"
}
EEOF
)
    RESULT=$(post "/atendimentos" "$ATEND_DATA")
    AID=$(echo "$RESULT" | python3 -c "import sys,json; print(json.load(sys.stdin).get('id','ERRO'))" 2>/dev/null)

    if [ "$AID" != "ERRO" ] && [ -n "$AID" ]; then
      # Confirmar
      put "/atendimentos/$AID/confirmar" '{}' > /dev/null 2>&1
      # Realizar
      put "/atendimentos/$AID/realizar" '{}' > /dev/null 2>&1

      # Pagar se particular (80% chance)
      if [ "$PPID_VAL" == "particular" ] && [ $((RANDOM % 5)) -ne 0 ]; then
        put "/atendimentos/$AID/pagar" '{"formaPagamento":"PIX"}' > /dev/null 2>&1
      fi

      ATENDIMENTO_COUNT=$((ATENDIMENTO_COUNT + 1))
    fi
  done
done
echo "  Atendimentos passados: $ATENDIMENTO_COUNT"

# Atendimentos de HOJE
echo "  Criando atendimentos de hoje..."
HOJE=$(date +%Y-%m-%d)
HOJE_COUNT=0

for j in $(seq 1 14); do
  T_IDX=$((j % NUM_TERAPEUTAS))
  P_IDX=$((RANDOM % NUM_PACIENTES))
  H_IDX=$((j - 1))
  if [ $H_IDX -ge ${#HORARIOS[@]} ]; then
    H_IDX=$((H_IDX % ${#HORARIOS[@]}))
  fi

  TID=${TERAPEUTA_IDS[$T_IDX]}
  PID=${PACIENTE_IDS[$P_IDX]}
  HORA=${HORARIOS[$H_IDX]}

  PPID_VAL=${PACIENTE_PLANO_MAP[$P_IDX]}
  if [ "$PPID_VAL" == "particular" ]; then
    PLANO_FIELD=""
  else
    PLANO_FIELD="\"pacientePlanoId\": $PPID_VAL,"
  fi

  ATEND_DATA=$(cat <<EEOF
{
  "pacienteId": $PID,
  $PLANO_FIELD
  "terapeutaId": $TID,
  "dataHora": "${HOJE}T${HORA}:00"
}
EEOF
)
  RESULT=$(post "/atendimentos" "$ATEND_DATA")
  AID=$(echo "$RESULT" | python3 -c "import sys,json; print(json.load(sys.stdin).get('id','ERRO'))" 2>/dev/null)

  if [ "$AID" != "ERRO" ] && [ -n "$AID" ]; then
    HOJE_COUNT=$((HOJE_COUNT + 1))

    # Primeiros 4: ja confirmados
    if [ $j -le 4 ]; then
      put "/atendimentos/$AID/confirmar" '{}' > /dev/null 2>&1
    fi
    # 5 e 6: ja realizados
    if [ $j -eq 5 ] || [ $j -eq 6 ]; then
      put "/atendimentos/$AID/confirmar" '{}' > /dev/null 2>&1
      put "/atendimentos/$AID/realizar" '{}' > /dev/null 2>&1
    fi
    # Resto: agendados (aguardando)
  fi
done
echo "  Atendimentos hoje: $HOJE_COUNT"

# Atendimentos futuros (proximos 7 dias)
echo "  Criando atendimentos futuros..."
FUTURO_COUNT=0
for DIAS_FRENTE in $(seq 1 7); do
  DATA_FUTURA=$(date -d "+${DIAS_FRENTE} days" +%Y-%m-%d)
  DOW=$(date -d "+${DIAS_FRENTE} days" +%u)

  if [ "$DOW" -ge 6 ]; then
    continue
  fi

  NUM_ATEND=$((6 + RANDOM % 6))
  for j in $(seq 1 $NUM_ATEND); do
    T_IDX=$((RANDOM % NUM_TERAPEUTAS))
    P_IDX=$((RANDOM % NUM_PACIENTES))
    H_IDX=$((RANDOM % ${#HORARIOS[@]}))

    TID=${TERAPEUTA_IDS[$T_IDX]}
    PID=${PACIENTE_IDS[$P_IDX]}
    HORA=${HORARIOS[$H_IDX]}

    PPID_VAL=${PACIENTE_PLANO_MAP[$P_IDX]}
    if [ "$PPID_VAL" == "particular" ]; then
      PLANO_FIELD=""
    else
      PLANO_FIELD="\"pacientePlanoId\": $PPID_VAL,"
    fi

    ATEND_DATA=$(cat <<EEOF
{
  "pacienteId": $PID,
  $PLANO_FIELD
  "terapeutaId": $TID,
  "dataHora": "${DATA_FUTURA}T${HORA}:00"
}
EEOF
)
    RESULT=$(post "/atendimentos" "$ATEND_DATA")
    AID=$(echo "$RESULT" | python3 -c "import sys,json; print(json.load(sys.stdin).get('id','ERRO'))" 2>/dev/null)
    if [ "$AID" != "ERRO" ] && [ -n "$AID" ]; then
      FUTURO_COUNT=$((FUTURO_COUNT + 1))
    fi
  done
done
echo "  Atendimentos futuros: $FUTURO_COUNT"

# ============================
# 7. CRIAR LANCAMENTOS FINANCEIROS
# ============================
echo ""
echo "=== CRIANDO LANCAMENTOS FINANCEIROS ==="

# Buscar categorias
CATEGORIAS=$(get "/financeiro/dashboard?competencia=2026-04" | python3 -c "import sys,json; print('ok')" 2>/dev/null)

# Buscar IDs das categorias via banco - vou usar IDs diretos
# Categorias foram criadas em ordem: 1-Atendimento Particular, 2-Recebimento Plano, 3-Outras Entradas, 4-Folha, 5-Aluguel, 6-Material, 7-Outras Saidas

LANC_COUNT=0

# Receitas de planos (ultimos 3 meses)
for MES_ATRAS in 0 1 2; do
  DATA_VENC=$(date -d "-${MES_ATRAS} months" +%Y-%m-15)

  # Recebimento Unimed
  VALOR_UNIMED=$((3000 + RANDOM % 2000))
  LANC_DATA=$(cat <<EEOF
{
  "tipo": "ENTRADA",
  "categoriaId": 2,
  "descricao": "Recebimento Unimed - competencia $(date -d "-$((MES_ATRAS + 1)) months" +%m/%Y)",
  "valor": ${VALOR_UNIMED}.00,
  "dataVencimento": "$DATA_VENC",
  "planoSaudeId": $UNIMED_ID,
  "status": "$([ $MES_ATRAS -gt 0 ] && echo 'PAGO' || echo 'PENDENTE')"
}
EEOF
)
  post "/financeiro/lancamentos" "$LANC_DATA" > /dev/null 2>&1
  LANC_COUNT=$((LANC_COUNT + 1))

  # Recebimento Nova Saude
  VALOR_NS=$((2000 + RANDOM % 1500))
  LANC_DATA=$(cat <<EEOF
{
  "tipo": "ENTRADA",
  "categoriaId": 2,
  "descricao": "Recebimento Nova Saude - competencia $(date -d "-$((MES_ATRAS + 1)) months" +%m/%Y)",
  "valor": ${VALOR_NS}.00,
  "dataVencimento": "$DATA_VENC",
  "planoSaudeId": $NOVA_SAUDE_ID,
  "status": "$([ $MES_ATRAS -gt 0 ] && echo 'PAGO' || echo 'PENDENTE')"
}
EEOF
)
  post "/financeiro/lancamentos" "$LANC_DATA" > /dev/null 2>&1
  LANC_COUNT=$((LANC_COUNT + 1))

  # Recebimento Petrobras
  VALOR_PB=$((4000 + RANDOM % 2000))
  LANC_DATA=$(cat <<EEOF
{
  "tipo": "ENTRADA",
  "categoriaId": 2,
  "descricao": "Recebimento Petrobras - competencia $(date -d "-$((MES_ATRAS + 1)) months" +%m/%Y)",
  "valor": ${VALOR_PB}.00,
  "dataVencimento": "$DATA_VENC",
  "planoSaudeId": $PETROBRAS_ID,
  "status": "$([ $MES_ATRAS -gt 0 ] && echo 'PAGO' || echo 'ATRASADO')"
}
EEOF
)
  post "/financeiro/lancamentos" "$LANC_DATA" > /dev/null 2>&1
  LANC_COUNT=$((LANC_COUNT + 1))

  # ArcelorMittal
  VALOR_AM=$((2500 + RANDOM % 1500))
  LANC_DATA=$(cat <<EEOF
{
  "tipo": "ENTRADA",
  "categoriaId": 2,
  "descricao": "Recebimento ArcelorMittal - competencia $(date -d "-$((MES_ATRAS + 1)) months" +%m/%Y)",
  "valor": ${VALOR_AM}.00,
  "dataVencimento": "$DATA_VENC",
  "planoSaudeId": $ARCELOR_ID,
  "status": "$([ $MES_ATRAS -gt 0 ] && echo 'PAGO' || echo 'PENDENTE')"
}
EEOF
)
  post "/financeiro/lancamentos" "$LANC_DATA" > /dev/null 2>&1
  LANC_COUNT=$((LANC_COUNT + 1))
done

# Despesas fixas (ultimos 3 meses)
for MES_ATRAS in 0 1 2; do
  DATA_VENC=$(date -d "-${MES_ATRAS} months" +%Y-%m-10)

  # Aluguel
  LANC_DATA=$(cat <<EEOF
{
  "tipo": "SAIDA",
  "categoriaId": 5,
  "descricao": "Aluguel do imovel - $(date -d "-${MES_ATRAS} months" +%m/%Y)",
  "valor": 5500.00,
  "dataVencimento": "$DATA_VENC",
  "status": "$([ $MES_ATRAS -gt 0 ] && echo 'PAGO' || echo 'PENDENTE')"
}
EEOF
)
  post "/financeiro/lancamentos" "$LANC_DATA" > /dev/null 2>&1
  LANC_COUNT=$((LANC_COUNT + 1))

  # Energia
  VALOR_ENERGIA=$((800 + RANDOM % 400))
  LANC_DATA=$(cat <<EEOF
{
  "tipo": "SAIDA",
  "categoriaId": 7,
  "descricao": "Conta de energia - $(date -d "-${MES_ATRAS} months" +%m/%Y)",
  "valor": ${VALOR_ENERGIA}.00,
  "dataVencimento": "$(date -d "-${MES_ATRAS} months" +%Y-%m-20)",
  "status": "$([ $MES_ATRAS -gt 0 ] && echo 'PAGO' || echo 'PENDENTE')"
}
EEOF
)
  post "/financeiro/lancamentos" "$LANC_DATA" > /dev/null 2>&1
  LANC_COUNT=$((LANC_COUNT + 1))

  # Agua
  LANC_DATA=$(cat <<EEOF
{
  "tipo": "SAIDA",
  "categoriaId": 7,
  "descricao": "Conta de agua - $(date -d "-${MES_ATRAS} months" +%m/%Y)",
  "valor": 320.00,
  "dataVencimento": "$(date -d "-${MES_ATRAS} months" +%Y-%m-15)",
  "status": "$([ $MES_ATRAS -gt 0 ] && echo 'PAGO' || echo 'PENDENTE')"
}
EEOF
)
  post "/financeiro/lancamentos" "$LANC_DATA" > /dev/null 2>&1
  LANC_COUNT=$((LANC_COUNT + 1))

  # Internet
  LANC_DATA=$(cat <<EEOF
{
  "tipo": "SAIDA",
  "categoriaId": 7,
  "descricao": "Internet fibra - $(date -d "-${MES_ATRAS} months" +%m/%Y)",
  "valor": 249.90,
  "dataVencimento": "$(date -d "-${MES_ATRAS} months" +%Y-%m-25)",
  "status": "$([ $MES_ATRAS -gt 0 ] && echo 'PAGO' || echo 'PENDENTE')"
}
EEOF
)
  post "/financeiro/lancamentos" "$LANC_DATA" > /dev/null 2>&1
  LANC_COUNT=$((LANC_COUNT + 1))
done

# Materiais (compras avulsas)
MATERIAIS=("Cloro para piscina" "Toalhas novas" "Material de escritorio" "Produtos de limpeza" "Manutencao equipamento" "Bolas suicas" "Colchonetes" "Flutuadores")
for i in "${!MATERIAIS[@]}"; do
  DIAS=$((RANDOM % 60))
  VALOR_MAT=$((100 + RANDOM % 500))
  LANC_DATA=$(cat <<EEOF
{
  "tipo": "SAIDA",
  "categoriaId": 6,
  "descricao": "${MATERIAIS[$i]}",
  "valor": ${VALOR_MAT}.00,
  "dataVencimento": "$(date -d "-${DIAS} days" +%Y-%m-%d)",
  "status": "PAGO"
}
EEOF
)
  post "/financeiro/lancamentos" "$LANC_DATA" > /dev/null 2>&1
  LANC_COUNT=$((LANC_COUNT + 1))
done

# Lancamentos atrasados (contas a receber vencidas)
LANC_DATA=$(cat <<EEOF
{
  "tipo": "ENTRADA",
  "categoriaId": 2,
  "descricao": "Recebimento Funssest - competencia 01/2026 (ATRASADO)",
  "valor": 3200.00,
  "dataVencimento": "2026-03-10",
  "planoSaudeId": $FUNSSEST_ID,
  "status": "ATRASADO"
}
EEOF
)
post "/financeiro/lancamentos" "$LANC_DATA" > /dev/null 2>&1
LANC_COUNT=$((LANC_COUNT + 1))

LANC_DATA=$(cat <<EEOF
{
  "tipo": "ENTRADA",
  "categoriaId": 2,
  "descricao": "Recebimento Bluzz - competencia 02/2026 (ATRASADO)",
  "valor": 2800.00,
  "dataVencimento": "2026-03-15",
  "planoSaudeId": $BLUZZ_ID,
  "status": "ATRASADO"
}
EEOF
)
post "/financeiro/lancamentos" "$LANC_DATA" > /dev/null 2>&1
LANC_COUNT=$((LANC_COUNT + 1))

echo "Total lancamentos criados: $LANC_COUNT"

# ============================
# 8. CALCULAR FOLHA DE PAGAMENTO
# ============================
echo ""
echo "=== CALCULANDO FOLHA DE PAGAMENTO ==="

# Calcular folha do mes anterior
COMP_ANTERIOR=$(date -d "-1 month" +%Y-%m)
echo "  Calculando folha de $COMP_ANTERIOR..."
RESULT=$(post "/payroll/$COMP_ANTERIOR/calcular" '{}')
echo "  $RESULT" | python3 -c "import sys,json; data=json.load(sys.stdin); print(f'  Folhas calculadas: {len(data)}')" 2>/dev/null || echo "  Resultado: $RESULT"

# Calcular folha do mes atual
COMP_ATUAL=$(date +%Y-%m)
echo "  Calculando folha de $COMP_ATUAL..."
RESULT=$(post "/payroll/$COMP_ATUAL/calcular" '{}')
echo "  $RESULT" | python3 -c "import sys,json; data=json.load(sys.stdin); print(f'  Folhas calculadas: {len(data)}')" 2>/dev/null || echo "  Resultado: $RESULT"

# ============================
# RESUMO FINAL
# ============================
echo ""
echo "=========================================="
echo "  AMBIENTE DE TESTE CRIADO COM SUCESSO!"
echo "=========================================="
echo "  Terapeutas: ${#TERAPEUTA_IDS[@]}"
echo "  Colaboradores: ${#COLABORADOR_IDS[@]} (2 demitidos)"
echo "  Pacientes: ${#PACIENTE_IDS[@]}"
echo "  - 15 particulares"
echo "  - 45 com plano de saude"
echo "  Atendimentos: $ATENDIMENTO_COUNT passados + $HOJE_COUNT hoje + $FUTURO_COUNT futuros"
echo "  Lancamentos financeiros: $LANC_COUNT"
echo "  Folhas de pagamento: $COMP_ANTERIOR e $COMP_ATUAL"
echo ""
echo "  Situacoes criadas:"
echo "  - Carteirinhas vencidas"
echo "  - Carteirinhas vencendo em breve"
echo "  - Planos com pagamento atrasado (Funssest, Bluzz)"
echo "  - Colaboradores demitidos"
echo "  - Atendimentos em todos os status"
echo "  - Contas a pagar e receber pendentes"
echo "  - Lancamentos pagos e atrasados"
echo "=========================================="
