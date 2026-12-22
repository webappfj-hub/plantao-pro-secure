/** Código Q no uso habitual do rádio operacional. O emprego de alguns códigos varia entre corporações. */
export type Code = { code: string; meaning: string; say: string };
export const GROUPS: { id: string; name: string; codes: Code[] }[] = [
  { id: 'escuta', name: 'Escuta e resposta', codes: [
    { code: 'QAP', meaning: 'Na escuta', say: 'Posto 2, QAP?' },
    { code: 'QSL', meaning: 'Entendido, confirmado', say: 'QSL, a caminho.' },
    { code: 'QRV', meaning: 'Pronto para receber, à disposição', say: 'QRV, pode prosseguir.' },
    { code: 'QRX', meaning: 'Aguarde um momento', say: 'QRX, já retorno.' },
    { code: 'QSM', meaning: 'Repita a mensagem', say: 'QSM, não copiei.' },
    { code: 'QRL', meaning: 'Estou ocupado', say: 'QRL no momento.' },
  ] },
  { id: 'sinal', name: 'Transmissão e sinal', codes: [
    { code: 'QSA', meaning: 'Intensidade do sinal, de 1 a 5', say: 'Seu sinal é QSA 5.' },
    { code: 'QRK', meaning: 'Clareza da voz, de 1 a 5', say: 'QRK 3, falhando.' },
    { code: 'QRM', meaning: 'Interferência na transmissão', say: 'Muito QRM no canal.' },
    { code: 'QRS', meaning: 'Fale mais devagar', say: 'QRS, por favor.' },
    { code: 'QSY', meaning: 'Mudar de canal ou frequência', say: 'QSY para o canal 2.' },
    { code: 'QRT', meaning: 'Encerrar a transmissão', say: 'QRT, fim de contato.' },
  ] },
  { id: 'ocorrencia', name: 'Ocorrência e apoio', codes: [
    { code: 'QRU', meaning: 'Ocorrência ou problema', say: 'Sem QRU no setor.' },
    { code: 'QRR', meaning: 'Pedido de apoio urgente', say: 'QRR no alojamento 3!' },
    { code: 'QTA', meaning: 'Cancele a última mensagem', say: 'QTA, informação errada.' },
    { code: 'QTC', meaning: 'Mensagem ou informação a passar', say: 'Tenho um QTC para o posto 1.' },
    { code: 'QSP', meaning: 'Retransmitir, fazer a ponte', say: 'Faça o QSP para a base.' },
    { code: 'QSO', meaning: 'Contato direto, conversa', say: 'Preciso de um QSO pessoal.' },
  ] },
  { id: 'local', name: 'Identificação, local e hora', codes: [
    { code: 'QRA', meaning: 'Nome ou identificação de quem fala', say: 'Informe seu QRA.' },
    { code: 'QRZ', meaning: 'Quem está chamando?', say: 'QRZ? Identifique-se.' },
    { code: 'QTH', meaning: 'Localização', say: 'Qual o seu QTH?' },
    { code: 'QTI', meaning: 'Deslocamento, a caminho de', say: 'QTI para o portão.' },
    { code: 'QTR', meaning: 'Hora certa', say: 'Informe o QTR.' },
  ] },
];
