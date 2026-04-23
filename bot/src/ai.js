// Entry point do cerebro do bot.
// A API publica (processar) permanece a mesma — server.js nao precisa mudar.
// Implementacao real esta em agents.js (arquitetura multi-agente com 3 chaves OpenAI).

export { processar } from './agents.js';
