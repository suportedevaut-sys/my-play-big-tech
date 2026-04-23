-- ============================
-- SEED DE DADOS DE TESTE - Clinica Karine
-- ============================

-- 1. TERAPEUTAS (20)
INSERT INTO terapeutas (nome, cpf, registro_conselho, telefone, email, ativo, valor_por_sessao, tipo_contrato, data_pagamento, created_at, updated_at) VALUES
('Ana Carolina Silva',     '11122233301', 'CREFITO-4/12345', '28999110001', 'ana.carolina@clinica.com',   true, 85.00, 'PJ', 'ULTIMO_DIA_UTIL', NOW(), NOW()),
('Bruno Oliveira Santos',  '11122233302', 'CREFITO-4/12346', '28999110002', 'bruno.oliveira@clinica.com', true, 90.00, 'PJ', 'DIA_5', NOW(), NOW()),
('Camila Ferreira Costa',  '11122233303', 'CREFITO-4/12347', '28999110003', 'camila.ferreira@clinica.com',true, 75.00, 'CLT','DIA_15', NOW(), NOW()),
('Daniel Rodrigues Lima',  '11122233304', 'CREFITO-4/12348', '28999110004', 'daniel.rodrigues@clinica.com',true,80.00, 'PJ', 'ULTIMO_DIA_UTIL', NOW(), NOW()),
('Eduarda Martins Souza',  '11122233305', 'CREFITO-4/12349', '28999110005', 'eduarda.martins@clinica.com',true, 70.00, 'CLT','DIA_7', NOW(), NOW()),
('Felipe Almeida Pereira', '11122233306', 'CREFITO-4/12350', '28999110006', 'felipe.almeida@clinica.com', true, 95.00, 'AUTONOMO','DIA_5', NOW(), NOW()),
('Gabriela Nascimento',    '11122233307', 'CREFITO-4/12351', '28999110007', 'gabriela.nasc@clinica.com',  true, 85.00, 'PJ', 'ULTIMO_DIA_UTIL', NOW(), NOW()),
('Henrique Barbosa',       '11122233308', 'CREFITO-4/12352', '28999110008', 'henrique.barbosa@clinica.com',true,72.00, 'CLT','DIA_15', NOW(), NOW()),
('Isabela Carvalho',       '11122233309', 'CREFITO-4/12353', '28999110009', 'isabela.carvalho@clinica.com',true,88.00, 'PJ', 'DIA_5', NOW(), NOW()),
('Joao Pedro Mendes',      '11122233310', 'CREFITO-4/12354', '28999110010', 'joao.pedro@clinica.com',     true,100.00,'AUTONOMO','ULTIMO_DIA_UTIL', NOW(), NOW()),
('Karla Ribeiro',          '11122233311', 'CREFITO-4/12355', '28999110011', 'karla.ribeiro@clinica.com',  true, 82.00, 'PJ', 'DIA_7', NOW(), NOW()),
('Lucas Goncalves',        '11122233312', 'CREFITO-4/12356', '28999110012', 'lucas.goncalves@clinica.com',true, 68.00, 'CLT','DIA_15', NOW(), NOW()),
('Marina Azevedo',         '11122233313', 'CREFITO-4/12357', '28999110013', 'marina.azevedo@clinica.com', true, 92.00, 'PJ', 'ULTIMO_DIA_UTIL', NOW(), NOW()),
('Nicolas Teixeira',       '11122233314', 'CRN-4/12358',     '28999110014', 'nicolas.teixeira@clinica.com',true,78.00, 'PJ', 'DIA_5', NOW(), NOW()),
('Olivia Campos',          '11122233315', 'CREFITO-4/12359', '28999110015', 'olivia.campos@clinica.com',  true, 65.00, 'CLT','DIA_15', NOW(), NOW()),
('Paulo Henrique Dias',    '11122233316', 'CREFITO-4/12360', '28999110016', 'paulo.henrique@clinica.com', true,105.00,'AUTONOMO','DIA_7', NOW(), NOW()),
('Rafaela Moreira',        '11122233317', 'CREFITO-4/12361', '28999110017', 'rafaela.moreira@clinica.com',true, 87.00, 'PJ', 'ULTIMO_DIA_UTIL', NOW(), NOW()),
('Sergio Lopes',           '11122233318', 'CREFITO-4/12362', '28999110018', 'sergio.lopes@clinica.com',   true, 70.00, 'CLT','DIA_15', NOW(), NOW()),
('Tatiana Vieira',         '11122233319', 'CRPp-16/12363',   '28999110019', 'tatiana.vieira@clinica.com', true, 83.00, 'PJ', 'DIA_5', NOW(), NOW()),
('Vinicius Araujo',        '11122233320', 'CREFITO-4/12364', '28999110020', 'vinicius.araujo@clinica.com',true, 90.00, 'PJ', 'ULTIMO_DIA_UTIL', NOW(), NOW())
ON CONFLICT (cpf) DO NOTHING;

