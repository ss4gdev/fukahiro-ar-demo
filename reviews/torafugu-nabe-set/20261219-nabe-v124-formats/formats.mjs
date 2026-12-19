import {packageURL as ply} from '../20261207-nabe-startup-070-072/asset.mjs';
export const study="nabe-v124-formats-20261219";
const models={
  "ply": {
    "letter": "A",
    "label": "圧縮PLY",
    "bytes": 6117242,
    "sha256": "b71245ab113f990b14effc9d569e983d2861bc9ac207e2a89d55a5c46337ecd9"
  },
  "spz": {
    "letter": "B",
    "label": "SPZ v4",
    "bytes": 2540387,
    "sha256": "ebc7895162a42d69de4da284b4d639d856a9c0f049b1ce4f01cf634590249183"
  },
  "sog": {
    "letter": "C",
    "label": "SOG v3",
    "bytes": 2844418,
    "sha256": "e0ce9eab45a53390352f7e8b87db57381bace441b61904629129bfc16073c6d3"
  }
};
export const format=document.body.dataset.format??new URL(location.href).searchParams.get('format');
if(!Object.hasOwn(models,format))throw Error('形式を選んでください。');
export const spec=models[format];
export const packageURL=format==='ply'?ply:new URL('./model.'+format,import.meta.url);
