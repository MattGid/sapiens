/** Sapiens' reference-inspired eyewear. Opaque depth-tested geometry, not an overlay. */
import type { Gpu } from '../ortak/gpu.ts';
import { Cizim } from '../cizici/boru.ts';
import type { Ek } from '../cizici/cizici.ts';
import TEMEL from '../cizici/temel.wgsl?raw';
import GLASSES from './glasses.wgsl?raw';

export async function glasses(g: Gpu): Promise<Ek> {
  const pipe = await Cizim.kur(g, 'sapiens-glasses', TEMEL + GLASSES, {
    hedef: ['rgba16float', 'rg16float'],
    derinlik: { format: 'depth32float', depthCompare: 'greater', depthWriteEnabled: true },
  });
  return {
    sirasi: 'opak', ad: 'sapiens-glasses',
    ciz(e, h, S, k) {
      const pass = e.beginRenderPass({
        label: 'Sapiens eyewear',
        colorAttachments: [h.renk, h.hareket].map(view => ({view, loadOp: 'load', storeOp: 'store'})),
        depthStencilAttachment: {view: h.derinlik, depthLoadOp: 'load', depthStoreOp: 'store'},
      });
      pipe.kullan(pass, {...k, S});
      pass.draw(5 * 64 * 10 * 6);
      pass.end();
    },
  };
}