-- 2. COLABORADORES (RH)
INSERT INTO colaboradores (terapeuta_id, tipo_contrato, valor_por_sessao, carga_horaria_semanal, data_admissao, data_pagamento, status, created_at, updated_at)
SELECT t.id, d.tipo, d.valor, d.carga, d.admissao, d.pgto, d.st, NOW(), NOW()
FROM terapeutas t
JOIN (VALUES
  ('11122233301', 'PJ',       85.00,  30, '2024-03-15'::date, 'ULTIMO_DIA_UTIL', 'ATIVO'),
  ('11122233302', 'PJ',       90.00,  40, '2024-06-01'::date, 'DIA_5',           'ATIVO'),
  ('11122233303', 'CLT',      75.00,  40, '2023-11-10'::date, 'DIA_15',          'ATIVO'),
  ('11122233304', 'PJ',       80.00,  30, '2024-01-20'::date, 'ULTIMO_DIA_UTIL', 'ATIVO'),
  ('11122233305', 'CLT',      70.00,  40, '2023-08-05'::date, 'DIA_7',           'ATIVO'),
  ('11122233306', 'AUTONOMO', 95.00,  20, '2024-09-01'::date, 'DIA_5',           'FERIAS'),
  ('11122233307', 'PJ',       85.00,  30, '2024-02-15'::date, 'ULTIMO_DIA_UTIL', 'ATIVO'),
  ('11122233308', 'CLT',      72.00,  40, '2023-05-10'::date, 'DIA_15',          'ATIVO'),
  ('11122233309', 'PJ',       88.00,  30, '2024-04-01'::date, 'DIA_5',           'ATIVO'),
  ('11122233310', 'AUTONOMO',100.00,  20, '2024-07-15'::date, 'ULTIMO_DIA_UTIL', 'ATIVO'),
  ('11122233311', 'PJ',       82.00,  30, '2024-05-20'::date, 'DIA_7',           'ATIVO'),
  ('11122233312', 'CLT',      68.00,  40, '2023-09-01'::date, 'DIA_15',          'ATIVO'),
  ('11122233313', 'PJ',       92.00,  30, '2024-08-10'::date, 'ULTIMO_DIA_UTIL', 'ATIVO'),
  ('11122233314', 'PJ',       78.00,  25, '2024-10-01'::date, 'DIA_5',           'ATIVO'),
  ('11122233315', 'CLT',      65.00,  40, '2023-07-15'::date, 'DIA_15',          'ATIVO'),
  ('11122233316', 'AUTONOMO',105.00,  20, '2024-11-01'::date, 'DIA_7',           'ATIVO'),
  ('11122233317', 'PJ',       87.00,  30, '2024-12-01'::date, 'ULTIMO_DIA_UTIL', 'ATIVO'),
  ('11122233318', 'CLT',      70.00,  40, '2023-10-20'::date, 'DIA_15',          'INATIVO'),
  ('11122233319', 'PJ',       83.00,  25, '2024-06-15'::date, 'DIA_5',           'ATIVO'),
  ('11122233320', 'PJ',       90.00,  30, '2025-01-10'::date, 'ULTIMO_DIA_UTIL', 'INATIVO')
) AS d(cpf_t, tipo, valor, carga, admissao, pgto, st)
ON t.cpf = d.cpf_t
WHERE NOT EXISTS (SELECT 1 FROM colaboradores c WHERE c.terapeuta_id = t.id);

-- Demitir 2
UPDATE colaboradores SET data_demissao = '2026-03-15' WHERE status = 'INATIVO' AND terapeuta_id = (SELECT id FROM terapeutas WHERE cpf = '11122233318');
UPDATE colaboradores SET data_demissao = '2026-02-28' WHERE status = 'INATIVO' AND terapeuta_id = (SELECT id FROM terapeutas WHERE cpf = '11122233320');

-- Dados bancarios dos colaboradores
INSERT INTO rh_dados_bancarios (colaborador_id, banco, agencia, conta, tipo_conta, pix)
SELECT c.id, d.banco, d.agencia, d.conta, 'CORRENTE', d.pix
FROM colaboradores c JOIN terapeutas t ON c.terapeuta_id = t.id
JOIN (VALUES
  ('11122233301', 'Itau',            '1234', '12345-6', 'ana.carolina@clinica.com'),
  ('11122233302', 'Bradesco',        '5678', '67890-1', 'bruno.oliveira@clinica.com'),
  ('11122233303', 'Banco do Brasil', '9012', '34567-8', '11122233303'),
  ('11122233304', 'Caixa',           '3456', '89012-3', 'daniel.rodrigues@clinica.com'),
  ('11122233305', 'Santander',       '7890', '45678-9', '28999110005'),
  ('11122233306', 'Nubank',          '0001', '01234-5', 'felipe.almeida@clinica.com'),
  ('11122233307', 'Inter',           '0001', '56789-0', 'gabriela.nasc@clinica.com'),
  ('11122233308', 'Sicoob',          '2345', '90123-4', '11122233308'),
  ('11122233309', 'Itau',            '6789', '23456-7', 'isabela.carvalho@clinica.com'),
  ('11122233310', 'Bradesco',        '0123', '78901-2', 'joao.pedro@clinica.com'),
  ('11122233311', 'Nubank',          '0001', '34567-1', '28999110011'),
  ('11122233312', 'Caixa',           '4567', '12345-9', 'lucas.goncalves@clinica.com'),
  ('11122233313', 'Santander',       '8901', '67890-3', 'marina.azevedo@clinica.com'),
  ('11122233314', 'Itau',            '2345', '01234-8', 'nicolas.teixeira@clinica.com'),
  ('11122233315', 'Banco do Brasil', '6789', '56789-2', '11122233315'),
  ('11122233316', 'Nubank',          '0001', '90123-7', 'paulo.henrique@clinica.com'),
  ('11122233317', 'Inter',           '0001', '23456-4', 'rafaela.moreira@clinica.com'),
  ('11122233318', 'Bradesco',        '3456', '78901-6', '28999110018'),
  ('11122233319', 'Sicoob',          '7890', '34567-5', 'tatiana.vieira@clinica.com'),
  ('11122233320', 'Itau',            '0123', '89012-1', 'vinicius.araujo@clinica.com')
) AS d(cpf_t, banco, agencia, conta, pix)
ON t.cpf = d.cpf_t
WHERE NOT EXISTS (SELECT 1 FROM rh_dados_bancarios db WHERE db.colaborador_id = c.id);

