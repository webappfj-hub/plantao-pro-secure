// node scripts/jogos3d/compactar.mjs <original.glb> <saida.glb>
import { gravar, ler } from './glb.mjs';
await gravar(process.argv[3], ler(process.argv[2]));
