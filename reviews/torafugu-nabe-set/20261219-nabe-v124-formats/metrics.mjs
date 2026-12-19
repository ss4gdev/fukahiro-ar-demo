import {format,spec} from './formats.mjs';
import {attach,initial,memory} from './delivery.mjs';
const rounded=n=>Number.isFinite(n)?Math.round(n*10)/10:null;
export function beginMetrics(t){
    const d=t.log.formatMetrics=initial();
    d.usedJSHeapBytesAtStart=memory();
    t.cleanup.push(attach(t.began,d));
    t.log.asset=spec.label;
    t.log.load=t.log.loadCondition;
    t.log.appTrial.format=format;
    t.log.appTrial.fileSha256=spec.sha256;
    document.getElementById('format-report').hidden=true;
}
export function finishMetrics(t,msg){
    const d=t.log.formatMetrics,p=t.log.presentation,ev=t.log.events;
    const frames=t.scene?.frames;
    const elapsed=frames?.count>1?frames.last-frames.first:0;
    d.renderedFrames=frames?.count??0;
    d.fps=elapsed?rounded((frames.count-1)*1000/elapsed):null;
    d.frameSpanMs=rounded(elapsed);
    d.longestRenderGapMs=rounded(frames?.longestGapMs);
    d.usedJSHeapBytesAtEnd=memory();
    d.memoryScope='performance.memory.usedJSHeapSize only; null if unavailable';
    d.firstDrawMs=rounded(p.firstDrawMs);
    d.placementEnabledMs=rounded(p.enabledMs);
    d.assetReadyMs=ev.assetReadyMs??null;
    d.firstDrawFromStreamMs=rounded(p.milestones?.firstDish?.sinceStreamMs);
    d.placementEnabledFromStreamMs=rounded(p.milestones?.buttonEnabled?.sinceStreamMs);
    d.drawAfterPlacementMs=p.firstDrawMs!=null&&ev.placedMs!=null?rounded(p.firstDrawMs-ev.placedMs):null;
    d.clock='download, verify, decode are durations; modelReadyMs from model request; assetReadyMs, firstDrawMs and placementEnabledMs from trial start';
    d.symptomMarks=Object.fromEntries(['gone','shift','shake'].map(k=>[k,t.log.visualMarks.filter(x=>x.kind===k).length]));
    d.trackingGapCount=t.log.trackingVisibilityGaps?.length??0;
    d.frameScope='enabled dish renders from first to last, including pauses between renders';
    // An in-session retry bypasses the capture listener on the AR start button.
    if(p.startAction!=='AR start click'&&t.log.review){
        t.log.review={...t.log.review,actualButtonMs:null};
    }
    if(msg&&p.firstDrawMs==null&&!d.error&&msg!=='再試行'&&!t.calibrating)d.error={stage:p.streamResolvedMs==null?'camera':'startup',message:msg};
    const cache={unknown:'判定不可',cache:'キャッシュ',network:'通信あり',revalidated:'再検証'};
    const seconds=x=>x==null?'—':(x/1000).toFixed(3)+' 秒';
    const panel=document.getElementById('format-report');
    panel.hidden=false;
    panel.textContent=[spec.label+'　'+(spec.bytes/1e6).toFixed(2)+' MB　'+cache[d.cache],
        '取得　'+seconds(d.downloadMs)+'　展開・準備　'+seconds(d.decodeIncludingImportMs),
        '取得開始からモデル準備　'+seconds(d.modelReadyMs),
        'カメラ取得から配置可能　'+seconds(d.placementEnabledFromStreamMs),
        'カメラ取得から初描画　'+seconds(d.firstDrawFromStreamMs),
        '描画　'+(d.fps==null?'—':d.fps+' FPS'),
        d.error?'エラー　'+d.error.message:''].filter(Boolean).join('\n');
}