-- 3. PACIENTES (60)
INSERT INTO pacientes (nome, cpf, telefone, email, data_nascimento, endereco, ativo, status_financeiro, created_at, updated_at) VALUES
('Maria Helena Santos',       '10000000001', '28999200001', 'maria.helena@email.com',     '1962-03-15', 'Rua Santos, 123 - Cachoeiro/ES',         true, 'EM_DIA', NOW(), NOW()),
('Jose Carlos Oliveira',      '10000000002', '27999200002', 'jose.carlos@email.com',      '1955-07-22', 'Rua Oliveira, 456 - Cachoeiro/ES',       true, 'EM_DIA', NOW(), NOW()),
('Ana Paula Ferreira',        '10000000003', '28999200003', 'ana.paula@email.com',         '1978-11-08', 'Av Ferreira, 789 - Cachoeiro/ES',        true, 'EM_DIA', NOW(), NOW()),
('Pedro Augusto Lima',        '10000000004', '27999200004', 'pedro.augusto@email.com',     '1970-05-30', 'Rua Lima, 321 - Cachoeiro/ES',           true, 'EM_DIA', NOW(), NOW()),
('Lucia Fernanda Costa',      '10000000005', '28999200005', 'lucia.fernanda@email.com',    '1985-09-12', 'Rua Costa, 654 - Cachoeiro/ES',          true, 'EM_DIA', NOW(), NOW()),
('Antonio Roberto Silva',     '10000000006', '27999200006', 'antonio.roberto@email.com',   '1960-01-25', 'Rua Silva, 987 - Cachoeiro/ES',          true, 'EM_DIA', NOW(), NOW()),
('Sandra Regina Souza',       '10000000007', '28999200007', 'sandra.regina@email.com',     '1973-04-18', 'Rua Souza, 147 - Cachoeiro/ES',          true, 'EM_DIA', NOW(), NOW()),
('Francisco Jose Pereira',    '10000000008', '27999200008', 'francisco.jose@email.com',    '1950-08-03', 'Av Pereira, 258 - Cachoeiro/ES',         true, 'EM_DIA', NOW(), NOW()),
('Claudia Maria Rodrigues',   '10000000009', '28999200009', 'claudia.maria@email.com',     '1982-12-07', 'Rua Rodrigues, 369 - Cachoeiro/ES',      true, 'EM_DIA', NOW(), NOW()),
('Marcos Vinicius Almeida',   '10000000010', '27999200010', 'marcos.vinicius@email.com',   '1968-06-14', 'Rua Almeida, 741 - Cachoeiro/ES',        true, 'EM_DIA', NOW(), NOW()),
('Teresa Cristina Gomes',     '10000000011', '28999200011', 'teresa.cristina@email.com',   '1975-02-28', 'Rua Gomes, 852 - Cachoeiro/ES',          true, 'EM_DIA', NOW(), NOW()),
('Roberto Carlos Martins',    '10000000012', '27999200012', 'roberto.carlos@email.com',    '1958-10-20', 'Av Martins, 963 - Cachoeiro/ES',         true, 'EM_DIA', NOW(), NOW()),
('Vera Lucia Nascimento',     '10000000013', '28999200013', 'vera.lucia@email.com',        '1966-07-09', 'Rua Nascimento, 159 - Cachoeiro/ES',     true, 'EM_DIA', NOW(), NOW()),
('Geraldo Magela Barbosa',    '10000000014', '27999200014', 'geraldo.magela@email.com',    '1952-03-31', 'Rua Barbosa, 267 - Cachoeiro/ES',        true, 'EM_DIA', NOW(), NOW()),
('Rosangela Aparecida Araujo','10000000015', '28999200015', 'rosangela.ap@email.com',      '1980-08-16', 'Rua Araujo, 378 - Cachoeiro/ES',         true, 'EM_DIA', NOW(), NOW()),
('Sebastiao Luiz Ribeiro',    '10000000016', '27999200016', 'sebastiao.luiz@email.com',    '1948-11-05', 'Av Ribeiro, 489 - Cachoeiro/ES',         true, 'EM_DIA', NOW(), NOW()),
('Fatima Maria Carvalho',     '10000000017', '28999200017', 'fatima.maria@email.com',      '1971-04-22', 'Rua Carvalho, 591 - Cachoeiro/ES',       true, 'EM_DIA', NOW(), NOW()),
('Manoel Henrique Dias',      '10000000018', '27999200018', 'manoel.henrique@email.com',   '1963-09-13', 'Rua Dias, 612 - Cachoeiro/ES',           true, 'EM_DIA', NOW(), NOW()),
('Eliane Cristina Moreira',   '10000000019', '28999200019', 'eliane.cristina@email.com',   '1977-01-07', 'Rua Moreira, 723 - Cachoeiro/ES',        true, 'EM_DIA', NOW(), NOW()),
('Joaquim Francisco Teixeira','10000000020', '27999200020', 'joaquim.francisco@email.com', '1956-06-28', 'Av Teixeira, 834 - Cachoeiro/ES',        true, 'EM_DIA', NOW(), NOW()),
('Neusa Maria Campos',        '10000000021', '28999200021', 'neusa.maria@email.com',       '1965-12-11', 'Rua Campos, 945 - Cachoeiro/ES',         true, 'EM_DIA', NOW(), NOW()),
('Carlos Eduardo Vieira',     '10000000022', '27999200022', 'carlos.eduardo@email.com',    '1983-05-19', 'Rua Vieira, 156 - Cachoeiro/ES',         true, 'EM_DIA', NOW(), NOW()),
('Marlene Aparecida Lopes',   '10000000023', '28999200023', 'marlene.aparecida@email.com', '1972-10-02', 'Rua Lopes, 267 - Cachoeiro/ES',          true, 'EM_DIA', NOW(), NOW()),
('Joao Batista Mendes',       '10000000024', '27999200024', 'joao.batista@email.com',      '1959-02-14', 'Av Mendes, 378 - Cachoeiro/ES',          true, 'EM_DIA', NOW(), NOW()),
('Ivone Maria Azevedo',       '10000000025', '28999200025', 'ivone.maria@email.com',       '1974-07-26', 'Rua Azevedo, 489 - Cachoeiro/ES',        true, 'EM_DIA', NOW(), NOW()),
('Luiz Fernando Goncalves',   '10000000026', '27999200026', 'luiz.fernando@email.com',     '1961-03-08', 'Rua Goncalves, 591 - Cachoeiro/ES',      true, 'EM_DIA', NOW(), NOW()),
('Sonia Maria Correia',       '10000000027', '28999200027', 'sonia.maria@email.com',       '1979-08-21', 'Rua Correia, 612 - Cachoeiro/ES',        true, 'EM_DIA', NOW(), NOW()),
('Valdir Jose Nunes',         '10000000028', '27999200028', 'valdir.jose@email.com',       '1954-01-03', 'Av Nunes, 723 - Cachoeiro/ES',           true, 'EM_DIA', NOW(), NOW()),
('Rosemary Silva Santos',     '10000000029', '28999200029', 'rosemary.silva@email.com',    '1981-06-15', 'Rua Santos, 834 - Cachoeiro/ES',         true, 'EM_DIA', NOW(), NOW()),
('Ademir Luiz Ferreira',      '10000000030', '27999200030', 'ademir.luiz@email.com',       '1967-11-27', 'Rua Ferreira, 945 - Cachoeiro/ES',       true, 'EM_DIA', NOW(), NOW()),
('Ines Maria Oliveira',       '10000000031', '28999200031', 'ines.maria@email.com',        '1976-04-09', 'Rua Oliveira, 111 - Cachoeiro/ES',       true, 'EM_DIA', NOW(), NOW()),
('Nilton Cesar Costa',        '10000000032', '27999200032', 'nilton.cesar@email.com',      '1963-09-22', 'Rua Costa, 222 - Cachoeiro/ES',          true, 'EM_DIA', NOW(), NOW()),
('Conceicao Aparecida Lima',  '10000000033', '28999200033', 'conceicao.ap@email.com',      '1957-02-04', 'Av Lima, 333 - Cachoeiro/ES',            true, 'EM_DIA', NOW(), NOW()),
('Edson Roberto Souza',       '10000000034', '27999200034', 'edson.roberto@email.com',     '1969-07-16', 'Rua Souza, 444 - Cachoeiro/ES',          true, 'EM_DIA', NOW(), NOW()),
('Dalva Maria Pereira',       '10000000035', '28999200035', 'dalva.maria@email.com',       '1951-12-28', 'Rua Pereira, 555 - Cachoeiro/ES',        true, 'EM_DIA', NOW(), NOW()),
('Adilson Carlos Rodrigues',  '10000000036', '27999200036', 'adilson.carlos@email.com',    '1964-05-10', 'Av Rodrigues, 666 - Cachoeiro/ES',       true, 'EM_DIA', NOW(), NOW()),
('Sueli Aparecida Almeida',   '10000000037', '28999200037', 'sueli.aparecida@email.com',   '1978-10-23', 'Rua Almeida, 777 - Cachoeiro/ES',        true, 'EM_DIA', NOW(), NOW()),
('Nelson Jose Gomes',         '10000000038', '27999200038', 'nelson.jose@email.com',       '1960-03-05', 'Rua Gomes, 888 - Cachoeiro/ES',          true, 'EM_DIA', NOW(), NOW()),
('Angela Maria Martins',      '10000000039', '28999200039', 'angela.maria@email.com',      '1975-08-17', 'Av Martins, 999 - Cachoeiro/ES',         true, 'EM_DIA', NOW(), NOW()),
('Claudio Roberto Nascimento','10000000040', '27999200040', 'claudio.roberto@email.com',   '1962-01-29', 'Rua Nascimento, 101 - Cachoeiro/ES',     true, 'EM_DIA', NOW(), NOW()),
('Marcia Helena Barbosa',     '10000000041', '28999200041', 'marcia.helena@email.com',     '1980-06-11', 'Rua Barbosa, 202 - Cachoeiro/ES',        true, 'INADIMPLENTE', NOW(), NOW()),
('Wilson Luiz Araujo',        '10000000042', '27999200042', 'wilson.luiz@email.com',       '1953-11-24', 'Av Araujo, 303 - Cachoeiro/ES',          true, 'EM_DIA', NOW(), NOW()),
('Denise Cristina Ribeiro',   '10000000043', '28999200043', 'denise.cristina@email.com',   '1971-04-06', 'Rua Ribeiro, 404 - Cachoeiro/ES',        true, 'EM_DIA', NOW(), NOW()),
('Osvaldo Jose Carvalho',     '10000000044', '27999200044', 'osvaldo.jose@email.com',      '1966-09-18', 'Rua Carvalho, 505 - Cachoeiro/ES',       true, 'EM_DIA', NOW(), NOW()),
('Raquel Maria Dias',         '10000000045', '28999200045', 'raquel.maria@email.com',      '1984-02-01', 'Av Dias, 606 - Cachoeiro/ES',            true, 'EM_DIA', NOW(), NOW()),
('Jorge Luiz Moreira',        '10000000046', '27999200046', 'jorge.luiz@email.com',        '1958-07-13', 'Rua Moreira, 707 - Cachoeiro/ES',        true, 'INADIMPLENTE', NOW(), NOW()),
('Elisa Fernanda Teixeira',   '10000000047', '28999200047', 'elisa.fernanda@email.com',    '1973-12-25', 'Rua Teixeira, 808 - Cachoeiro/ES',       true, 'EM_DIA', NOW(), NOW()),
('Ailton Roberto Campos',     '10000000048', '27999200048', 'ailton.roberto@email.com',    '1965-05-07', 'Av Campos, 909 - Cachoeiro/ES',          true, 'EM_DIA', NOW(), NOW()),
('Noemia Aparecida Vieira',   '10000000049', '28999200049', 'noemia.aparecida@email.com',  '1977-10-19', 'Rua Vieira, 110 - Cachoeiro/ES',         true, 'EM_DIA', NOW(), NOW()),
('Renato Jose Lopes',         '10000000050', '27999200050', 'renato.jose@email.com',       '1961-03-01', 'Rua Lopes, 220 - Cachoeiro/ES',          true, 'EM_DIA', NOW(), NOW()),
('Celina Maria Mendes',       '10000000051', '28999200051', 'celina.maria@email.com',      '1970-08-14', 'Av Mendes, 330 - Cachoeiro/ES',          true, 'EM_DIA', NOW(), NOW()),
('Gilberto Carlos Azevedo',   '10000000052', '27999200052', 'gilberto.carlos@email.com',   '1956-01-26', 'Rua Azevedo, 440 - Cachoeiro/ES',        true, 'EM_DIA', NOW(), NOW()),
('Helena Cristina Goncalves', '10000000053', '28999200053', 'helena.cristina@email.com',   '1983-06-08', 'Rua Goncalves, 550 - Cachoeiro/ES',      true, 'EM_DIA', NOW(), NOW()),
('Laercio Luiz Correia',      '10000000054', '27999200054', 'laercio.luiz@email.com',      '1968-11-20', 'Av Correia, 660 - Cachoeiro/ES',         true, 'EM_DIA', NOW(), NOW()),
('Aurora Maria Nunes',        '10000000055', '28999200055', 'aurora.maria@email.com',      '1974-04-02', 'Rua Nunes, 770 - Cachoeiro/ES',          true, 'EM_DIA', NOW(), NOW()),
('Reginaldo Jose Santos',     '10000000056', '27999200056', 'reginaldo.jose@email.com',    '1959-09-15', 'Rua Santos, 880 - Cachoeiro/ES',         true, 'EM_DIA', NOW(), NOW()),
('Zelia Aparecida Ferreira',  '10000000057', '28999200057', 'zelia.aparecida@email.com',   '1976-02-27', 'Av Ferreira, 990 - Cachoeiro/ES',        true, 'EM_DIA', NOW(), NOW()),
('Benedito Carlos Oliveira',  '10000000058', '27999200058', 'benedito.carlos@email.com',   '1952-07-10', 'Rua Oliveira, 112 - Cachoeiro/ES',       true, 'EM_DIA', NOW(), NOW()),
('Odete Maria Costa',         '10000000059', '28999200059', 'odete.maria@email.com',       '1981-12-22', 'Rua Costa, 223 - Cachoeiro/ES',          true, 'EM_DIA', NOW(), NOW()),
('Erivaldo Jose Lima',        '10000000060', '27999200060', 'erivaldo.jose@email.com',     '1964-05-04', 'Av Lima, 334 - Cachoeiro/ES',            true, 'EM_DIA', NOW(), NOW())
ON CONFLICT (cpf) DO NOTHING;

