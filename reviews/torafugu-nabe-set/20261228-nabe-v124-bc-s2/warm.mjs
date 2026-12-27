// Temporary entity shares the loaded GSplat resource, never the live instance or its sort order.
export async function prepare(pc, scene, mode, alive, log) {
  const {app,camera,dish,stage}=scene;
  const started=performance.now();
  log.draws=[];
  const peer=new pc.Entity("Preparation");
  stage.addChild(peer);
  const run=fn=>{
    const pos=camera.getLocalPosition().clone(),rot=camera.getLocalRotation().clone();
    try {
      camera.setPosition(0,.22,.35);
      camera.lookAt(0,.04,0);
      return fn();
    } finally {
      camera.setLocalPosition(pos);
      camera.setLocalRotation(rot);
    }
  };
  try {
    peer.setLocalPosition(dish.getLocalPosition());
    peer.setLocalScale(dish.getLocalScale());
    peer.setLocalRotation(dish.getLocalRotation());
    peer.addComponent("gsplat",{asset:dish.gsplat.asset,unified:false});
    const inst=peer.gsplat.instance;
    const draw=()=>run(()=>{
      const begin=performance.now();
      app.render();
      log.draws.push({batches:inst.meshInstance.instancingCount,ms:performance.now()-begin});
    });
    if(mode==="s1"||mode==="s3") draw();
    if(mode==="s2"||mode==="s3"){
      run(()=>inst.sort(camera));
      while(inst.meshInstance.instancingCount===0){
        await new Promise(requestAnimationFrame);
        if(!alive()) return;
        inst.update();
        if(performance.now()-started>1800 && !inst.meshInstance.instancingCount){
          log.fallback="sort-timeout";return;
        }
      }
      draw();
    }
  } catch(error) {
    log.fallback=String(error);
  } finally {
    if(alive()){
      peer.destroy();
      app.render();
      log.duration=performance.now()-started;
    }
  }
}
