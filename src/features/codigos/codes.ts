/** Código Q no uso habitual do rádio operacional. O emprego de alguns códigos varia entre corporações. */
export type Fala = { quem: 'base' | 'agente'; texto: string };
export type Code = {
  code: string; meaning: string; say: string;
  /** Quando usar, em uma frase. */
  use: string;
  /** Conversa de exemplo, na ordem em que se fala. */
  talk: Fala[];
};
export const GROUPS: { id: string; name: string; codes: Code[] }[] = [
  { id: 'escuta', name: 'Escuta e resposta', codes: [
    { code: 'QAP', meaning: 'Na escuta', say: 'Posto 2, QAP?', use: 'Para saber se o outro posto está ouvindo, ou avisar que você está.', talk: [{ quem: 'base', texto: 'Posto 2, QAP?' }, { quem: 'agente', texto: 'QAP, base. Prossiga.' }] },
    { code: 'QSL', meaning: 'Entendido, confirmado', say: 'QSL, a caminho.', use: 'Para confirmar que recebeu e entendeu a mensagem.', talk: [{ quem: 'base', texto: 'Posto 2, reforce o portão às 21 horas.' }, { quem: 'agente', texto: 'QSL, base. Portão às 21 horas.' }] },
    { code: 'QRV', meaning: 'Pronto para receber, à disposição', say: 'QRV, pode prosseguir.', use: 'Para avisar que está pronto e à disposição.', talk: [{ quem: 'base', texto: 'Posto 3, situação?' }, { quem: 'agente', texto: 'Posto 3 QRV, base. Pode prosseguir.' }] },
    { code: 'QRX', meaning: 'Aguarde um momento', say: 'QRX, já retorno.', use: 'Para pedir que esperem um instante.', talk: [{ quem: 'base', texto: 'Posto 1, confirme a contagem.' }, { quem: 'agente', texto: 'QRX, base, terminando a conferência.' }, { quem: 'agente', texto: 'Contagem confirmada, base.' }] },
    { code: 'QSM', meaning: 'Repita a mensagem', say: 'QSM, não copiei.', use: 'Quando a mensagem não chegou inteira.', talk: [{ quem: 'base', texto: 'Desloque para o alojamento.' }, { quem: 'agente', texto: 'QSM, base. Não copiei o número.' }, { quem: 'base', texto: 'Alojamento 3, repito, alojamento 3.' }] },
    { code: 'QRL', meaning: 'Estou ocupado', say: 'QRL no momento.', use: 'Quando você está ocupado e não pode atender agora.', talk: [{ quem: 'base', texto: 'Posto 4, pode apoiar a entrada?' }, { quem: 'agente', texto: 'Estou QRL, base. Acompanhando atendimento.' }] },
  ] },
  { id: 'sinal', name: 'Transmissão e sinal', codes: [
    { code: 'QSA', meaning: 'Intensidade do sinal, de 1 a 5', say: 'Seu sinal é QSA 5.', use: 'Para informar a força do sinal, de 1 a 5.', talk: [{ quem: 'agente', texto: 'Base, como está meu QSA?' }, { quem: 'base', texto: 'QSA 5, posto 2. Sinal forte.' }] },
    { code: 'QRK', meaning: 'Clareza da voz, de 1 a 5', say: 'QRK 3, falhando.', use: 'Para informar se a voz chega clara, de 1 a 5.', talk: [{ quem: 'agente', texto: 'Base, qual o meu QRK?' }, { quem: 'base', texto: 'QRK 3, sua voz está falhando.' }] },
    { code: 'QRM', meaning: 'Interferência na transmissão', say: 'Muito QRM no canal.', use: 'Quando há interferência no canal.', talk: [{ quem: 'agente', texto: 'Base, muito QRM neste canal.' }, { quem: 'base', texto: 'QSL. Vamos trocar de canal.' }] },
    { code: 'QRS', meaning: 'Fale mais devagar', say: 'QRS, por favor.', use: 'Para pedir que falem mais devagar.', talk: [{ quem: 'base', texto: 'Anote os dados do veículo.' }, { quem: 'agente', texto: 'QRS, base, estou anotando.' }] },
    { code: 'QSY', meaning: 'Mudar de canal ou frequência', say: 'QSY para o canal 2.', use: 'Para mudar de canal ou frequência.', talk: [{ quem: 'base', texto: 'Todos os postos, QSY para o canal 2.' }, { quem: 'agente', texto: 'QSL, posto 1 no canal 2.' }] },
    { code: 'QRT', meaning: 'Encerrar a transmissão', say: 'QRT, fim de contato.', use: 'Para encerrar a transmissão.', talk: [{ quem: 'agente', texto: 'Base, ronda concluída. Posso ficar QRT?' }, { quem: 'base', texto: 'QSL, QRT às 6 horas.' }] },
  ] },
  { id: 'ocorrencia', name: 'Ocorrência e apoio', codes: [
    { code: 'QRU', meaning: 'Ocorrência ou problema', say: 'Sem QRU no setor.', use: 'Para perguntar ou informar se há ocorrência.', talk: [{ quem: 'base', texto: 'Posto 3, algum QRU no setor?' }, { quem: 'agente', texto: 'Sem QRU, base. Setor tranquilo.' }] },
    { code: 'QRR', meaning: 'Pedido de apoio urgente', say: 'QRR no alojamento 3!', use: 'Só em emergência: pede apoio imediato.', talk: [{ quem: 'agente', texto: 'QRR! QRR no alojamento 3!' }, { quem: 'base', texto: 'QSL, apoio a caminho. Mantenha a escuta.' }] },
    { code: 'QTA', meaning: 'Cancele a última mensagem', say: 'QTA, informação errada.', use: 'Para cancelar a mensagem anterior.', talk: [{ quem: 'agente', texto: 'Base, QTA na última mensagem.' }, { quem: 'base', texto: 'QSL, mensagem cancelada.' }] },
    { code: 'QTC', meaning: 'Mensagem ou informação a passar', say: 'Tenho um QTC para o posto 1.', use: 'Quando você tem uma informação para passar.', talk: [{ quem: 'base', texto: 'Posto 1, tenho um QTC.' }, { quem: 'agente', texto: 'Prossiga com o QTC, base.' }] },
    { code: 'QSP', meaning: 'Retransmitir, fazer a ponte', say: 'Faça o QSP para a base.', use: 'Para pedir que alguém retransmita a mensagem.', talk: [{ quem: 'agente', texto: 'Posto 2, faça o QSP para a base.' }, { quem: 'base', texto: 'Base na escuta, posto 2. Pode passar.' }] },
    { code: 'QSO', meaning: 'Contato direto, conversa', say: 'Preciso de um QSO pessoal.', use: 'Para pedir contato direto com alguém.', talk: [{ quem: 'agente', texto: 'Base, preciso de um QSO com o supervisor.' }, { quem: 'base', texto: 'QSL, ele vai ao seu encontro.' }] },
  ] },
  { id: 'local', name: 'Identificação, local e hora', codes: [
    { code: 'QRA', meaning: 'Nome ou identificação de quem fala', say: 'Informe seu QRA.', use: 'Para perguntar ou dizer o nome de quem fala.', talk: [{ quem: 'base', texto: 'Informe seu QRA.' }, { quem: 'agente', texto: 'QRA Marina, posto 2.' }] },
    { code: 'QRZ', meaning: 'Quem está chamando?', say: 'QRZ? Identifique-se.', use: 'Quando você não sabe quem está chamando.', talk: [{ quem: 'agente', texto: 'Base, base.' }, { quem: 'base', texto: 'QRZ? Identifique-se.' }, { quem: 'agente', texto: 'Posto 4, base.' }] },
    { code: 'QTH', meaning: 'Localização', say: 'Qual o seu QTH?', use: 'Para perguntar ou informar onde você está.', talk: [{ quem: 'base', texto: 'Posto 2, qual o seu QTH?' }, { quem: 'agente', texto: 'Meu QTH é o pátio central.' }] },
    { code: 'QTI', meaning: 'Deslocamento, a caminho de', say: 'QTI para o portão.', use: 'Para informar que está em deslocamento.', talk: [{ quem: 'base', texto: 'Viatura 1, qual o seu destino?' }, { quem: 'agente', texto: 'QTI para o portão principal.' }] },
    { code: 'QTR', meaning: 'Hora certa', say: 'Informe o QTR.', use: 'Para perguntar ou informar a hora certa.', talk: [{ quem: 'agente', texto: 'Base, informe o QTR.' }, { quem: 'base', texto: 'QTR, 22 horas e 15 minutos.' }] },
  ] },
];

export const ALL: Code[] = GROUPS.flatMap((g) => g.codes);
const LETRAS: Record<string, string> = { A: 'á', C: 'cê', H: 'agá', I: 'i', K: 'cá', L: 'éle', M: 'ême', O: 'ó', P: 'pê', Q: 'quê', R: 'érre', S: 'ésse', T: 'tê', U: 'ú', V: 'vê', X: 'xis', Y: 'ípsilon', Z: 'zê' };
/** Troca cada código pelas letras faladas, para a voz do aparelho não tentar ler "QAP" como palavra. */
export const pronuncia = (s: string) => s.replace(/\bQ[A-Z]{2}\b/g, (c) => [...c].map((l) => LETRAS[l] ?? l).join(' '));