-- 4. VINCULAR PLANOS
-- Unimed (pacientes 16-22 + 58-60)
INSERT INTO paciente_planos (paciente_id, plano_saude_id, numero_carteirinha, validade_carteirinha, plano_principal)
SELECT p.id, 2, '30214700' || LPAD(p.id::text, 4, '0'), '2027-06-30'::date, true
FROM pacientes p WHERE p.cpf IN ('10000000016','10000000017','10000000018','10000000019','10000000020','10000000021','10000000022','10000000058','10000000059','10000000060')
AND NOT EXISTS (SELECT 1 FROM paciente_planos pp WHERE pp.paciente_id = p.id);

-- Nova Saude (pacientes 23-29)
INSERT INTO paciente_planos (paciente_id, plano_saude_id, numero_carteirinha, validade_carteirinha, plano_principal)
SELECT p.id, 3, 'NS' || LPAD(p.id::text, 10, '0'), '2027-06-30'::date, true
FROM pacientes p WHERE p.cpf IN ('10000000023','10000000024','10000000025','10000000026','10000000027','10000000028','10000000029')
AND NOT EXISTS (SELECT 1 FROM paciente_planos pp WHERE pp.paciente_id = p.id);

-- Petrobras (pacientes 30-36)
INSERT INTO paciente_planos (paciente_id, plano_saude_id, numero_carteirinha, validade_carteirinha, plano_principal)
SELECT p.id, 4, 'PBR' || LPAD(p.id::text, 9, '0'), '2027-06-30'::date, true
FROM pacientes p WHERE p.cpf IN ('10000000030','10000000031','10000000032','10000000033','10000000034','10000000035','10000000036')
AND NOT EXISTS (SELECT 1 FROM paciente_planos pp WHERE pp.paciente_id = p.id);

