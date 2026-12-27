/** DERLEMEYİ KISALTAN METİNLER. Işınım ve çıkış haritası aynı ağır `deri()`yi iki ayrı hatta derletiyordu; `uvTek` ikisini de yazan tek hattın son parçasıdır (önüne TEMEL + UV + deri gelir). İki iş `uvIs` tamponuyla ayrılır: x 0 ışınım, 1 çıkış. */
import FENERISI from './fenerisi.wgsl?raw';
import UVTEK from './uvtek.wgsl?raw';
/** Fenerin satırı bundan önce girer (yorum işaret olamaz: yayın yapısı yorumları atar). */ const SON = 'return vec4f(E, 1.0);';
/** `fener`: alet metni; verilirse ışınıma fener de girer (isinimAlet'in tek hatlısı). */
export const uvTek = (fener?: string): string => { if (UVTEK.split(SON).length !== 2) throw new Error('uvtek.wgsl: fenerin yeri bir kez bulunmalı'); return fener ? fener + FENERISI + UVTEK.replace(SON, () => `E += fenerIsinim(P, N, kt, id.xy); ${SON}`) : UVTEK; };
