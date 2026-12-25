// As nove fases: cenário, história, terreno, criaturas e desafios.
// Terreno montado da esquerda para a direita: chao(largura), vao(largura), sobe(altura). p(tipo, dx, dy, extra) usa o começo do último trecho.
class Obra {
  constructor() { this.x = 0; this.y = 0; this.sx = 0; this.solidos = []; this.pecas = []; }
  chao(w, o = {}) { this.sx = this.x; this.solidos.push({ x0: this.x, x1: this.x + w, y: this.y, h: 9, ...o }); this.x += w; return this; }
  vao(w) { this.sx = this.x; this.x += w; return this; }
  sobe(d) { this.y += d; return this; }
  p(tipo, dx, dy = 0, extra = {}) { this.pecas.push({ tipo, x: this.sx + dx, y: this.y + dy, ...extra }); return this; }
  plat(dx, dy, w, extra = {}) { return this.p('plat', dx, dy, { w, ...extra }); }
  gemas(dx, dy, n, passo = 0.9, arco = 0) { for (let i = 0; i < n; i++) this.p('gema', dx + i * passo, dy + Math.sin((i / Math.max(1, n - 1)) * Math.PI) * arco); return this; }
}
const F = (o, f) => ({ ...o, monta() { const b = new Obra(); f(b); return b; } });
export const FASES = [
  F({ nome: 'O Reino Escondido', fundo: 'f1', tema: 'mata', capa: 'c3', cor: 0xd8d2b4, nevoa: '#1c2b22', luz: 0xfff3d2, ar: 'folha', quedas: [[540, 400, 640, 490], [410, 500, 480, 620], [655, 490, 720, 600]], raio: [0.95, 0.95, 0.9, 0.5, 0xffe2a0],
    fala: [['sophia', 1, 'Chegamos ao Reino Escondido. A Estrela que iluminava tudo aqui foi roubada.'], ['bela', 0, 'E a gente vai trazer ela de volta! Meu raio está carregado!'], ['enzo', 0, 'Fiquem atrás do escudo. Se a parede estiver rachada, eu quebro.']] }, (b) => {
    b.chao(16).p('placa', 5, 0, { txt: 'andar' }).gemas(8, 0.8, 4).p('lanterna', 13.5).p('boneco', 13, 0).vao(2.6).gemas(0.4, 1.6, 3, 0.8, 0.7).chao(13).p('placa', 1.5, 0, { txt: 'atacar' }).p('boneco', 7).p('boneco', 10).p('arvore', 4).plat(4, 2, 3).gemas(4.6, 2.7, 3, 0.8);
    b.sobe(1.4).chao(9).p('corvo', 5, 3).p('corvo', 7.5, 3.6).gemas(2, 0.8, 5).vao(3).chao(14).p('check', 2).p('placa', 4.6, 0, { txt: 'enzo' }).p('racha', 7.2).p('coracao', 9.6, 0.8).p('boneco', 11.5).p('lapide', 12.6);
    b.sobe(-1.4).chao(12).p('boneco', 4).p('corvo', 7, 3).plat(5, 2.1, 3).gemas(5.4, 2.8, 3).p('lanterna', 10).vao(7).p('placa', -2.2, 0, { txt: 'sophia' }).p('alvo', 5, 4.2, { id: 1 }).p('ponte', 0, 0, { id: 1, w: 7 }).gemas(1, 1, 6);
    b.chao(16).p('check', 2).p('cao', 9).p('boneco', 12).p('boneco', 14).gemas(4, 0.8, 5).sobe(1.2).chao(12).p('arvore', 2.4).p('placa', 3.6, 0, { txt: 'bela' }).p('gerador', 6, 0, { id: 2 }).p('porta', 9.5, 0, { id: 2 }).chao(12).p('corvo', 4, 3).p('cao', 6).gemas(2, 0.8, 4).p('saida', 9.5);
  }),
  F({ nome: 'Vila do Porto', fundo: 'f2', tema: 'mar', capa: 'c4', cor: 0xd6cfbf, nevoa: '#1d3a48', luz: 0xffffff, ar: 'brisa', agua: 0x1f8d96, alto: 0.6, quedas: [[290, 40, 360, 250], [440, 395, 520, 510]], lagos: [[440, 480, 1344, 600], [790, 360, 1344, 480]],
    fala: [['enzo', 1, 'Os pescadores viram uma sombra levar a Estrela para o norte.'], ['sophia', 2, 'Cuidado com os corvos. São os olhos da Feiticeira.'], ['bela', 1, 'Se alguém cair na água, eu não vou buscar, hein!']] }, (b) => {
    b.chao(12).p('barris', 4).p('lampiao', 8).gemas(5, 0.8, 4).p('corvo', 10, 3).vao(3).gemas(0.6, 1.5, 3, 0.8, 0.6).chao(8).p('boneco', 4).p('boneco', 6.5).p('barris', 1.6).vao(8).plat(0.6, 0, 2.4, { mx: 4.4, vel: 0.8 }).gemas(1.6, 1, 6).chao(9).p('check', 1.6).p('corvo', 5, 3).p('corvo', 6, 4).p('lampiao', 7);
    b.sobe(1.7).chao(8).p('cao', 5).gemas(1.5, 0.8, 5).vao(9).plat(1, 0.4, 2.2).plat(4.4, 1.6, 2.2).plat(6.6, 0.2, 1.8, { my: 1.6, vel: 1 }).gemas(4.6, 2.4, 3, 0.7).p('corvo', 4, 4.4).chao(13).p('barris', 3).p('boneco', 6).p('sombra', 9, 1.6).p('coracao', 11, 0.8);
    b.sobe(-1.7).chao(9).p('placa', 2, 0, { txt: 'bela' }).p('gerador', 3.6, 0, { id: 1 }).p('porta', 7.2, 0, { id: 1 }).chao(8).p('check', 1.6).p('cao', 5).vao(7).plat(0.4, 0.2, 1.7, { cai: 1 }).plat(2.7, 0.6, 1.7, { cai: 1 }).plat(5, 0.2, 1.7, { cai: 1 }).gemas(0.9, 1.4, 6, 0.95);
    b.chao(17).p('lampiao', 2).p('sombra', 7, 1.8).p('cao', 9).p('cao', 12).p('racha', 13.6).gemas(4, 0.8, 5).chao(9).p('barris', 2).p('saida', 6.5);
  }),
  F({ nome: 'O Engenho Perdido', fundo: 'f3', tema: 'gruta', capa: 'c15', cor: 0xb4b596, nevoa: '#142018', luz: 0xfff0c0, ar: 'faisca', alto: 0.6, quedas: [[330, 165, 420, 300], [1050, 455, 1170, 640]], raio: [0.3, 1.05, 1.9, 0.6, 0xffe9a0],
    fala: [['bela', 1, 'Olha o tamanho dessas engrenagens! Isso aqui é o paraíso!'], ['enzo', 1, 'Foca, Isabela. As máquinas abrem o caminho.'], ['bela', 0, 'Deixa comigo. Uma faísca e tudo volta a girar!']] }, (b) => {
    b.chao(11).p('roda', 4, 2.4, { t: 2.2 }).gemas(4, 0.8, 4).p('gerador', 8.4, 0, { id: 1 }).vao(7).p('ponte', 0, 0, { id: 1, w: 7 }).p('roda', 3.5, 0.4, { t: 3 }).gemas(1, 1, 6).chao(10).p('sombra', 5, 1.8).p('sombra', 8, 2).p('lanterna', 2);
    b.sobe(1.8).chao(10).p('check', 1.4).p('boneco', 5).p('boneco', 7).p('racha', 8.6).vao(8).plat(0.6, 0.2, 2, { my: 2.2, vel: 0.9 }).plat(3.4, 2.2, 2, { mx: 2.6, vel: 0.9 }).p('roda', 4, 1, { t: 2.6 }).gemas(3.6, 3, 4).chao(8).p('cao', 5).p('coracao', 2, 0.8);
    b.sobe(-1.8).chao(14).p('espinho', 4, 0, { w: 2 }).gemas(4, 2.2, 3, 0.8).p('sombra', 8, 1.8).p('espinho', 9.5, 0, { w: 2 }).p('check', 12.6).vao(4).p('alvo', 2, 4.4, { id: 2 }).p('ponte', 0, 0, { id: 2, w: 4 }).chao(12).p('gerador', 3, 0, { id: 3 }).p('sombra', 5, 2.4).p('cao', 6.5).p('porta', 10, 0, { id: 3 }).p('roda', 6, 3, { t: 2.4 });
    b.chao(9).p('boneco', 3).p('boneco', 5).p('cao', 7).gemas(1.5, 0.8, 5).vao(7).plat(0.5, 0.4, 1.7, { cai: 1 }).plat(2.8, 1.2, 1.7, { cai: 1 }).plat(5, 0.4, 1.7, { cai: 1 }).gemas(1, 2, 5).chao(11).p('lanterna', 3).p('saida', 8);
  }),
  F({ nome: 'Caverna dos Cristais', fundo: 'f4', tema: 'gruta', capa: 'c5', cor: 0x9fb6c6, nevoa: '#0c1c2a', luz: 0xbfeaff, ar: 'brilho', agua: 0x1a8790, alto: 0.55, quedas: [[355, 540, 445, 720], [850, 470, 925, 575], [575, 420, 640, 480]], lagos: [[440, 510, 720, 700], [900, 440, 1080, 500]], raio: [0.62, 1.02, 1.6, 0.55, 0xd8f4e0],
    fala: [['bela', 1, 'Achei um cristal! Ele guarda a luz da Estrela.'], ['sophia', 1, 'Então ela passou por aqui. Descansem, amanhã a gente entra na caverna.'], ['enzo', 1, 'Eu fico de guarda. Ouvi alguma coisa se mexendo no escuro.']] }, (b) => {
    b.chao(12).p('cristal', 3).p('cristalr', 9).gemas(5, 0.8, 4).p('sombra', 10, 2).vao(3.2).chao(12).p('gota', 3).p('gota', 5.4).p('gota', 7.8).p('cristalz', 10).gemas(3, 0.8, 6).sobe(1.6).chao(8).p('sombra', 4, 2).p('sombra', 6, 2.6).vao(9).plat(0.8, 0.4, 2.2).plat(3.8, 1.6, 2).plat(6.4, 0.8, 2.2).gemas(3.9, 2.4, 3, 0.7);
    b.chao(12).p('check', 1.6).p('gerador', 4.6, 0, { id: 1 }).p('cristal', 7).p('porta', 10, 0, { id: 1 }).chao(10).p('cao', 4).p('sombra', 7, 2.2).p('coracao', 8.4, 0.8).sobe(-1.6).chao(14).p('espinho', 3, 0, { w: 2.2 }).p('gota', 7).p('gota', 9).p('gota', 11).p('cristalr', 6).gemas(6, 0.8, 7);
    b.vao(8).p('alvo', 6, 4.4, { id: 2 }).p('ponte', 0, 0, { id: 2, w: 8 }).gemas(1, 1, 7).chao(12).p('check', 1.6).p('racha', 5.4).p('sombra', 8, 2).p('sombra', 9.5, 2.8).p('cristalz', 3.4).vao(6).plat(1.8, 0.6, 2.4, { my: 1.6, vel: 1 }).gemas(2, 3, 3, 0.8).chao(12).p('cristal', 3).p('cao', 5).p('cao', 7).p('cristalr', 10.6).p('saida', 9);
  }),
  F({ nome: 'Arena das Feras', fundo: 'f5', tema: 'mata', capa: 'c14', cor: 0xd9cfb2, nevoa: '#3a3426', luz: 0xfff6dc, ar: 'poeira', alto: 0.66,
    fala: [['enzo', 0, 'É uma arena. E os portões se fecharam atrás da gente.'], ['bela', 2, 'Tem olhos vermelhos lá no fundo. Muitos!'], ['sophia', 0, 'Formação! Enzo na frente, eu cubro de longe.']] }, (b) => {
    b.chao(12).p('tocha', 3).gemas(4, 0.8, 5).p('lapide', 9).p('check', 10.6).chao(22).plat(3.5, 2.1, 3).plat(15.5, 2.1, 3).p('tocha', 1.6).p('tocha', 20.4).p('onda', 3, 0, { ate: 19, listas: [[['cao', 17], ['cao', 5]], [['cao', 4], ['cao', 18], ['corvo', 11, 4]]] }).gemas(4, 2.9, 3, 0.8).gemas(16, 2.9, 3, 0.8);
    b.chao(8).p('coracao', 3, 0.8).p('coracao', 5, 0.8).p('check', 6.4).vao(3).chao(12).p('boneco', 4).p('boneco', 6).p('espinho', 8.4, 0, { w: 2 }).gemas(8, 2.2, 3, 0.8).chao(24).plat(4, 2, 3).plat(10.4, 3, 3).plat(17, 2, 3).p('tocha', 1.6).p('tocha', 22.4).p('onda', 3, 0, { ate: 21, listas: [[['cao', 19], ['cao', 5], ['corvo', 12, 4]], [['guard', 18]], [['cao', 4], ['cao', 20], ['cao', 18], ['corvo', 9, 4.4]]] }).gemas(10.8, 3.8, 3, 0.8);
    b.chao(10).p('coracao', 2, 0.8).p('tocha', 5).p('saida', 7);
  }),
  F({ nome: 'Ilhas Flutuantes', fundo: 'f6', tema: 'ceu', capa: 'c16', cor: 0xe6c9a4, nevoa: '#7a5a6a', luz: 0xffd9a0, ar: 'nuvem', alto: 0.6, quedas: [[875, 375, 935, 545]], raio: [0.16, 0.72, 0.9, 0.55, 0xffcf80],
    fala: [['sophia', 0, 'Daqui de cima eu vejo tudo. A torre da Feiticeira fica depois das ilhas.'], ['bela', 0, 'Ilhas que voam! Segurem firme, que eu plano até lá.'], ['enzo', 1, 'Só não olhem para baixo.']] }, (b) => {
    b.chao(10, { h: 3.4 }).p('arvore', 3).gemas(5, 0.8, 4).vao(3.4).gemas(0.6, 1.6, 3, 0.9, 0.7).chao(6, { h: 3 }).p('corvo', 4, 3).p('lapide', 2).vao(9).plat(0.6, 0.4, 2, { mx: 2, vel: 0.9 }).plat(5, 1.4, 2, { my: 1.6, vel: 1 }).gemas(1, 1.4, 7).sobe(1.2).chao(8, { h: 3 }).p('check', 1.6).p('sombra', 5, 2).p('boneco', 6.4);
    b.vao(10).plat(0.5, 0.2, 1.7, { cai: 1 }).plat(2.8, 0.9, 1.7, { cai: 1 }).plat(5.1, 1.6, 1.7, { cai: 1 }).plat(7.6, 0.8, 1.7, { cai: 1 }).gemas(0.9, 2.4, 8).p('corvo', 5, 4.6).chao(9, { h: 3.4 }).p('cao', 5).p('arvore', 7).p('coracao', 3, 0.8).vao(8).p('alvo', 4, 5, { id: 1 }).p('ponte', 0, 0, { id: 1, w: 8 }).gemas(1, 1, 7);
    b.chao(10, { h: 3.2 }).p('check', 1.6).p('sombra', 5, 2.2).p('corvo', 7, 3.4).p('racha', 8.4).vao(9).plat(0.6, 0.6, 1.8, { my: 1.8, vel: 1.1 }).plat(3.4, 2, 1.8, { mx: 2.4, vel: 1 }).p('corvo', 4, 5).gemas(3.6, 2.9, 5).sobe(0.8).chao(9, { h: 3 }).p('guard', 6).p('lapide', 2.4).vao(3.4).chao(11, { h: 3.4 }).p('arvore', 3).gemas(2, 0.8, 4).p('saida', 8);
  }),
  F({ nome: 'Bosque da Feiticeira', fundo: 'f7', tema: 'gruta', chefe: 'bruxa', capa: 'c13', cor: 0x8d8aa8, nevoa: '#161428', luz: 0xc9b4ff, ar: 'cinza', alto: 0.62,
    fala: [['bruxa', 0, 'Crianças no meu bosque? A Estrela é minha. E a noite nunca mais vai acabar.'], ['enzo', 2, 'Então vem buscar mais um pouco de luz!'], ['sophia', 0, 'Pulem quando o chão brilhar roxo. São os espinhos dela.']] }, (b) => {
    b.chao(13).p('lapide', 4).p('cogu', 7).p('sombra', 9, 2).gemas(4, 0.8, 5).vao(3.2).chao(11).p('espinho', 3, 0, { w: 2 }).p('sombra', 7, 2.2).p('corvo', 8, 4).p('lapide', 9.4).gemas(3, 2.2, 3, 0.8).sobe(1.4).chao(9).p('gerador', 3, 0, { id: 1 }).p('sombra', 5, 2.4).p('porta', 7.4, 0, { id: 1 }).chao(6).p('coracao', 2, 0.8).p('check', 4);
    b.chao(26).plat(3.6, 2, 3).plat(11.4, 2.9, 3.2).plat(19.4, 2, 3).p('lapide', 1.4).p('lapide', 24.6).p('chefe', 3, 0, { ate: 25, quem: 'bruxa', cx: 19 }).chao(9).p('coracao', 2, 0.8).p('saida', 6);
  }),
  F({ nome: 'Templo dos Guardiões', fundo: 'f8', tema: 'mata', capa: 'c17', cor: 0xdcc29a, nevoa: '#3c2a1c', luz: 0xffe2b0, ar: 'brasa', alto: 0.6, quedas: [[295, 270, 385, 520], [1010, 270, 1070, 480]], raio: [0.1, 1.05, 2.2, 0.45, 0xffe0a0],
    fala: [['sophia', 1, 'A Feiticeira caiu, mas a Estrela não estava com ela. O dragão a levou.'], ['enzo', 0, 'Esse templo é a única passagem. E as estátuas estão me encarando.'], ['bela', 2, 'Elas estão se mexendo! Enzo, usa a barreira!']] }, (b) => {
    b.chao(12).p('tocha', 3).p('jato', 7).gemas(4, 0.8, 6).p('tocha', 10.4).vao(3).chao(12).p('guard', 7).p('placa', 1.6, 0, { txt: 'onda' }).sobe(1.6).chao(12).p('check', 1.4).p('jato', 4.4).p('jato', 6.8).p('jato', 9.2).gemas(4, 0.8, 6).vao(8).plat(0.6, 0.3, 2.2, { mx: 3.6, vel: 1 }).gemas(1, 1.4, 6).chao(11).p('racha', 4).p('coracao', 6, 0.8).p('guard', 9);
    b.sobe(-1.6).chao(10).p('gerador', 3, 0, { id: 1 }).p('cao', 6).p('porta', 8.4, 0, { id: 1 }).chao(9).p('check', 1.6).p('espinho', 5, 0, { w: 2 }).gemas(4.6, 2.2, 3, 0.8).vao(7).p('alvo', 3.5, 4.6, { id: 2 }).p('ponte', 0, 0, { id: 2, w: 7 }).chao(20).p('tocha', 1.6).plat(8.4, 2.2, 3).p('tocha', 18.4).p('onda', 2.4, 0, { ate: 18, listas: [[['guard', 15], ['cao', 5]], [['guard', 4], ['guard', 16]]] }).gemas(8.8, 3, 3, 0.8).chao(9).p('coracao', 2, 0.8).p('saida', 6);
  }),
  F({ nome: 'O Ninho do Dragão', fundo: 'f9', tema: 'luta', chefe: 'dragao', capa: 'c12', cor: 0xb9a78e, nevoa: '#241a16', luz: 0xffc890, ar: 'brasa', alto: 0.6,
    fala: [['bela', 2, 'Ele é ENORME! Por que ninguém disse que ele era enorme?'], ['enzo', 2, 'Fiquem comigo! O escudo aguenta o fogo!'], ['sophia', 0, 'Os olhos dele brilham roxo... Ele está enfeitiçado. Vamos libertar o dragão!']] }, (b) => {
    b.chao(13).p('tocha', 3).gemas(4, 0.8, 5).p('jato', 9).vao(3).chao(9).p('jato', 3).p('cao', 6).gemas(2, 0.8, 5).chao(6).p('coracao', 2, 0.8).p('check', 4);
    b.chao(30).plat(4, 2, 3).plat(9.4, 2.8, 3).p('chefe', 3, 0, { ate: 29, quem: 'dragao', cx: 22.5 }).gemas(4.4, 2.8, 3, 0.8);
  }),
];
export const FINAL = { capa: 'c6', fala: [['sophia', 1, 'O feitiço se quebrou. Olha! O dragão nos trouxe até a Estrela.'], ['enzo', 1, 'Nove lugares, uma feiticeira e um dragão. E ninguém ficou para trás.'], ['bela', 0, 'A gente conseguiu! Agora... alguém trouxe bolo?']] };
export const DICAS = { andar: ['Ande com as setas ou A e D', 'Pule com espaço', 'Ande com o controle e pule no botão'], atacar: ['Ataque com J ou clique', 'Magia com K', 'Ataque e Magia ficam à direita'], enzo: ['Parede rachada', 'Troque para o Enzo (tecla 2) e bata', 'Toque no rosto do Enzo e bata'], sophia: ['Cristal no alto', 'Troque para a Sophia (tecla 1) e atire', 'Toque no rosto da Sophia e atire'], bela: ['Máquina parada', 'Troque para a Isabela (tecla 3) e solte o raio', 'Toque no rosto da Isabela e solte o raio'], onda: ['O guardião bate no chão', 'Pule a onda ou use a barreira do Enzo', 'Pule a onda ou use a barreira do Enzo'] };