-- ArcelorMittal (pacientes 37-43)
INSERT INTO paciente_planos (paciente_id, plano_saude_id, numero_carteirinha, validade_carteirinha, plano_principal)
SELECT p.id, 5, 'AM' || LPAD(p.id::text, 10, '0'), '2027-06-30'::date, true
FROM pacientes p WHERE p.cpf IN ('10000000037','10000000038','10000000039','10000000040','10000000041','10000000042','10000000043')
AND NOT EXISTS (SELECT 1 FROM paciente_planos pp WHERE pp.paciente_id = p.id);

-- Funssest (pacientes 44-50, algumas carteirinhas vencidas)
INSERT INTO paciente_planos (paciente_id, plano_saude_id, numero_carteirinha, validade_carteirinha, plano_principal)
SELECT p.id, 6, 'FUN' || LPAD(p.id::text, 9, '0'),
  CASE
    WHEN p.cpf = '10000000044' THEN '2026-01-15'::date
    WHEN p.cpf = '10000000045' THEN '2026-05-01'::date
    ELSE '2027-06-30'::date
  END, true
FROM pacientes p WHERE p.cpf IN ('10000000044','10000000045','10000000046','10000000047','10000000048','10000000049','10000000050')
AND NOT EXISTS (SELECT 1 FROM paciente_planos pp WHERE pp.paciente_id = p.id);

