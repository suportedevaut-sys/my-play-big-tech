import axios from 'axios';

const client = axios.create({
  baseURL: process.env.EVO_URL,
  headers: { apikey: process.env.EVO_API_KEY },
  timeout: 15000,
});

const instance = process.env.EVO_INSTANCE;

export async function sendText(numero, texto) {
  const { data } = await client.post(`/message/sendText/${instance}`, {
    number: numero,
    text: texto,
  });
  return data;
}

export async function getBase64FromMedia(messageKey) {
  const { data } = await client.post(`/chat/getBase64FromMediaMessage/${instance}`, {
    message: { key: messageKey },
    convertToMp4: false,
  });
  return data?.base64 || data;
}
