const TWENTY_URL = process.env.TWENTY_URL || 'https://crm.logoschat.com.br/graphql';
const TWENTY_API_KEY = process.env.TWENTY_API_KEY || '';

async function query(q, variables = {}) {
  const res = await fetch(TWENTY_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${TWENTY_API_KEY}`,
    },
    body: JSON.stringify({ query: q, variables }),
  });
  const json = await res.json();
  if (json.errors) throw new Error(json.errors[0].message);
  return json.data;
}

async function buscarPessoaPorTelefone(telefone) {
  const data = await query(`
    query($filter: PersonFilterInput) {
      people(filter: $filter) {
        edges { node { id name { firstName lastName } } }
      }
    }
  `, { filter: { phones: { primaryPhoneNumber: { eq: telefone } } } });
  return data.people.edges[0]?.node || null;
}

async function criarPessoa(nome, telefone) {
  const partes = nome.trim().split(' ');
  const firstName = partes[0] || 'Contato';
  const lastName = partes.slice(1).join(' ') || '';

  const data = await query(`
    mutation($input: PersonCreateInput!) {
      createPerson(data: $input) { id name { firstName lastName } }
    }
  `, {
    input: {
      name: { firstName, lastName },
      phones: { primaryPhoneNumber: telefone, primaryPhoneCountryCode: 'BR' },
    },
  });
  return data.createPerson;
}

async function criarOportunidade(nome, pessoaId) {
  const data = await query(`
    mutation($input: OpportunityCreateInput!) {
      createOpportunity(data: $input) { id name stage }
    }
  `, {
    input: {
      name: `Lead - ${nome}`,
      stage: 'NEW',
      ...(pessoaId ? { pointOfContactId: pessoaId } : {}),
    },
  });
  return data.createOpportunity;
}

export async function registrarNovoLead(nome, telefone) {
  if (!TWENTY_API_KEY) return;

  let pessoa = await buscarPessoaPorTelefone(telefone);
  if (!pessoa) {
    pessoa = await criarPessoa(nome || 'Contato WhatsApp', telefone);
  }

  const oportunidade = await criarOportunidade(pessoa.name.firstName + ' ' + pessoa.name.lastName, pessoa.id);
  return { pessoa, oportunidade };
}