-- Bluzz (pacientes 51-57, uma vencida)
INSERT INTO paciente_planos (paciente_id, plano_saude_id, numero_carteirinha, validade_carteirinha, plano_principal)
SELECT p.id, 7, 'BLZ' || LPAD(p.id::text, 9, '0'),
  CASE WHEN p.cpf = '10000000051' THEN '2026-02-10'::date ELSE '2027-06-30'::date END, true
FROM pacientes p WHERE p.cpf IN ('10000000051','10000000052','10000000053','10000000054','10000000055','10000000056','10000000057')
AND NOT EXISTS (SELECT 1 FROM paciente_planos pp WHERE pp.paciente_id = p.id);

-- 5. ATENDIMENTOS
DO $$
DECLARE
  dia DATE;
  hora TIME;
  t_id BIGINT;
  p_id BIGINT;
  pp_id BIGINT;
  horarios TIME[] := ARRAY['08:00','08:30','09:00','09:30','10:00','10:30','11:00','11:30','13:00','13:30','14:00','14:30','15:00','15:30','16:00','16:30'];
  t_ids BIGINT[];
  p_ids BIGINT[];
  num_atend INT;
  i INT;
  dow INT;
BEGIN
  SELECT array_agg(id ORDER BY id) INTO t_ids FROM terapeutas WHERE ativo = true;
  SELECT array_agg(id ORDER BY id) INTO p_ids FROM pacientes WHERE ativo = true;

  -- Ultimos 45 dias (realizados)
  FOR d IN 1..45 LOOP
    dia := CURRENT_DATE - d;
    dow := EXTRACT(DOW FROM dia)::int;
    IF dow = 0 OR dow = 6 THEN CONTINUE; END IF;

    num_atend := 8 + floor(random() * 8)::int;
    FOR i IN 1..num_atend LOOP
      t_id := t_ids[1 + floor(random() * array_length(t_ids, 1))::int];
      p_id := p_ids[1 + floor(random() * array_length(p_ids, 1))::int];
      hora := horarios[1 + floor(random() * array_length(horarios, 1))::int];
      SELECT pp.id INTO pp_id FROM paciente_planos pp WHERE pp.paciente_id = p_id LIMIT 1;

      INSERT INTO atendimentos (paciente_id, paciente_plano_id, terapeuta_id, data_hora, status, created_at, updated_at, version)
      VALUES (p_id, pp_id, t_id, dia + hora, 'REALIZADO', NOW(), NOW(), 0);
    END LOOP;
  END LOOP;

  -- Hoje (14 atendimentos em varios status)
  FOR i IN 1..14 LOOP
    t_id := t_ids[1 + (i % array_length(t_ids, 1))];
    p_id := p_ids[1 + floor(random() * array_length(p_ids, 1))::int];
    hora := horarios[1 + ((i-1) % array_length(horarios, 1))];
    SELECT pp.id INTO pp_id FROM paciente_planos pp WHERE pp.paciente_id = p_id LIMIT 1;

    INSERT INTO atendimentos (paciente_id, paciente_plano_id, terapeuta_id, data_hora, status, created_at, updated_at, version)
    VALUES (p_id, pp_id, t_id, CURRENT_DATE + hora,
      CASE
        WHEN i <= 3 THEN 'AGENDADO'
        WHEN i <= 6 THEN 'CONFIRMADO'
        WHEN i <= 9 THEN 'REALIZADO'
        WHEN i = 10 THEN 'CANCELADO'
        ELSE 'AGENDADO'
      END, NOW(), NOW(), 0);
  END LOOP;

  -- Futuros (7 dias)
  FOR d IN 1..7 LOOP
    dia := CURRENT_DATE + d;
    dow := EXTRACT(DOW FROM dia)::int;
    IF dow = 0 OR dow = 6 THEN CONTINUE; END IF;

    num_atend := 6 + floor(random() * 6)::int;
    FOR i IN 1..num_atend LOOP
      t_id := t_ids[1 + floor(random() * array_length(t_ids, 1))::int];
      p_id := p_ids[1 + floor(random() * array_length(p_ids, 1))::int];
      hora := horarios[1 + floor(random() * array_length(horarios, 1))::int];
      SELECT pp.id INTO pp_id FROM paciente_planos pp WHERE pp.paciente_id = p_id LIMIT 1;

      INSERT INTO atendimentos (paciente_id, paciente_plano_id, terapeuta_id, data_hora, status, created_at, updated_at, version)
      VALUES (p_id, pp_id, t_id, dia + hora, 'AGENDADO', NOW(), NOW(), 0);
    END LOOP;
  END LOOP;
END $$;

-- 6. LANCAMENTOS FINANCEIROS
INSERT INTO lancamentos (tipo, categoria_id, descricao, valor, data_vencimento, status, plano_saude_id, created_at, updated_at) VALUES
('ENTRADA', 2, 'Recebimento Unimed - 01/2026',          4850.00, '2026-02-15', 'PAGO',     2, NOW(), NOW()),
('ENTRADA', 2, 'Recebimento Nova Saude - 01/2026',      3200.00, '2026-02-15', 'PAGO',     3, NOW(), NOW()),
('ENTRADA', 2, 'Recebimento Petrobras - 01/2026',       5100.00, '2026-02-15', 'PAGO',     4, NOW(), NOW()),
('ENTRADA', 2, 'Recebimento ArcelorMittal - 01/2026',   3800.00, '2026-02-15', 'PAGO',     5, NOW(), NOW()),
('ENTRADA', 2, 'Recebimento Funssest - 01/2026',        3200.00, '2026-03-10', 'ATRASADO', 6, NOW(), NOW()),
('ENTRADA', 2, 'Recebimento Bluzz - 01/2026',           2800.00, '2026-03-15', 'ATRASADO', 7, NOW(), NOW()),
('ENTRADA', 2, 'Recebimento Unimed - 02/2026',          5200.00, '2026-03-15', 'PAGO',     2, NOW(), NOW()),
('ENTRADA', 2, 'Recebimento Nova Saude - 02/2026',      3400.00, '2026-03-15', 'PAGO',     3, NOW(), NOW()),
('ENTRADA', 2, 'Recebimento Petrobras - 02/2026',       4800.00, '2026-03-15', 'PAGO',     4, NOW(), NOW()),
('ENTRADA', 2, 'Recebimento ArcelorMittal - 02/2026',   3600.00, '2026-03-15', 'PAGO',     5, NOW(), NOW()),
('ENTRADA', 2, 'Recebimento Funssest - 02/2026',        3500.00, '2026-04-10', 'PENDENTE', 6, NOW(), NOW()),
('ENTRADA', 2, 'Recebimento Bluzz - 02/2026',           2900.00, '2026-04-15', 'PENDENTE', 7, NOW(), NOW()),
('ENTRADA', 2, 'Recebimento Unimed - 03/2026',          4950.00, '2026-04-15', 'PENDENTE', 2, NOW(), NOW()),
('ENTRADA', 2, 'Recebimento Nova Saude - 03/2026',      3300.00, '2026-04-15', 'PENDENTE', 3, NOW(), NOW()),
('ENTRADA', 2, 'Recebimento Petrobras - 03/2026',       5300.00, '2026-04-20', 'PENDENTE', 4, NOW(), NOW()),
('ENTRADA', 2, 'Recebimento ArcelorMittal - 03/2026',   3700.00, '2026-04-15', 'PENDENTE', 5, NOW(), NOW()),
('SAIDA', 5, 'Aluguel imovel - 02/2026',    5500.00, '2026-02-10', 'PAGO', NULL, NOW(), NOW()),
('SAIDA', 7, 'Energia eletrica - 02/2026',   890.00, '2026-02-20', 'PAGO', NULL, NOW(), NOW()),
('SAIDA', 7, 'Conta de agua - 02/2026',      320.00, '2026-02-15', 'PAGO', NULL, NOW(), NOW()),
('SAIDA', 7, 'Internet fibra - 02/2026',     249.90, '2026-02-25', 'PAGO', NULL, NOW(), NOW()),
('SAIDA', 5, 'Aluguel imovel - 03/2026',    5500.00, '2026-03-10', 'PAGO', NULL, NOW(), NOW()),
('SAIDA', 7, 'Energia eletrica - 03/2026',  1050.00, '2026-03-20', 'PAGO', NULL, NOW(), NOW()),
('SAIDA', 7, 'Conta de agua - 03/2026',      340.00, '2026-03-15', 'PAGO', NULL, NOW(), NOW()),
('SAIDA', 7, 'Internet fibra - 03/2026',     249.90, '2026-03-25', 'PAGO', NULL, NOW(), NOW()),
('SAIDA', 5, 'Aluguel imovel - 04/2026',    5500.00, '2026-04-10', 'PENDENTE', NULL, NOW(), NOW()),
('SAIDA', 7, 'Energia eletrica - 04/2026',   970.00, '2026-04-20', 'PENDENTE', NULL, NOW(), NOW()),
('SAIDA', 7, 'Conta de agua - 04/2026',      310.00, '2026-04-15', 'PENDENTE', NULL, NOW(), NOW()),
('SAIDA', 7, 'Internet fibra - 04/2026',     249.90, '2026-04-25', 'PENDENTE', NULL, NOW(), NOW()),
('SAIDA', 6, 'Cloro para piscina',           380.00, '2026-03-05', 'PAGO', NULL, NOW(), NOW()),
('SAIDA', 6, 'Toalhas novas (20 unid)',      450.00, '2026-03-12', 'PAGO', NULL, NOW(), NOW()),
('SAIDA', 6, 'Material de escritorio',       185.00, '2026-03-18', 'PAGO', NULL, NOW(), NOW()),
('SAIDA', 6, 'Produtos de limpeza',          290.00, '2026-02-28', 'PAGO', NULL, NOW(), NOW()),
('SAIDA', 6, 'Manutencao equipamento piscina',650.00,'2026-04-02', 'PAGO', NULL, NOW(), NOW()),
('SAIDA', 6, 'Bolas suicas (10 unid)',       320.00, '2026-03-25', 'PAGO', NULL, NOW(), NOW()),
('SAIDA', 6, 'Colchonetes pilates',          480.00, '2026-02-15', 'PAGO', NULL, NOW(), NOW()),
('SAIDA', 6, 'Flutuadores aquaticos',        220.00, '2026-04-08', 'PAGO', NULL, NOW(), NOW()),
('ENTRADA', 1, 'Receitas particulares - fev/2026', 6800.00, '2026-02-28', 'PAGO', NULL, NOW(), NOW()),
('ENTRADA', 1, 'Receitas particulares - mar/2026', 7200.00, '2026-03-31', 'PAGO', NULL, NOW(), NOW()),
('ENTRADA', 3, 'Locacao sala para evento',         1500.00, '2026-03-20', 'PAGO', NULL, NOW(), NOW());

-- RESUMO
SELECT '--- RESUMO ---' AS info
UNION ALL SELECT 'Terapeutas: ' || COUNT(*)::text FROM terapeutas
UNION ALL SELECT 'Colaboradores: ' || COUNT(*)::text FROM colaboradores
UNION ALL SELECT 'Pacientes: ' || COUNT(*)::text FROM pacientes
UNION ALL SELECT 'Pacientes c/ plano: ' || COUNT(*)::text FROM paciente_planos
UNION ALL SELECT 'Atendimentos: ' || COUNT(*)::text FROM atendimentos
UNION ALL SELECT 'Lancamentos: ' || COUNT(*)::text FROM lancamentos;
