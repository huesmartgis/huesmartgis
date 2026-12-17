const observedSurfaces={"pH": {"datauri": "assets/9eab71344d94e3ec8330.webp", "vmin": 4.483675003051758, "vmax": 5.405575275421143, "cmap": "viridis", "unit": "pH", "title": "pH · nội suy trong vùng có điểm mẫu", "note": "Chỉ hiển thị trong các boundary hành chính có ít nhất một field lấy mẫu. Bề mặt là IDW từ dữ liệu quan trắc, không phải phép đo tại mọi pixel."}, "K": {"datauri": "assets/b0f678634db2f5931cf7.webp", "vmin": 5.973197937011719, "vmax": 10.52962875366211, "cmap": "plasma", "unit": "mg/100 g", "title": "K · nội suy trong vùng có điểm mẫu", "note": "Chỉ hiển thị trong các boundary hành chính có ít nhất một field lấy mẫu. Bề mặt là IDW từ dữ liệu quan trắc, không phải phép đo tại mọi pixel."}, "P": {"datauri": "assets/40be1c22653adba404a3.webp", "vmin": 6.129469871520996, "vmax": 10.410179138183594, "cmap": "magma", "unit": "mg/100 g", "title": "P · nội suy trong vùng có điểm mẫu", "note": "Chỉ hiển thị trong các boundary hành chính có ít nhất một field lấy mẫu. Bề mặt là IDW từ dữ liệu quan trắc, không phải phép đo tại mọi pixel."}, "SOM": {"datauri": "assets/9c3ef4128f052f6ed01b.webp", "vmin": 2.166325092315674, "vmax": 3.5645766258239746, "cmap": "YlGn", "unit": "%", "title": "SOM · nội suy trong vùng có điểm mẫu", "note": "Chỉ hiển thị trong các boundary hành chính có ít nhất một field lấy mẫu. Bề mặt là IDW từ dữ liệu quan trắc, không phải phép đo tại mọi pixel."}, "CEC": {"datauri": "assets/fcf5728732ee9b376352.webp", "vmin": 4.976916790008545, "vmax": 9.566898345947266, "cmap": "YlOrRd", "unit": "cmol(+)/kg", "title": "CEC · nội suy trong vùng có điểm mẫu", "note": "Chỉ hiển thị trong các boundary hành chính có ít nhất một field lấy mẫu. Bề mặt là IDW từ dữ liệu quan trắc, không phải phép đo tại mọi pixel."}};
const street=L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'});
const satellite=L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,attribution:'Esri'});
const map=L.map('map',{layers:[street],zoomControl:false}).fitBounds(imageBounds);L.control.layers({'Bản đồ đường phố':street,'Ảnh vệ tinh':satellite}).addTo(map);


// Move zoom control to the upper-right so it does not cover the information panel.
L.control.zoom({position:'topright'}).addTo(map);
const adminLayer=L.geoJSON(adminGeo,{style:{color:'#244b42',weight:1.2,fill:false,opacity:.8}}).addTo(map);
let tab='observed',obsProp='pH',obsMode='points',predProp='pH',ptype='prediction',change='ΔpH',fprop='pH',fscenario='CoSo',raster=null,points=null,advancedLayer=null;
const v31DeltaNames={"ΔpH": "Δ pH KCl", "ΔK": "Δ Kali dễ tiêu", "ΔP": "Δ Lân dễ tiêu", "ΔSOM": "Δ Chất hữu cơ (SOM)", "ΔCEC": "Δ Dung tích trao đổi cation (CEC)", "ΔSand": "Δ Hàm lượng cát", "ΔSilt": "Δ Hàm lượng limon", "ΔClay": "Δ Hàm lượng sét", "ΔNtotal": "Δ Nitơ tổng số", "ΔNavail": "Δ Nitơ dễ tiêu"};
const ometa={pH:["pH KCl",""],K:["Kali dễ tiêu","mg/100 g"],P:["Lân dễ tiêu","mg/100 g"],SOM:["Chất hữu cơ (SOM)","%"],CEC:["Dung tích trao đổi cation (CEC)","cmol/kg"],N_avail:["Nitơ dễ tiêu","mg/100 g"],N_total:["Nitơ tổng số","%"],sand:["Hàm lượng cát","%"],silt:["Hàm lượng limon","%"],clay:["Hàm lượng sét","%"]};
const notes={pH:'Lớp bản đồ cũ, chưa cập nhật theo mô hình mới.',K:'Lớp bản đồ cũ, chưa cập nhật theo mô hình mới.',P:'Lớp bản đồ thăm dò, chưa cập nhật theo mô hình mới.'};
const grads={viridis:'linear-gradient(90deg,#440154,#3b528b,#21918c,#5ec962,#fde725)',plasma:'linear-gradient(90deg,#0d0887,#7e03a8,#cc4778,#f89540,#f0f921)',magma:'linear-gradient(90deg,#000004,#51127c,#b73779,#fc8961,#fcfdbf)',YlOrRd:'linear-gradient(90deg,#ffffcc,#fed976,#fd8d3c,#e31a1c,#800026)',div:'linear-gradient(90deg,#086b83,#57b6b0,#f6f4ec,#f3a35c,#b43d29)',YlGn:'linear-gradient(90deg,#ffffe5,#d9f0a3,#78c679,#31a354,#006837)'};
const obsMinEl=document.getElementById('obsMin'),
      obsMedianEl=document.getElementById('obsMedian'),
      obsMaxEl=document.getElementById('obsMax');
const fmt=(v,d=2)=>v===null||v===undefined||!Number.isFinite(Number(v))?'—':Number(v).toFixed(d);
function clearMap(){if(raster){map.removeLayer(raster);raster=null}if(advancedLayer){map.removeLayer(advancedLayer);advancedLayer=null}}
function observedRange(p){const v=observedGeo.features.map(f=>f.properties[p]).filter(Number.isFinite);return[Math.min(...v),Math.max(...v)]}
const obsPalettes={
pH:['#440154','#3b528b','#21918c','#5ec962','#fde725'],
K:['#0d0887','#7e03a8','#cc4778','#f89540','#f0f921'],
P:['#000004','#51127c','#b73779','#fc8961','#fcfdbf'],
SOM:['#ffffe5','#d9f0a3','#78c679','#31a354','#006837'],
CEC:['#ffffcc','#fed976','#fd8d3c','#e31a1c','#800026']
};
function hexToRgb(h){h=h.replace('#','');return [parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)]}
function interpHex(a,b,t){const A=hexToRgb(a),B=hexToRgb(b);return `rgb(${Math.round(A[0]+(B[0]-A[0])*t)},${Math.round(A[1]+(B[1]-A[1])*t)},${Math.round(A[2]+(B[2]-A[2])*t)})`}
function pointColor(prop,t){
  t=Math.max(0,Math.min(1,t));
  const pal=obsPalettes[prop]||obsPalettes.pH;
  const p=t*(pal.length-1),i=Math.min(pal.length-2,Math.floor(p)),f=p-i;
  return interpHex(pal[i],pal[i+1],f);
}
function showObserved(){
  clearMap();
  if(points){map.removeLayer(points);points=null;}

  const vals=observedGeo.features
    .map(f=>Number(f.properties[obsProp]))
    .filter(v=>Number.isFinite(v));
  if(!vals.length)return;

  const sorted=[...vals].sort((a,b)=>a-b);
  const mn=sorted[0], mx=sorted[sorted.length-1];
  const med=sorted.length%2?sorted[(sorted.length-1)/2]:(sorted[sorted.length/2-1]+sorted[sorted.length/2])/2;
  obsMinEl.textContent=fmt(mn);obsMedianEl.textContent=fmt(med);obsMaxEl.textContent=fmt(mx);

  // always keep original sample points available
  const makePoints=()=>L.geoJSON(observedGeo,{
    pointToLayer:(f,ll)=>{
      const v=Number(f.properties[obsProp]);
      const t=(v-mn)/(mx-mn||1);
      return L.circleMarker(ll,{
        radius:obsMode==='surface'?4.6:9.5,
        color:'#ffffff',weight:obsMode==='surface'?1.1:2.5,
        fillColor:obsMode==='points'?'#1c6b58':pointColor(obsProp,t),fillOpacity:.98,
        bubblingMouseEvents:false
      });
    },
    onEachFeature:(f,l)=>{
      const v=f.properties[obsProp];
      l.bindTooltip(`<b>${f.properties.field_id}</b><br>Click để xem pH · K · P · SOM/OM · CEC`,{direction:'top',sticky:true});
      l.on('click',(e)=>{
        // Marker click must not continue to the generic map-click handler,
        // otherwise the measured values are immediately overwritten by “—”.
        if(e && e.originalEvent){L.DomEvent.stopPropagation(e.originalEvent);}
        obsInfo(f);
      });
    }
  });

  if(obsMode==='surface'){
    const s=observedSurfaces[obsProp];
    raster=L.imageOverlay(s.datauri,imageBounds,{opacity:+opacity.value}).addTo(map);
    points=makePoints().addTo(map);points.bringToFront();
    title(`Quan trắc 2026 · ${ometa[obsProp][0]} · bề mặt nội suy`,'IDW chỉ trong boundary hành chính có điểm mẫu; các điểm tròn là vị trí đo thực tế');
    legendTitle.textContent=`${ometa[obsProp][0]} · nội suy từ quan trắc`;
    legendGrad.style.background=grads[s.cmap]||grads.viridis;
    legendMin.textContent=fmt(s.vmin);legendMax.textContent=fmt(s.vmax);
    legendNote.textContent='Chỉ các boundary có field được tô màu. Phần màu là nội suy từ quan trắc, không phải phép đo tại mọi pixel.';
    opacityUI(true);
  }else{
    points=makePoints().addTo(map);points.bringToFront();
    title('Bản đồ hiện trạng 2026 · Quan trắc','Click vào một điểm để xem đồng thời pH, K dễ tiêu, P dễ tiêu, SOM/OM và CEC');
    legendTitle.textContent='Điểm quan trắc thực địa';
    legendGrad.style.background='#1c6b58';
    legendMin.textContent='80 ruộng';
    legendMax.textContent='Quan trắc';
    legendNote.textContent='Mỗi điểm là một vị trí lấy mẫu thực tế. Click điểm để xem đầy đủ các chỉ tiêu đo tại field.';
    opacityUI(false);
  }
  pointsToggle.checked=true;
}
function showRaster(k){clearMap();if(points){map.removeLayer(points);points=null}raster=L.imageOverlay(layers[k].datauri,layers[k].bounds||imageBounds,{opacity:+opacity.value}).addTo(map);legendLayer(k);opacityUI(true)}
function showPred(){const k=ptype==='prediction'?predProp:predProp+'_unc';showRaster(k);title(ptype==='prediction'?`Dự đoán 100 m · ${predProp}`:`Bất định mô hình · ${predProp}`,ptype==='prediction'?'Lớp thử nghiệm từ phiên bản trước':'Lớp bất định thử nghiệm');modelNote.textContent=notes[predProp]}
function showChange(){showRaster(change);legendTitle.textContent=v31DeltaNames[change];title(v31DeltaNames[change],'Δ = 2026 − 2025 · xanh: giảm · đỏ: tăng · kem: ổn định')}
function fkey(){return fprop==='pH'&&fscenario==='SD_CoSo'?'pH2027_SD_CoSo':`${fprop}2027_${fscenario}`}
function showForecast(){const k=fkey();showRaster(k);title(layers[k].title,'Kịch bản thử nghiệm · chưa được kiểm định bằng dữ liệu 2027')}
function title(a,b){mapTitle.textContent=a;mapSubtitle.textContent=b}
function opacityUI(on){opacityLine.style.display=on?'flex':'none';opacity.style.display=on?'block':'none'}
function legendObserved(mn,mx){
  legendTitle.textContent=`${ometa[obsProp][0]} · giá trị đo`;
  const p=obsPalettes[obsProp]||obsPalettes.pH;
  legendGrad.style.background=`linear-gradient(90deg,${p.join(',')})`;
  legendMin.textContent=fmt(mn);legendMax.textContent=fmt(mx);
  legendNote.textContent=`Đơn vị: ${ometa[obsProp][1]}. Từ trái → phải: thấp → cao. Màu chỉ áp dụng cho 80 điểm đã đo.`;
}
function legendLayer(k){const l=layers[k];legendTitle.textContent=l.title;legendGrad.style.background=grads[l.cmap]||grads.viridis;legendMin.textContent=k.startsWith('Δ')?Number(l.vmin.toPrecision(3)).toString():fmt(l.vmin);legendMax.textContent=k.startsWith('Δ')?Number(l.vmax.toPrecision(3)).toString():fmt(l.vmax);legendNote.textContent=l.note||''}
function obsInfo(f){const p=f.properties;const lon=f.geometry.coordinates[0],lat=f.geometry.coordinates[1];fillLocationTerrain(lat,lon);infoTitle.textContent=`Field ${p.field_id} · ${p.region}`;infoCoords.textContent=p.sampling_date||'2026';infoTag.textContent='● Giá trị đo thực địa';infoTag.className='itag obs';mPH.textContent=fmt(p.pH);mK.textContent=fmt(p.K);mP.textContent=fmt(p.P);mSOM.textContent=fmt(p.SOM);mCEC.textContent=fmt(p.CEC);extraLabel.textContent='Field';mExtra.textContent=p.field_id;extraUnit.textContent='ID';infoNote.textContent='Các số đất là kết quả đo tại field. Phần Vị trí & địa hình được truy xuất từ các lớp raster hỗ trợ tại pixel chứa field.';info.classList.add('show')}
function decode(meta){if(meta._a)return meta._a;const b=atob(meta.b64),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);meta._a=new Int16Array(u.buffer);return meta._a}
function sample(meta,r,c){if(!meta||r<0||c<0||r>=meta.h||c>=meta.w)return null;const q=decode(meta)[r*meta.w+c];return q===meta.nodata?null:meta.offset+q*meta.scale}
function utm(lon,lat){const a=6378137,e2=.00669438,k=.9996,l0=105*Math.PI/180,p=lat*Math.PI/180,l=lon*Math.PI/180,ep=e2/(1-e2),N=a/Math.sqrt(1-e2*Math.sin(p)**2),T=Math.tan(p)**2,C=ep*Math.cos(p)**2,A=Math.cos(p)*(l-l0),M=a*((1-e2/4-3*e2**2/64-5*e2**3/256)*p-(3*e2/8+3*e2**2/32+45*e2**3/1024)*Math.sin(2*p)+(15*e2**2/256+45*e2**3/1024)*Math.sin(4*p)-(35*e2**3/3072)*Math.sin(6*p));return[k*N*(A+(1-T+C)*A**3/6+(5-18*T+T*T+72*C-58*ep)*A**5/120)+500000,k*(M+N*Math.tan(p)*(A*A/2+(5-T+9*C+4*C*C)*A**4/24+(61-58*T+T*T+600*C-330*ep)*A**6/720))]}
function rc(lat,lon){const[e,n]=utm(lon,lat),g=soilNumeric.grid;return[Math.floor((g.ymax-n)/g.res),Math.floor((e-g.xmin)/g.res)]}
function predVals(lat,lon){const[r,c]=rc(lat,lon);return{pH:sample(soilNumeric.current.pH,r,c),K:sample(soilNumeric.current.K,r,c),P:sample(soilNumeric.current.P,r,c),pHsd:sample(uncNumeric.pH,r,c),Ksd:sample(uncNumeric.K,r,c),Psd:sample(uncNumeric.P,r,c)}}

function technicalValues(lat,lon){
  const [r,c]=rc(lat,lon);
  return {
    elev:sample(techNumeric.Elevation,r,c),
    slope:sample(techNumeric.Slope,r,c),
    twi:sample(techNumeric.TWI,r,c),
    dist:sample(techNumeric.Distance,r,c)
  };
}
function fillLocationTerrain(lat,lon){
  const t=technicalValues(lat,lon);
  mLat.textContent=Number(lat).toFixed(6);
  mLon.textContent=Number(lon).toFixed(6);
  mElev.textContent=fmt(t.elev,1);
  mSlope.textContent=fmt(t.slope,2);
  mTWI.textContent=fmt(t.twi,2);
  mDist.textContent=fmt(t.dist,2);
}
map.on('click',e=>{if(tab!=='predicted')return;fillLocationTerrain(e.latlng.lat,e.latlng.lng);const v=predVals(e.latlng.lat,e.latlng.lng);infoTitle.textContent='Pixel dự đoán 100 m';infoCoords.textContent=`${e.latlng.lat.toFixed(6)}, ${e.latlng.lng.toFixed(6)}`;infoTag.textContent='▦ Giá trị từ predictive raster';infoTag.className='itag pred';mPH.textContent=fmt(v.pH);mK.textContent=fmt(v.K);mP.textContent=fmt(v.P);mSOM.textContent='—';mCEC.textContent='—';extraLabel.textContent=`SD_pred ${predProp}`;mExtra.textContent=fmt(v[predProp+'sd'],3);extraUnit.textContent='model stability';infoNote.textContent='pH/K/P là dự đoán mô hình. SOM và CEC được để trống ở vùng chưa lấy mẫu vì chưa có final predictive model tương ứng.';info.classList.add('show')});

map.on('click',e=>{
  if(tab==='predicted')return;

  // OBSERVED MODE:
  // If the click is on/very near a sampling point, always show the measured field data.
  // This is handled here at map level so marker/map event bubbling cannot overwrite pH/K/P/SOM/CEC.
  if(tab==='observed'){
    const clickPt=map.latLngToContainerPoint(e.latlng);
    let nearest=null,nearestPx=Infinity;
    observedGeo.features.forEach(f=>{
      const c=f.geometry.coordinates;
      const fp=map.latLngToContainerPoint([c[1],c[0]]);
      const d=clickPt.distanceTo(fp);
      if(d<nearestPx){nearestPx=d;nearest=f;}
    });
    if(nearest && nearestPx<=18){
      obsInfo(nearest);
      return;
    }
  }

  fillLocationTerrain(e.latlng.lat,e.latlng.lng);
  infoTitle.textContent='Thông tin vị trí trên bản đồ';
  infoCoords.textContent=`${e.latlng.lat.toFixed(6)}, ${e.latlng.lng.toFixed(6)}`;
  infoTag.textContent='⌖ Vị trí & dữ liệu địa hình';
  infoTag.className='itag pred';
  mPH.textContent='—';mK.textContent='—';mP.textContent='—';mSOM.textContent='—';mCEC.textContent='—';
  extraLabel.textContent='Chế độ';mExtra.textContent=tab==='observed'?'Quan trắc':tab==='change'?'Biến động':'2027';extraUnit.textContent='';
  infoNote.textContent=tab==='observed'
    ?'Bạn đang click ngoài điểm lấy mẫu. Hãy click trực tiếp vào một điểm quan trắc màu xanh để xem pH, K, P, SOM/OM và CEC đã đo.'
    :'Độ cao, độ dốc, TWI và khoảng cách tới điểm mẫu được lấy từ các lớp dữ liệu hỗ trợ tại pixel 100 m chứa vị trí click.';
  info.classList.add('show');
});
closeInfo.onclick=()=>info.classList.remove('show');
function rebuild(){
  obsBtns.innerHTML='';
  ['pH','N_avail','N_total','P','K','SOM','CEC','sand','silt','clay'].forEach(k=>{
    const b=document.createElement('button');
    b.className='choice'+(k===obsProp?' active':'');
    b.dataset.observedProperty=k;
    b.innerHTML=`<b>${ometa[k][0]}</b><small>${ometa[k][1]}</small>`;
    b.addEventListener('click',()=>{
      obsProp=k;
      document.querySelectorAll('[data-observed-property]').forEach(x=>{
        x.classList.toggle('active',x.dataset.observedProperty===obsProp);
      });
      showObserved();
    });
    obsBtns.appendChild(b);
  });
  predBtns.innerHTML='';['pH','K','P'].forEach(k=>{const b=document.createElement('button');b.className='choice'+(k===predProp?' active':'');b.innerHTML=`<b>${k}</b><small>${k==='pH'?'Mạnh nhất':k==='K'?'Thứ cấp':'Thăm dò'}</small>`;b.onclick=()=>{predProp=k;rebuild();showPred()};predBtns.appendChild(b)});
  changeBtns.innerHTML='';["ΔpH", "ΔK", "ΔP", "ΔSOM", "ΔCEC", "ΔSand", "ΔSilt", "ΔClay", "ΔNtotal", "ΔNavail"].forEach(k=>{const b=document.createElement('button');b.className='choice'+(k===change?' active':'');b.innerHTML=`<b>${v31DeltaNames[k]}</b><small>2025→2026</small>`;b.onclick=()=>{change=k;rebuild();showChange()};changeBtns.appendChild(b)});
  fpropBtns.innerHTML='';['pH','K','P'].forEach(k=>{const b=document.createElement('button');b.className='choice'+(k===fprop?' active':'');b.innerHTML=`<b>${k}</b><small>2027</small>`;b.onclick=()=>{fprop=k;if(fscenario==='SD_CoSo'&&k!=='pH')fscenario='CoSo';rebuild();showForecast()};fpropBtns.appendChild(b)});
  fscenarioBtns.innerHTML='';let sc=[['CoSo','Cơ sở'],['KhoHon','Khô hơn'],['AmHon','Ẩm hơn']];if(fprop==='pH')sc.push(['SD_CoSo','Bất định']);sc.forEach(([k,l])=>{const b=document.createElement('button');b.className='choice'+(k===fscenario?' active':'');b.innerHTML=`<b>${l}</b>`;b.onclick=()=>{fscenario=k;rebuild();showForecast()};fscenarioBtns.appendChild(b)});
  document.getElementById('advanced').innerHTML='';const labs={Elevation:'Độ cao',Slope:'Độ dốc',TWI:'TWI',Distance:'Khoảng cách tới mẫu',pH_support:'Miền hỗ trợ pH',K_support:'Miền hỗ trợ K',P_support:'Miền hỗ trợ P'};for(const k in labs){const b=document.createElement('button');b.textContent=labs[k];b.onclick=()=>{if(points){map.removeLayer(points);points=null}clearMap();advancedLayer=L.imageOverlay(layers[k].datauri,layers[k].bounds||imageBounds,{opacity:+opacity.value}).addTo(map);legendLayer(k);title(layers[k].title,'Lớp hỗ trợ kỹ thuật')};document.getElementById('advanced').appendChild(b)}
}
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x===b));observedPanel.style.display=tab==='observed'?'block':'none';predictedPanel.style.display=tab==='predicted'?'block':'none';changePanel.style.display=tab==='change'?'block':'none';forecastPanel.style.display=tab==='forecast'?'block':'none';decisionPanel.style.display=tab==='decision'?'block':'none';info.classList.remove('show');if(tab==='observed'){showObserved();setTimeout(()=>map.invalidateSize(),50);}if(tab==='predicted')showPred();if(tab==='change')showChange();if(tab==='forecast')showForecast();if(tab==='decision')showDecisionSupport()});

document.querySelectorAll('[data-obsmode]').forEach(b=>b.onclick=()=>{
  obsMode=b.dataset.obsmode;
  document.querySelectorAll('[data-obsmode]').forEach(x=>x.classList.toggle('active',x===b));
  showObserved();
});
document.querySelectorAll('[data-ptype]').forEach(b=>b.onclick=()=>{ptype=b.dataset.ptype;document.querySelectorAll('[data-ptype]').forEach(x=>x.classList.toggle('active',x===b));showPred()});
adminToggle.onchange=e=>e.target.checked?adminLayer.addTo(map):map.removeLayer(adminLayer);
pointsToggle.onchange=e=>{if(e.target.checked){if(tab==='observed')showObserved();else{points=L.geoJSON(observedGeo,{pointToLayer:(f,ll)=>L.circleMarker(ll,{radius:3,color:'#173f35',fillColor:'#fff',fillOpacity:1,weight:1})}).addTo(map)}}else if(points){map.removeLayer(points);points=null}};
opacity.oninput=e=>{opacityText.textContent=Math.round(+e.target.value*100)+'%';if(raster)raster.setOpacity(+e.target.value);if(advancedLayer)advancedLayer.setOpacity(+e.target.value)};
rebuild();showObserved();


/* ===== Hue-SmartSoil Decision Support v10 ===== */
let dsMode='overall';

const DS_Q={
  Navail25:3.14776, Navail50:5.25, Navail75:7.60,
  Pavail25:6.50, Pavail50:7.50,
  Kavail25:6.825, Kavail50:7.85,
  OM25:2.590577, OM50:2.918128,
  CEC25:5.465, CEC50:7.50,
  Urea50:150
};
const SD_LIMITS={
  pH:{median:0.0256,p95:0.0781},
  K:{median:0.3505,p95:1.0768},
  P:{median:0.2346,p95:0.4143}
};

function dsVal(v,d=2){return v===null||v===undefined||!Number.isFinite(Number(v))?'—':Number(v).toFixed(d)}
function dsClass(level){return level==='high'?'high':level==='medium'?'med':level==='low'?'low':'infox'}
function dsColor(level){return level==='high'?'#c95e4b':level==='medium'?'#d7a832':level==='low'?'#4a9b78':'#5f83ad'}
function dsLabel(level){return level==='high'?'Cao':level==='medium'?'Trung bình':level==='low'?'Thấp':'Xác minh'}

function fieldRules(p){
  const cards=[];
  const ph=Number(p.pH), n=Number(p.N_avail), pp=Number(p.P), k=Number(p.K),
        om=Number(p.SOM), cec=Number(p.CEC), urea=Number(p.urea_kg_ha),
        lime=Number(p.lime_kg_ha), hand=Number(p.hand_m);

  // Acidity: thresholds supported by national rice extension guidance, but no Hue-specific dose is imposed.
  if(Number.isFinite(ph)){
    if(ph<4.0){
      cards.push({topic:'Độ chua',level:'high',action:'Ưu tiên khử chua / xem xét bón vôi',
        why:`pH KCl ${ph.toFixed(2)} < 4,0. Đất rất chua; nên xác nhận lại tại ruộng và xây dựng liều vôi phù hợp loại đất Huế.`});
    }else if(ph<5.0){
      cards.push({topic:'Độ chua',level:'medium',action:'Xem xét cải thiện độ chua',
        why:`pH KCl ${ph.toFixed(2)} nằm trong khoảng 4,0–5,0. Theo hướng dẫn lúa quốc gia, đây là khoảng có thể cần xử lý vôi; không áp dụng máy móc liều của vùng khác.`});
    }else if(ph<5.5){
      cards.push({topic:'Độ chua',level:'low',action:'Theo dõi pH; chưa ưu tiên bón vôi mạnh',
        why:`pH ${ph.toFixed(2)} hơi chua nhưng gần vùng thuận lợi cho lúa và hiệu quả sử dụng lân.`});
    }else{
      cards.push({topic:'Độ chua',level:'low',action:'Không ưu tiên khử chua',
        why:`pH ${ph.toFixed(2)} không cho thấy nhu cầu khử chua cấp thiết.`});
    }
  }

  // N: relative screening because available-N analytical thresholds are method/locality dependent.
  if(Number.isFinite(n)){
    if(n<=DS_Q.Navail25){
      if(Number.isFinite(urea) && urea>DS_Q.Urea50){
        cards.push({topic:'Đạm (N)',level:'high',action:'Tối ưu hiệu quả N trước khi tăng lượng đạm',
          why:`N dễ tiêu ${n.toFixed(2)} mg/100 g thuộc nhóm thấp tương đối, nhưng urê báo cáo ${urea.toFixed(0)} kg/ha cao hơn trung vị điều tra. Ưu tiên kiểm tra thời điểm bón, chia lần bón, quản lý nước và bảng so màu lá.`});
      }else{
        cards.push({topic:'Đạm (N)',level:'medium',action:'Xem xét bổ sung/điều chỉnh N có kiểm soát',
          why:`N dễ tiêu ${n.toFixed(2)} mg/100 g thuộc 25% thấp nhất của 80 ruộng. Xác nhận tình trạng cây, năng suất mục tiêu và lượng N hiện dùng trước khi tăng urê.`});
      }
    }else if(n>=DS_Q.Navail75){
      cards.push({topic:'Đạm (N)',level:'low',action:'Không tự động tăng đạm',
        why:`N dễ tiêu ${n.toFixed(2)} mg/100 g thuộc nhóm cao tương đối. Bón thêm N chỉ nên dựa trên nhu cầu cây và theo dõi màu lá.`});
    }else{
      cards.push({topic:'Đạm (N)',level:'low',action:'Duy trì N cân đối và chia lần bón',
        why:`N dễ tiêu ${n.toFixed(2)} mg/100 g nằm trong khoảng giữa của bộ dữ liệu.`});
    }
  }

  if(Number.isFinite(pp)){
    if(pp<=DS_Q.Pavail25){
      const acidNote=Number.isFinite(ph)&&ph<4.5?' pH thấp có thể làm giảm hiệu quả sử dụng P, nên xử lý độ chua song song.':'';
      cards.push({topic:'Lân (P)',level:'medium',action:'Xem xét tăng hiệu quả/bổ sung P',
        why:`P dễ tiêu ${pp.toFixed(2)} mg/100 g thuộc nhóm thấp tương đối.${acidNote}`});
    }else{
      cards.push({topic:'Lân (P)',level:'low',action:'Chưa ưu tiên tăng P chỉ dựa trên phép đo này',
        why:`P dễ tiêu ${pp.toFixed(2)} mg/100 g không thuộc 25% thấp nhất của bộ dữ liệu.`});
    }
  }

  if(Number.isFinite(k)){
    if(k<=DS_Q.Kavail25){
      const split=(Number.isFinite(cec)&&cec<=DS_Q.CEC25)||(Number.isFinite(om)&&om<=DS_Q.OM25);
      cards.push({topic:'Kali (K)',level:'medium',action:split?'Xem xét bổ sung K và chia lần bón':'Xem xét bổ sung/điều chỉnh K',
        why:`K dễ tiêu ${k.toFixed(2)} mg/100 g thuộc nhóm thấp tương đối.${split?' CEC/OM thấp làm tăng lý do nên tránh bón dồn một lần.':''}`});
    }else{
      cards.push({topic:'Kali (K)',level:'low',action:'Không ưu tiên tăng K',
        why:`K dễ tiêu ${k.toFixed(2)} mg/100 g không thuộc nhóm thấp nhất hiện tại.`});
    }
  }

  if(Number.isFinite(om)){
    if(om<=DS_Q.OM25){
      cards.push({topic:'Chất hữu cơ',level:'medium',action:'Tăng nguồn hữu cơ và hoàn trả tàn dư hợp lý',
        why:`OM ${om.toFixed(2)}% thuộc 25% thấp nhất của 80 ruộng. Có thể ưu tiên phân hữu cơ, quản lý rơm rạ/cây phân xanh phù hợp.`});
    }else{
      cards.push({topic:'Chất hữu cơ',level:'low',action:'Duy trì nguồn hữu cơ',
        why:`OM ${om.toFixed(2)}% không thuộc nhóm thấp nhất của bộ dữ liệu.`});
    }
  }

  if(Number.isFinite(cec)&&cec<=DS_Q.CEC25){
    cards.push({topic:'CEC',level:'medium',action:'Ưu tiên hữu cơ và chia nhỏ lần bón',
      why:`CEC ${cec.toFixed(2)} cmol(+)/kg thuộc nhóm thấp tương đối; khả năng giữ cation/dinh dưỡng có thể hạn chế.`});
  }

  if(Number.isFinite(hand)&&hand<0.5){
    cards.push({topic:'Nước/địa hình',level:'medium',action:'Theo dõi úng và điều tiết nước',
      why:`HAND ${hand.toFixed(2)} m cho thấy vị trí rất thấp so với mạng thoát nước dẫn xuất; nên chú ý thoát nước và không quy mọi triệu chứng cho thiếu phân.`});
  }

  if(Number.isFinite(lime)&&lime>0 && Number.isFinite(ph)&&ph<5.0){
    cards.push({topic:'Đối chiếu quản lý',level:'info',action:'Kiểm tra hiệu quả lần bón vôi hiện tại',
      why:`Phiếu quản lý báo cáo đã dùng khoảng ${lime.toFixed(0)} kg/ha vôi nhưng pH vẫn thấp; cần kiểm tra thời điểm, loại vật liệu, cách bón và pH sau xử lý.`});
  }
  return cards;
}

function filterCards(cards){
  if(dsMode==='acid') return cards.filter(c=>['Độ chua','Lân (P)'].includes(c.topic));
  if(dsMode==='nutrient') return cards.filter(c=>['Đạm (N)','Lân (P)','Kali (K)'].includes(c.topic));
  if(dsMode==='soil') return cards.filter(c=>['Chất hữu cơ','CEC','Nước/địa hình'].includes(c.topic));
  return cards;
}

function priorityScore(cards){
  let s=0;
  cards.forEach(c=>{if(c.level==='high')s+=3;else if(c.level==='medium')s+=1;});
  return s;
}
function priorityLevel(cards){
  if(cards.some(c=>c.level==='high')) return 'high';
  if(cards.some(c=>c.level==='medium')) return 'medium';
  return 'low';
}

function renderDecisionCards(cards, observed=true, safety=''){
  const box=document.getElementById('decisionBox');
  const deck=document.getElementById('decisionCards');
  const safe=document.getElementById('decisionSafety');
  if(!box||!deck||!safe)return;
  box.style.display='block';
  const use=filterCards(cards);
  deck.innerHTML=use.length?use.map(c=>`<div class="ds-card ${dsClass(c.level)}"><b>${c.topic} · ${dsLabel(c.level)} — ${c.action}</b><p>${c.why}</p></div>`).join(''):
    '<div class="ds-card infox"><b>Chưa có đủ dữ liệu</b><p>Không có quy tắc phù hợp với chế độ đang chọn.</p></div>';
  safe.innerHTML=safety || '';
  safe.style.display=safe.innerHTML.trim()?'':'none';
}

function fillExtendedObserved(p){
  const ex=document.getElementById('extendedMeasured');
  if(!ex)return;
  ex.style.display='block';
  document.getElementById('mNavail').textContent=dsVal(p.N_avail);
  document.getElementById('mNtotal').textContent=dsVal(p.N_total,3);
  document.getElementById('mPtotal').textContent=dsVal(p.P_total,3);
  document.getElementById('mKtotal').textContent=dsVal(p.K_total,3);
  document.getElementById('mBulk').textContent=dsVal(p.bulk_density,2);
  document.getElementById('mTexture').textContent=
    `${dsVal(p.sand,1)}% cát · ${dsVal(p.silt,1)}% limon · ${dsVal(p.clay,1)}% sét`;
  document.getElementById('mUrea').textContent=dsVal(p.urea_kg_ha,0);
  document.getElementById('mNPK').textContent=dsVal(p.npk_kg_ha,0);
  document.getElementById('mKCl').textContent=dsVal(p.kcl_kg_ha,0);
  document.getElementById('mLime').textContent=dsVal(p.lime_kg_ha,0);
  document.getElementById('mOrganic').textContent=Number(p.organic_used)===1?'Có':Number(p.organic_used)===0?'Không':'—';
  document.getElementById('mYield').textContent=dsVal(p.mean_yield_t_ha,2);
}

const _obsInfoV8=obsInfo;
obsInfo=function(f){
  _obsInfoV8(f);
  const p=f.properties;
  fillExtendedObserved(p);
  renderDecisionCards(fieldRules(p),true);
  infoNote.textContent='';
};

function hideExtendedForRaster(){
  const ex=document.getElementById('extendedMeasured'); if(ex)ex.style.display='none';
  const db=document.getElementById('decisionBox'); if(db)db.style.display='none';
}

function predCards(v){
  const p={pH:v.pH,P:v.P,K:v.K,SOM:null,CEC:null,N_avail:null};
  const cards=fieldRules(p).filter(c=>['Độ chua','Lân (P)','Kali (K)'].includes(c.topic));
  return cards;
}
function predConfidence(v){
  const sd=v[predProp+'sd'], lim=SD_LIMITS[predProp];
  if(!Number.isFinite(Number(sd))||!lim)return {level:'Xác minh',text:'Không đọc được SD_pred tại pixel.'};
  if(sd>lim.p95)return {level:'Thấp',text:`SD_pred ${Number(sd).toFixed(3)} vượt P95 của lớp ${predProp}; nên lấy mẫu trước khi can thiệp.`};
  if(sd>lim.median)return {level:'Trung bình',text:`SD_pred ${Number(sd).toFixed(3)} nằm giữa median và P95; chỉ dùng để sàng lọc.`};
  return {level:'Khá',text:`SD_pred ${Number(sd).toFixed(3)} nằm ở nửa thấp của phân bố bất định mô hình.`};
}

// Extra map click handler: enrich predicted-pixel information after the v8 handler has populated it.
map.on('click',e=>{
  if(tab!=='predicted')return;
  const v=predVals(e.latlng.lat,e.latlng.lng);
  const cf=predConfidence(v);
  const ex=document.getElementById('extendedMeasured'); if(ex)ex.style.display='none';
  renderDecisionCards(predCards(v),false,
    '');
});

// Generic clicks outside observed fields should not retain an old field recommendation.
map.on('click',e=>{
  if(tab==='observed'){
    const clickPt=map.latLngToContainerPoint(e.latlng);
    let near=false;
    observedGeo.features.forEach(f=>{
      const c=f.geometry.coordinates, fp=map.latLngToContainerPoint([c[1],c[0]]);
      if(clickPt.distanceTo(fp)<=18)near=true;
    });
    if(!near)hideExtendedForRaster();
  }
});

function showDecisionSupport(){
  clearMap();
  if(points){map.removeLayer(points);points=null;}
  hideExtendedForRaster();
  points=L.geoJSON(observedGeo,{
    pointToLayer:(f,ll)=>{
      const cards=filterCards(fieldRules(f.properties));
      const lev=priorityLevel(cards);
      return L.circleMarker(ll,{radius:9.5,color:'#fff',weight:2.3,fillColor:dsColor(lev),fillOpacity:.96,bubblingMouseEvents:false});
    },
    onEachFeature:(f,l)=>{
      const cards=filterCards(fieldRules(f.properties)), lev=priorityLevel(cards), score=priorityScore(cards);
      l.bindTooltip(`<b>${f.properties.field_id}</b><br>Ưu tiên: ${dsLabel(lev)} · score ${score}`,{direction:'top',sticky:true});
      l.on('click',e=>{if(e&&e.originalEvent)L.DomEvent.stopPropagation(e.originalEvent);obsInfo(f);infoTag.textContent='⚙ Hỗ trợ quyết định từ dữ liệu field';});
    }
  }).addTo(map);
  title('Hỗ trợ canh tác · 80 ruộng','Màu điểm thể hiện mức ưu tiên quản lý theo quy tắc sàng lọc; click field để xem khuyến nghị');
  legendTitle.textContent='Mức ưu tiên quản lý';
  legendGrad.style.background='linear-gradient(90deg,#4a9b78,#d7a832,#c95e4b)';
  legendMin.textContent='Thấp';legendMax.textContent='Cao';
  legendNote.textContent='Mức ưu tiên không phải liều phân. Tất cả quyết định đầu vào cần xác nhận tại ruộng.';
  opacityUI(false);
  pointsToggle.checked=true;
}

document.querySelectorAll('[data-dsmode]').forEach(b=>b.onclick=()=>{
  dsMode=b.dataset.dsmode;
  document.querySelectorAll('[data-dsmode]').forEach(x=>x.classList.toggle('active',x===b));
  if(tab==='decision')showDecisionSupport();
});

/* source note:
   - Trung tâm Khuyến nông Quốc gia: Quy trình/kỹ thuật canh tác lúa chất lượng cao và phát thải thấp.
   - pH KCl 4.0–5.0: có thể cần xử lý vôi; <4.0: chua mạnh.
   - Lượng vật tư của các quy trình vùng khác KHÔNG được tự động chuyển thành liều khuyến nghị cho Huế.
   - N management: ưu tiên bón cân đối, chia theo giai đoạn và dùng bảng so màu lá.
*/

// Model summary uses the newly trained 3-model / 10-target results (2026-11-14).
const newModelRows=[{"target": "ph_kcl", "model": "LinearRegression", "R2": 0.7887, "RMSE": 0.17388, "MAE": 0.14161, "n_train": 120, "n_test": 40}, {"target": "ph_kcl", "model": "RandomForest", "R2": 0.76415, "RMSE": 0.1837, "MAE": 0.14835, "n_train": 120, "n_test": 40}, {"target": "ph_kcl", "model": "XGBoost", "R2": 0.65673, "RMSE": 0.22163, "MAE": 0.18349, "n_train": 120, "n_test": 40}, {"target": "om_pct", "model": "LinearRegression", "R2": 0.08461, "RMSE": 0.7086, "MAE": 0.58272, "n_train": 120, "n_test": 40}, {"target": "om_pct", "model": "RandomForest", "R2": -0.31826, "RMSE": 0.85036, "MAE": 0.65381, "n_train": 120, "n_test": 40}, {"target": "om_pct", "model": "XGBoost", "R2": -0.9809, "RMSE": 1.04239, "MAE": 0.67197, "n_train": 120, "n_test": 40}, {"target": "cec_cmol_kg", "model": "LinearRegression", "R2": 0.38118, "RMSE": 1.58971, "MAE": 1.17705, "n_train": 120, "n_test": 40}, {"target": "cec_cmol_kg", "model": "RandomForest", "R2": -0.04884, "RMSE": 2.06963, "MAE": 1.39821, "n_train": 120, "n_test": 40}, {"target": "cec_cmol_kg", "model": "XGBoost", "R2": -0.05922, "RMSE": 2.07984, "MAE": 1.41959, "n_train": 120, "n_test": 40}, {"target": "p2o5_available_mg_100g", "model": "LinearRegression", "R2": 0.22366, "RMSE": 1.44886, "MAE": 1.18862, "n_train": 120, "n_test": 40}, {"target": "p2o5_available_mg_100g", "model": "RandomForest", "R2": 0.27589, "RMSE": 1.39927, "MAE": 1.19126, "n_train": 120, "n_test": 40}, {"target": "p2o5_available_mg_100g", "model": "XGBoost", "R2": 0.41259, "RMSE": 1.26029, "MAE": 1.04701, "n_train": 120, "n_test": 40}, {"target": "k2o_available_mg_100g", "model": "LinearRegression", "R2": 0.28601, "RMSE": 1.40482, "MAE": 1.08456, "n_train": 120, "n_test": 40}, {"target": "k2o_available_mg_100g", "model": "RandomForest", "R2": 0.37614, "RMSE": 1.31317, "MAE": 1.01973, "n_train": 120, "n_test": 40}, {"target": "k2o_available_mg_100g", "model": "XGBoost", "R2": 0.31446, "RMSE": 1.37655, "MAE": 1.00997, "n_train": 120, "n_test": 40}, {"target": "sand_pct", "model": "LinearRegression", "R2": 0.67311, "RMSE": 1.15239, "MAE": 0.77747, "n_train": 120, "n_test": 40}, {"target": "sand_pct", "model": "RandomForest", "R2": 0.76344, "RMSE": 0.98032, "MAE": 0.45293, "n_train": 120, "n_test": 40}, {"target": "sand_pct", "model": "XGBoost", "R2": 0.76919, "RMSE": 0.96833, "MAE": 0.51202, "n_train": 120, "n_test": 40}, {"target": "silt_pct", "model": "LinearRegression", "R2": 0.83366, "RMSE": 1.24857, "MAE": 0.88115, "n_train": 120, "n_test": 40}, {"target": "silt_pct", "model": "RandomForest", "R2": 0.94893, "RMSE": 0.69183, "MAE": 0.48814, "n_train": 120, "n_test": 40}, {"target": "silt_pct", "model": "XGBoost", "R2": 0.91988, "RMSE": 0.86655, "MAE": 0.6175, "n_train": 120, "n_test": 40}, {"target": "clay_pct", "model": "LinearRegression", "R2": 0.37551, "RMSE": 1.59755, "MAE": 0.96755, "n_train": 120, "n_test": 40}, {"target": "clay_pct", "model": "RandomForest", "R2": 0.61572, "RMSE": 1.25318, "MAE": 0.76997, "n_train": 120, "n_test": 40}, {"target": "clay_pct", "model": "XGBoost", "R2": 0.65507, "RMSE": 1.18729, "MAE": 0.72266, "n_train": 120, "n_test": 40}, {"target": "n_total_pct", "model": "LinearRegression", "R2": -0.72475, "RMSE": 0.02444, "MAE": 0.02003, "n_train": 120, "n_test": 40}, {"target": "n_total_pct", "model": "RandomForest", "R2": 0.43115, "RMSE": 0.01404, "MAE": 0.01134, "n_train": 120, "n_test": 40}, {"target": "n_total_pct", "model": "XGBoost", "R2": 0.42413, "RMSE": 0.01412, "MAE": 0.01131, "n_train": 120, "n_test": 40}, {"target": "n_available_mg_100g", "model": "LinearRegression", "R2": 0.79851, "RMSE": 1.30279, "MAE": 1.01964, "n_train": 120, "n_test": 40}, {"target": "n_available_mg_100g", "model": "RandomForest", "R2": 0.83397, "RMSE": 1.1826, "MAE": 0.8812, "n_train": 120, "n_test": 40}, {"target": "n_available_mg_100g", "model": "XGBoost", "R2": 0.74891, "RMSE": 1.45433, "MAE": 1.04914, "n_train": 120, "n_test": 40}];
const newModelLabels={"ph_kcl": ["pH đất", "Mức độ chua của đất"], "om_pct": ["Chất hữu cơ", "Hàm lượng chất hữu cơ trong đất"], "cec_cmol_kg": ["CEC", "Khả năng giữ dinh dưỡng của đất"], "p2o5_available_mg_100g": ["Lân dễ tiêu", "Nguồn lân cây có thể sử dụng"], "k2o_available_mg_100g": ["Kali dễ tiêu", "Nguồn kali cây có thể sử dụng"], "sand_pct": ["Cát", "Tỷ lệ cát trong đất"], "silt_pct": ["Limon", "Tỷ lệ limon trong đất"], "clay_pct": ["Sét", "Tỷ lệ sét trong đất"], "n_total_pct": ["Nitơ tổng số", "Lượng nitơ tổng trong đất"], "n_available_mg_100g": ["Nitơ dễ tiêu", "Nguồn nitơ có thể cung cấp cho cây"]};
const newModelOrder=['ph_kcl','n_available_mg_100g','n_total_pct','p2o5_available_mg_100g','k2o_available_mg_100g','om_pct','cec_cmol_kg','sand_pct','silt_pct','clay_pct'];
let selectedNewTarget='ph_kcl';
function newModelName(x){return x==='LinearRegression'?'Hồi quy tuyến tính':x==='RandomForest'?'Rừng ngẫu nhiên (RF)':'XGBoost'}
function newModelRating(r){return r>=.7?'Khả năng dự đoán tốt trên dữ liệu kiểm tra':r>=.4?'Có tín hiệu dự đoán, cần cải thiện thêm':r>=0?'Độ tin cậy còn hạn chế':'Chưa phù hợp để dự đoán'}
function newModelRender(){
 const list=document.getElementById('modelTargetBtns');if(!list)return;
 list.innerHTML='';newModelOrder.forEach(t=>{const b=document.createElement('button');b.className='choice'+(t===selectedNewTarget?' active':'');b.innerHTML='<b>'+newModelLabels[t][0]+'</b><small>Xem kết quả</small>';b.onclick=()=>{selectedNewTarget=t;newModelRender()};list.appendChild(b)});
 const arr=newModelRows.filter(x=>x.target===selectedNewTarget).sort((a,b)=>b.R2-a.R2),best=arr[0];
 const rating=newModelRating(best.R2);
 let html='<h3>'+newModelLabels[selectedNewTarget][0]+'</h3><p>'+newModelLabels[selectedNewTarget][1]+'</p>';
 html+='<span class="model-pill">'+rating+'</span><p><b>Phương pháp phù hợp nhất trong lần thử này:</b> '+newModelName(best.model)+'</p>';
 const min=Math.min(...arr.map(x=>x.R2)),max=Math.max(...arr.map(x=>x.R2));
 arr.forEach(x=>{const pct=Math.max(5,Math.round((x.R2-min+.08)/(max-min+.16)*100));html+='<div class="model-bar"><div class="model-bar-top"><span>'+newModelName(x.model)+'</span><strong>'+(x===best?'Phù hợp nhất':'So sánh')+'</strong></div><div class="model-track"><div class="model-fill '+(x===best?'best':'')+'" style="width:'+pct+'%"></div></div></div>'});
 if(['sand_pct','silt_pct','clay_pct'].includes(selectedNewTarget))html+='<div class="model-caution">Một phần dữ liệu thành phần cơ giới được khôi phục từ nguồn không gian. Cần xác minh trước khi dùng kết quả để ra quyết định.</div>';
 html+='<p class="ds-help">So sánh dựa trên 40 bản ghi kiểm tra của 20 ruộng chưa dùng để huấn luyện. Kết quả này chưa chứng minh độ chính xác cho bản đồ 100 m hoặc năm 2027.</p>';
 document.getElementById('modelDetail').innerHTML=html;
 let tech='<table><thead><tr><th>Mô hình</th><th>R²</th><th>RMSE</th><th>MAE</th></tr></thead><tbody>';
 arr.forEach(x=>{tech+='<tr><td>'+newModelName(x.model)+'</td><td>'+x.R2.toFixed(3)+'</td><td>'+x.RMSE.toFixed(3)+'</td><td>'+x.MAE.toFixed(3)+'</td></tr>'});
 document.getElementById('modelTechnical').innerHTML=tech+'</tbody></table><p class="ds-help">Thông số được giữ để phục vụ kiểm tra khoa học; không cần thiết khi xem thông tin ruộng.</p>';
}
// === Hue-SmartSoil v12: 100-m IDW visualizations from 80 measured fields ===
const newRasterAssets={"ph_kcl__2026":{"datauri":"","title":"pH đất · 2026 (IDW)","unit":"pH","cmap":"viridis","vmin":4.31964,"vmax":5.718919699999999,"bounds":[[15.99467500000003,107.03448600000007],[16.74291800000003,108.19492855700008]],"note":"Ngoại suy lân cận từ raster IDW 2026 đến ranh giới hành chính; chưa kiểm định ngoài vùng lấy mẫu. Không phải dự báo RF/XGBoost."},"ph_kcl__2027_constant":{"datauri":"assets/7b0e261cfd9892e53eda.webp","title":"pH đất · 2027 giữ nguyên","unit":"pH","cmap":"viridis","vmin":4.31964,"vmax":5.718919699999999,"bounds":[[15.99467500000003,107.03448600000007],[16.74291800000003,108.19492855700008]],"note":"Ngoại suy lân cận từ raster IDW hiện có đến ranh giới hành chính; độ tin cậy giảm khi xa ruộng lấy mẫu. Chưa kiểm định cho năm 2027."},"ph_kcl__2027_linear":{"datauri":"assets/09a96e24d9033310b6ce.webp","title":"pH đất · 2027 ngoại suy tuyến tính","unit":"pH","cmap":"viridis","vmin":4.31964,"vmax":5.718919699999999,"bounds":[[15.99467500000003,107.03448600000007],[16.74291800000003,108.19492855700008]],"note":"Ngoại suy lân cận từ raster IDW hiện có đến ranh giới hành chính; độ tin cậy giảm khi xa ruộng lấy mẫu. Chưa kiểm định cho năm 2027."},"om_pct__2026":{"datauri":"","title":"Hữu cơ · 2026 (IDW)","unit":"%","cmap":"YlGn","vmin":1.7678,"vmax":4.5287999999999995,"bounds":[[15.99467500000003,107.03448600000007],[16.74291800000003,108.19492855700008]],"note":"Ngoại suy lân cận từ raster IDW 2026 đến ranh giới hành chính; chưa kiểm định ngoài vùng lấy mẫu. Không phải dự báo RF/XGBoost."},"om_pct__2027_constant":{"datauri":"assets/67bf62a862312f422e4e.webp","title":"Hữu cơ · 2027 giữ nguyên","unit":"%","cmap":"YlGn","vmin":1.7678,"vmax":4.5287999999999995,"bounds":[[15.99467500000003,107.03448600000007],[16.74291800000003,108.19492855700008]],"note":"Ngoại suy lân cận từ raster IDW hiện có đến ranh giới hành chính; độ tin cậy giảm khi xa ruộng lấy mẫu. Chưa kiểm định cho năm 2027."},"om_pct__2027_linear":{"datauri":"assets/4f8073800f0ac0c6387a.webp","title":"Hữu cơ · 2027 ngoại suy tuyến tính","unit":"%","cmap":"YlGn","vmin":1.7678,"vmax":4.5287999999999995,"bounds":[[15.99467500000003,107.03448600000007],[16.74291800000003,108.19492855700008]],"note":"Ngoại suy lân cận từ raster IDW hiện có đến ranh giới hành chính; độ tin cậy giảm khi xa ruộng lấy mẫu. Chưa kiểm định cho năm 2027."},"cec_cmol_kg__2026":{"datauri":"","title":"CEC · 2026 (IDW)","unit":"cmol(+)/kg","cmap":"YlOrRd","vmin":3.7403999999999997,"vmax":11.6,"bounds":[[15.99467500000003,107.03448600000007],[16.74291800000003,108.19492855700008]],"note":"Ngoại suy lân cận từ raster IDW 2026 đến ranh giới hành chính; chưa kiểm định ngoài vùng lấy mẫu. Không phải dự báo RF/XGBoost."},"cec_cmol_kg__2027_constant":{"datauri":"assets/5686325e0429d144f005.webp","title":"CEC · 2027 giữ nguyên","unit":"cmol(+)/kg","cmap":"YlOrRd","vmin":3.7403999999999997,"vmax":11.6,"bounds":[[15.99467500000003,107.03448600000007],[16.74291800000003,108.19492855700008]],"note":"Ngoại suy lân cận từ raster IDW hiện có đến ranh giới hành chính; độ tin cậy giảm khi xa ruộng lấy mẫu. Chưa kiểm định cho năm 2027."},"cec_cmol_kg__2027_linear":{"datauri":"assets/612d3eab2c0a3b5c86b1.webp","title":"CEC · 2027 ngoại suy tuyến tính","unit":"cmol(+)/kg","cmap":"YlOrRd","vmin":3.7403999999999997,"vmax":11.6,"bounds":[[15.99467500000003,107.03448600000007],[16.74291800000003,108.19492855700008]],"note":"Ngoại suy lân cận từ raster IDW hiện có đến ranh giới hành chính; độ tin cậy giảm khi xa ruộng lấy mẫu. Chưa kiểm định cho năm 2027."},"p2o5_available_mg_100g__2026":{"datauri":"","title":"Lân dễ tiêu · 2026 (IDW)","unit":"mg/100 g","cmap":"magma","vmin":5.3,"vmax":12.6,"bounds":[[15.99467500000003,107.03448600000007],[16.74291800000003,108.19492855700008]],"note":"Ngoại suy lân cận từ raster IDW 2026 đến ranh giới hành chính; chưa kiểm định ngoài vùng lấy mẫu. Không phải dự báo RF/XGBoost."},"p2o5_available_mg_100g__2027_constant":{"datauri":"assets/45cc1a382bb67a6ac1af.webp","title":"Lân dễ tiêu · 2027 giữ nguyên","unit":"mg/100 g","cmap":"magma","vmin":5.3,"vmax":12.6,"bounds":[[15.99467500000003,107.03448600000007],[16.74291800000003,108.19492855700008]],"note":"Ngoại suy lân cận từ raster IDW hiện có đến ranh giới hành chính; độ tin cậy giảm khi xa ruộng lấy mẫu. Chưa kiểm định cho năm 2027."},"p2o5_available_mg_100g__2027_linear":{"datauri":"assets/35c48b6042f104758b21.webp","title":"Lân dễ tiêu · 2027 ngoại suy tuyến tính","unit":"mg/100 g","cmap":"magma","vmin":5.3,"vmax":12.6,"bounds":[[15.99467500000003,107.03448600000007],[16.74291800000003,108.19492855700008]],"note":"Ngoại suy lân cận từ raster IDW hiện có đến ranh giới hành chính; độ tin cậy giảm khi xa ruộng lấy mẫu. Chưa kiểm định cho năm 2027."},"k2o_available_mg_100g__2026":{"datauri":"","title":"Kali dễ tiêu · 2026 (IDW)","unit":"mg/100 g","cmap":"plasma","vmin":4.9,"vmax":13.623636363636365,"bounds":[[15.99467500000003,107.03448600000007],[16.74291800000003,108.19492855700008]],"note":"Ngoại suy lân cận từ raster IDW 2026 đến ranh giới hành chính; chưa kiểm định ngoài vùng lấy mẫu. Không phải dự báo RF/XGBoost."},"k2o_available_mg_100g__2027_constant":{"datauri":"assets/f47d5cfe595c50691526.webp","title":"Kali dễ tiêu · 2027 giữ nguyên","unit":"mg/100 g","cmap":"plasma","vmin":4.9,"vmax":13.623636363636365,"bounds":[[15.99467500000003,107.03448600000007],[16.74291800000003,108.19492855700008]],"note":"Ngoại suy lân cận từ raster IDW hiện có đến ranh giới hành chính; độ tin cậy giảm khi xa ruộng lấy mẫu. Chưa kiểm định cho năm 2027."},"k2o_available_mg_100g__2027_linear":{"datauri":"assets/b665745b728df651fb5d.webp","title":"Kali dễ tiêu · 2027 ngoại suy tuyến tính","unit":"mg/100 g","cmap":"plasma","vmin":4.9,"vmax":13.623636363636365,"bounds":[[15.99467500000003,107.03448600000007],[16.74291800000003,108.19492855700008]],"note":"Ngoại suy lân cận từ raster IDW hiện có đến ranh giới hành chính; độ tin cậy giảm khi xa ruộng lấy mẫu. Chưa kiểm định cho năm 2027."},"sand_pct__2026":{"datauri":"","title":"Cát · 2026 (IDW)","unit":"%","cmap":"viridis","vmin":33.25,"vmax":40.275,"bounds":[[15.99467500000003,107.03448600000007],[16.74291800000003,108.19492855700008]],"note":"Ngoại suy lân cận từ raster IDW 2026 đến ranh giới hành chính; chưa kiểm định ngoài vùng lấy mẫu. Không phải dự báo RF/XGBoost."},"sand_pct__2027_constant":{"datauri":"assets/ba962e4d349180afe4fa.webp","title":"Cát · 2027 giữ nguyên","unit":"%","cmap":"viridis","vmin":33.25,"vmax":40.275,"bounds":[[15.99467500000003,107.03448600000007],[16.74291800000003,108.19492855700008]],"note":"Ngoại suy lân cận từ raster IDW hiện có đến ranh giới hành chính; độ tin cậy giảm khi xa ruộng lấy mẫu. Chưa kiểm định cho năm 2027."},"sand_pct__2027_linear":{"datauri":"assets/ba962e4d349180afe4fa.webp","title":"Cát · 2027 ngoại suy tuyến tính","unit":"%","cmap":"viridis","vmin":33.25,"vmax":40.275,"bounds":[[15.99467500000003,107.03448600000007],[16.74291800000003,108.19492855700008]],"note":"Ngoại suy lân cận từ raster IDW hiện có đến ranh giới hành chính; độ tin cậy giảm khi xa ruộng lấy mẫu. Chưa kiểm định cho năm 2027."},"silt_pct__2026":{"datauri":"","title":"Limon · 2026 (IDW)","unit":"%","cmap":"viridis","vmin":25.725,"vmax":37.1,"bounds":[[15.99467500000003,107.03448600000007],[16.74291800000003,108.19492855700008]],"note":"Ngoại suy lân cận từ raster IDW 2026 đến ranh giới hành chính; chưa kiểm định ngoài vùng lấy mẫu. Không phải dự báo RF/XGBoost."},"silt_pct__2027_constant":{"datauri":"assets/4ffadd6a81bbb6f37d85.webp","title":"Limon · 2027 giữ nguyên","unit":"%","cmap":"viridis","vmin":25.725,"vmax":37.1,"bounds":[[15.99467500000003,107.03448600000007],[16.74291800000003,108.19492855700008]],"note":"Ngoại suy lân cận từ raster IDW hiện có đến ranh giới hành chính; độ tin cậy giảm khi xa ruộng lấy mẫu. Chưa kiểm định cho năm 2027."},"silt_pct__2027_linear":{"datauri":"assets/4ffadd6a81bbb6f37d85.webp","title":"Limon · 2027 ngoại suy tuyến tính","unit":"%","cmap":"viridis","vmin":25.725,"vmax":37.1,"bounds":[[15.99467500000003,107.03448600000007],[16.74291800000003,108.19492855700008]],"note":"Ngoại suy lân cận từ raster IDW hiện có đến ranh giới hành chính; độ tin cậy giảm khi xa ruộng lấy mẫu. Chưa kiểm định cho năm 2027."},"clay_pct__2026":{"datauri":"","title":"Sét · 2026 (IDW)","unit":"%","cmap":"viridis","vmin":26.9,"vmax":35.15,"bounds":[[15.99467500000003,107.03448600000007],[16.74291800000003,108.19492855700008]],"note":"Ngoại suy lân cận từ raster IDW 2026 đến ranh giới hành chính; chưa kiểm định ngoài vùng lấy mẫu. Không phải dự báo RF/XGBoost."},"clay_pct__2027_constant":{"datauri":"assets/999d5ed2646a7284268f.webp","title":"Sét · 2027 giữ nguyên","unit":"%","cmap":"viridis","vmin":26.9,"vmax":35.15,"bounds":[[15.99467500000003,107.03448600000007],[16.74291800000003,108.19492855700008]],"note":"Ngoại suy lân cận từ raster IDW hiện có đến ranh giới hành chính; độ tin cậy giảm khi xa ruộng lấy mẫu. Chưa kiểm định cho năm 2027."},"clay_pct__2027_linear":{"datauri":"assets/999d5ed2646a7284268f.webp","title":"Sét · 2027 ngoại suy tuyến tính","unit":"%","cmap":"viridis","vmin":26.9,"vmax":35.15,"bounds":[[15.99467500000003,107.03448600000007],[16.74291800000003,108.19492855700008]],"note":"Ngoại suy lân cận từ raster IDW hiện có đến ranh giới hành chính; độ tin cậy giảm khi xa ruộng lấy mẫu. Chưa kiểm định cho năm 2027."},"n_total_pct__2026":{"datauri":"","title":"Nitơ tổng số · 2026 (IDW)","unit":"%","cmap":"YlGn","vmin":0.06678,"vmax":0.15031999999999995,"bounds":[[15.99467500000003,107.03448600000007],[16.74291800000003,108.19492855700008]],"note":"Ngoại suy lân cận từ raster IDW 2026 đến ranh giới hành chính; chưa kiểm định ngoài vùng lấy mẫu. Không phải dự báo RF/XGBoost."},"n_total_pct__2027_constant":{"datauri":"assets/a3bf2ad14a83cbf908eb.webp","title":"Nitơ tổng số · 2027 giữ nguyên","unit":"%","cmap":"YlGn","vmin":0.06678,"vmax":0.15031999999999995,"bounds":[[15.99467500000003,107.03448600000007],[16.74291800000003,108.19492855700008]],"note":"Ngoại suy lân cận từ raster IDW hiện có đến ranh giới hành chính; độ tin cậy giảm khi xa ruộng lấy mẫu. Chưa kiểm định cho năm 2027."},"n_total_pct__2027_linear":{"datauri":"assets/c157188c37eb51727fcf.webp","title":"Nitơ tổng số · 2027 ngoại suy tuyến tính","unit":"%","cmap":"YlGn","vmin":0.06678,"vmax":0.15031999999999995,"bounds":[[15.99467500000003,107.03448600000007],[16.74291800000003,108.19492855700008]],"note":"Ngoại suy lân cận từ raster IDW hiện có đến ranh giới hành chính; độ tin cậy giảm khi xa ruộng lấy mẫu. Chưa kiểm định cho năm 2027."},"n_available_mg_100g__2026":{"datauri":"","title":"Nitơ dễ tiêu · 2026 (IDW)","unit":"mg/100 g","cmap":"plasma","vmin":0.7505376000000001,"vmax":9.344000000000001,"bounds":[[15.99467500000003,107.03448600000007],[16.74291800000003,108.19492855700008]],"note":"Ngoại suy lân cận từ raster IDW 2026 đến ranh giới hành chính; chưa kiểm định ngoài vùng lấy mẫu. Không phải dự báo RF/XGBoost."},"n_available_mg_100g__2027_constant":{"datauri":"assets/7a3b416436bf21c23d1c.webp","title":"Nitơ dễ tiêu · 2027 giữ nguyên","unit":"mg/100 g","cmap":"plasma","vmin":0.7505376000000001,"vmax":9.344000000000001,"bounds":[[15.99467500000003,107.03448600000007],[16.74291800000003,108.19492855700008]],"note":"Ngoại suy lân cận từ raster IDW hiện có đến ranh giới hành chính; độ tin cậy giảm khi xa ruộng lấy mẫu. Chưa kiểm định cho năm 2027."},"n_available_mg_100g__2027_linear":{"datauri":"assets/e893409f23d58af026e9.webp","title":"Nitơ dễ tiêu · 2027 ngoại suy tuyến tính","unit":"mg/100 g","cmap":"plasma","vmin":0.7505376000000001,"vmax":9.344000000000001,"bounds":[[15.99467500000003,107.03448600000007],[16.74291800000003,108.19492855700008]],"note":"Ngoại suy lân cận từ raster IDW hiện có đến ranh giới hành chính; độ tin cậy giảm khi xa ruộng lấy mẫu. Chưa kiểm định cho năm 2027."}};
for(const k of Object.keys(newRasterAssets)){if(k.endsWith('__2026'))newRasterAssets[k].datauri=newRasterAssets[k.replace('__2026','__2027_constant')].datauri;}

const newRasterOrder=["ph_kcl", "om_pct", "cec_cmol_kg", "p2o5_available_mg_100g", "k2o_available_mg_100g", "sand_pct", "silt_pct", "clay_pct", "n_total_pct", "n_available_mg_100g"];
const newRasterNames={"ph_kcl": "pH KCl", "om_pct": "Chất hữu cơ (SOM)", "cec_cmol_kg": "Dung tích trao đổi cation (CEC)", "p2o5_available_mg_100g": "Lân dễ tiêu", "k2o_available_mg_100g": "Kali dễ tiêu", "sand_pct": "Hàm lượng cát", "silt_pct": "Hàm lượng limon", "clay_pct": "Hàm lượng sét", "n_total_pct": "Nitơ tổng số", "n_available_mg_100g": "Nitơ dễ tiêu"};
let rasterScenario='2027_constant';
function v12RenderButtons(){
 const p=document.getElementById('predBtns'),f=document.getElementById('fpropBtns'),sc=document.getElementById('fscenarioBtns');
 p.innerHTML='';f.innerHTML='';
 newRasterOrder.forEach(t=>{
  for(const [el,isForecast] of [[p,false],[f,true]]){
   const b=document.createElement('button');b.className='choice'+((isForecast?fprop:predProp)===t?' active':'');
   b.innerHTML='<b>'+newRasterNames[t]+'</b>';
   b.onclick=()=>{if(isForecast){fprop=t;v12RenderButtons();showForecast()}else{predProp=t;ptype='prediction';v12RenderButtons();showPred()}};
   el.appendChild(b);
  }
 });
 sc.innerHTML='';[['2027_constant','Giữ nguyên 2026'],['2027_linear','Theo xu hướng 2025–2026']].forEach(([v,label])=>{
  const b=document.createElement('button');b.className='choice'+(rasterScenario===v?' active':'');b.innerHTML='<b>'+label+'</b>';
  b.onclick=()=>{rasterScenario=v;v12RenderButtons();showForecast()};sc.appendChild(b);
 });
}
function v12Show(k){
 const a=newRasterAssets[k];if(!a)return;
 clearMap();if(points){map.removeLayer(points);points=null}
 raster=L.imageOverlay(a.datauri,a.bounds,{opacity:+opacity.value,interactive:false}).addTo(map);
 legendTitle.textContent=(newRasterNames[k.split("__")[0]]||a.title)+" · "+(k.endsWith("__2026")?"2026":"2027");legendGrad.style.background=grads[a.cmap]||grads.viridis;
 legendMin.textContent=fmt(a.vmin);legendMax.textContent=fmt(a.vmax);
 legendNote.textContent=a.unit+' · '+a.note;
 opacityUI(true);
}
showPred=function(){v12Show(predProp+'__2026');title('Bản đồ dự phóng 100 m · '+newRasterNames[predProp],'IDW 2026 · phủ ranh giới hành chính · ngoại suy ngoài vùng lấy mẫu');document.getElementById('modelNote').style.display='none';legendNote.textContent='2026 · '+newRasterAssets[predProp+'__2026'].unit+' · Ngoại suy ngoài vùng lấy mẫu, độ tin cậy giảm theo khoảng cách.';};
showForecast=function(){v12Show(fprop+'__'+rasterScenario);title('Kịch bản 2027 · '+newRasterNames[fprop],rasterScenario==='2027_constant'?'Giả định giữ nguyên mức năm 2026 · mở rộng tới ranh giới hành chính':'Ngoại suy tuyến tính từ chênh lệch 2025–2026 · mở rộng tới ranh giới hành chính');};
// Original rebuild() runs on tab switches and resets buttons; redraw after each tab selection.
const v12OldRebuild=rebuild;
rebuild=function(){v12OldRebuild();v12RenderButtons()};
predProp='ph_kcl';fprop='ph_kcl';ptype='prediction';
v12RenderButtons();
// Keep a single click handler from the existing navigation; its calls resolve to the new functions.

const v31Pairs={"AL1":[[5.63,4.84444,10.29,7.5,8.0,39.325,29.075,31.6,0.119,0.7000000000000002],[5.55,4.56,10.341449999999998,7.2,8.032,39.325,29.075,31.6,0.1173570019723865,0.7098000000000002]],"AL10":[[4.93,4.0514,4.41,13.5,10.1,39.125,25.725,35.15,0.153,0.7400000000000002],[4.99902,4.05,4.6,13.6,10.2414,39.125,25.725,35.15,0.141,0.7459200000000002]],"AL11":[[5.76,4.12,11.49,12.75,14.75,39.15,28.4,32.45,0.112,0.91],[5.74,4.15,11.6,11.5,14.971249999999998,39.15,28.4,32.45,0.115,0.91819]],"AL12":[[5.236363636363635,4.21,10.08,11.59090909090909,13.409090909090908,39.975,27.45,32.625,0.1018181818181818,0.8272727272727272],[5.320145454545454,4.05,10.24128,12.6,13.623636363636365,39.975,27.45,32.625,0.135,0.8355454545454545]],"AL13":[[5.403181818181817,3.45,4.190909090909091,10.545454545454543,11.954545454545451,38.5,29.0,32.525,0.1119090909090909,1.1486363636363637],[5.495035909090908,3.41,4.6,11.5,12.157772727272723,38.5,29.0,32.525,0.1106914845787249,1.1612713636363634]],"AL14":[[5.57,3.65,4.3,9.5,10.5,37.775,29.625,32.575,0.122,1.4699999999999998],[5.670260000000001,3.71,3.6,8.7,10.689,37.775,29.625,32.575,0.1205533596837944,1.48764]],"AL15":[[5.67,4.12898,10.12,10.63,10.0,37.775,29.625,32.575,0.1625,1.4699999999999998],[5.65,4.16,10.312279999999998,10.5,10.19,37.775,29.625,32.575,0.149,1.4891099999999995]],"AL16":[[4.85,2.96528,7.51,11.75,9.25,39.4,27.3,33.3,0.151,3.119999999999999],[4.879099999999999,2.9801063999999995,7.547549999999999,11.4,8.9,39.4,27.3,33.3,0.143,3.1636799999999994]],"AL17":[[5.35,4.70652,6.18,9.05,10.0,39.975,27.45,32.625,0.139,1.0499999999999998],[5.387449999999999,4.52,6.21708,8.9,10.07,39.975,27.45,32.625,0.147,1.0657499999999998]],"AL18":[[5.07,1.86192,4.78,7.35,9.5,39.125,25.725,35.15,0.078,0.8899999999999997],[5.11056,1.87495344,4.81346,8.5,9.576,39.125,25.725,35.15,0.076771653543307,0.9042399999999996]],"AL19":[[5.27,2.3274,5.23,8.3,10.0,38.725,28.275,33.0,0.121,0.8700000000000001],[5.317429999999999,2.3460192,5.27184,8.3,10.09,38.725,28.275,33.0,0.1189773844641101,0.8847900000000001]],"AL2":[[5.54,3.51696,4.56,6.23,8.43,39.325,29.075,31.6,0.115,1.12],[5.46,3.41,4.7,6.9,8.52273,39.325,29.075,31.6,0.1133004926108374,1.1368]],"AL20":[[5.43,4.63,10.13,12.83,11.69,38.45,26.95,34.65,0.116,2.03],[5.41,4.36,10.22117,11.9,11.865349999999998,38.45,26.95,34.65,0.1139489194499017,2.06654]],"AL3":[[4.87,1.8102,3.42,5.75,3.45,39.3,29.325,31.4,0.097,0.7400000000000002],[4.92844,1.8228714,3.6,6.1,3.4914,39.3,29.325,31.4,0.0954724409448818,0.7518400000000002]],"AL4":[[5.67,3.65488,5.65,5.67,6.54,39.375,28.775,31.85,0.152,1.25],[5.71536,3.56,5.5,5.8,6.59232,39.375,28.775,31.85,0.141,1.2712499999999998]],"AL5":[[5.6175,3.421278,3.801,10.5,9.1875,39.3,29.9,30.8,0.14385,0.8505000000000003],[5.668057499999999,3.452069502,4.0,10.2,9.2701875,39.3,29.9,30.8,0.132,0.8658090000000003]],"AL6":[[5.35,3.25836,3.62,10.0,8.75,39.275,26.7,34.025,0.137,1.81],[5.37675,3.2909436,3.9,10.6,8.79375,39.275,26.7,34.025,0.1344455348380765,1.8443899999999995]],"AL7":[[5.24,2.4998,4.12,6.54,7.12,39.275,26.7,34.025,0.112,1.21],[5.14,2.5272978,4.0,6.9,7.5,39.275,26.7,34.025,0.1114427860696517,1.21605]],"AL8":[[5.19,2.4998,4.45,6.35,7.45,40.275,26.125,33.625,0.111,1.0499999999999998],[5.24,2.5297976,4.6,6.5,7.4,40.275,26.125,33.625,0.110337972166998,1.0562999999999998]],"AL9":[[4.95,2.62048,3.89,8.67,7.34,38.85,28.45,32.7,0.112,1.13],[4.9896,2.65454624,4.2,7.8,7.6,38.85,28.45,32.7,0.121,1.1379099999999998]],"HA1":[[4.54,3.24,10.11,8.4,9.0,37.175,33.325,29.475,0.085,8.4],[4.65,3.21,10.1,7.8,9.5,37.175,33.325,29.475,0.082,7.8]],"HA10":[[4.65,3.45,8.5,8.7,9.5,36.475,32.975,30.5,0.114,9.5],[4.69,3.25,8.2,8.2,9.1,36.475,32.975,30.5,0.115,9.2]],"HA11":[[4.36,2.51,9.5,6.9,8.5,36.65,33.475,29.825,0.081,8.5],[4.65,2.63,9.1,7.6,8.6,36.65,33.475,29.825,0.085,8.6]],"HA12":[[4.58,2.25,8.4,8.7,8.5,36.65,33.475,29.825,0.075,6.8],[4.65,2.35,7.9,8.5,8.0,36.65,33.475,29.825,0.077,6.9]],"HA13":[[4.63,2.65,8.9,7.2,5.6,36.825,33.125,30.05,0.084,8.4],[4.52,2.67,9.2,7.9,6.5,36.825,33.125,30.05,0.086,7.8]],"HA14":[[4.74,2.69,7.5,6.8,6.3,39.4,30.275,30.325,0.089,7.9],[4.62,2.74,8.1,6.5,6.9,39.4,30.275,30.325,0.091,8.5]],"HA15":[[4.25,2.32,6.9,9.1,7.5,39.4,30.275,30.325,0.074,6.8],[4.35,2.41,7.2,8.7,8.5,39.4,30.275,30.325,0.075,7.6]],"HA16":[[4.36,2.45,8.7,8.8,7.7,40.475,32.575,26.975,0.088,7.4],[4.26,2.51,8.9,9.1,7.4,40.475,32.575,26.975,0.089,7.6]],"HA17":[[4.38,2.41,8.4,8.4,8.6,39.95,33.175,26.9,0.081,7.5],[4.41,2.36,8.7,8.4,8.4,39.95,33.175,26.9,0.085,8.2]],"HA18":[[4.57,2.89,6.9,7.5,6.8,39.4,30.275,30.325,0.101,6.2],[4.69,2.84,7.5,7.9,7.2,39.4,30.275,30.325,0.11,6.9]],"HA19":[[4.69,3.21,8.3,6.3,8.7,39.4,30.275,30.325,0.112,8.9],[4.52,3.14,8.5,6.8,8.6,39.4,30.275,30.325,0.114,7.8]],"HA2":[[4.87,3.12,9.5,7.6,7.5,36.825,33.125,30.05,0.095,8.9],[4.77,3.04,9.1,7.5,8.5,36.825,33.125,30.05,0.091,7.9]],"HA20":[[4.74,2.87,7.1,6.8,6.9,40.225,30.7,29.075,0.089,7.8],[4.87,2.92,7.5,7.5,7.2,40.225,30.7,29.075,0.085,8.2]],"HA3":[[4.63,2.98,10.21,6.8,6.9,36.825,33.125,30.05,0.112,9.2],[4.65,2.75,10.2,7.1,6.5,36.825,33.125,30.05,0.11,8.5]],"HA4":[[4.25,2.75,7.8,6.9,8.7,36.075,33.15,30.75,0.104,10.5],[4.45,2.81,8.2,6.5,8.5,36.075,33.15,30.75,0.109,9.2]],"HA5":[[4.69,2.56,8.9,7.2,7.9,32.35,34.075,33.575,0.091,5.8],[4.69,2.63,9.2,7.5,8.1,32.35,34.075,33.575,0.095,6.5]],"HA6":[[4.78,3.05,7.6,9.1,9.4,36.65,33.475,29.825,0.114,8.7],[4.84,3.02,7.4,8.5,8.5,36.65,33.475,29.825,0.112,8.9]],"HA7":[[4.54,2.87,6.7,7.5,6.6,37.4,32.65,29.95,0.087,5.9],[4.56,2.91,7.1,7.6,6.5,37.4,32.65,29.95,0.085,6.5]],"HA8":[[4.68,2.65,10.7,6.8,6.8,36.625,32.0,31.4,0.091,6.1],[4.71,2.68,10.5,6.8,7.2,36.625,32.0,31.4,0.085,6.3]],"HA9":[[4.87,3.06,11.8,8.2,7.8,36.325,33.225,30.525,0.112,8.9],[4.89,3.09,11.9,8.6,8.2,36.325,33.225,30.525,0.096,9.5]],"HC1":[[4.65,3.24,8.54,6.9,6.5,35.375,33.2,31.4,0.12,5.7],[4.69,3.15,7.89,7.1,7.1,35.375,33.2,31.4,0.11,5.5]],"HC2":[[4.49,3.12,6.89,7.4,5.6,35.375,33.2,31.4,0.15,6.2],[4.52,3.25,7.01,6.5,6.2,35.375,33.2,31.4,0.12,6.5]],"HC3":[[4.87,2.91,5.54,5.8,6.2,35.375,33.2,31.4,0.091,3.4],[4.75,2.86,6.21,6.2,5.9,35.375,33.2,31.4,0.085,3.6]],"PH1":[[4.56,1.85,4.65,6.2,7.1,37.1,34.6,28.3,0.069,3.2],[4.66,1.89,5.12,5.9,6.5,37.1,34.6,28.3,0.71,3.5]],"PH10":[[4.25,1.98,6.84,5.6,5.4,36.175,36.575,27.275,0.066,3.5],[4.35,1.95,6.54,5.9,5.5,36.175,36.575,27.275,0.069,3.2]],"PH11":[[4.36,1.68,5.85,7.2,4.8,36.175,36.575,27.275,0.064,3.1],[4.56,1.72,6.01,6.9,5.2,36.175,36.575,27.275,0.065,3.6]],"PH12":[[4.51,1.85,4.89,6.2,7.9,35.75,35.5,28.725,0.064,3.6],[4.61,1.84,5.21,6.8,8.1,35.75,35.5,28.725,0.068,3.9]],"PH13":[[4.89,1.94,6.54,6.9,6.3,35.75,35.5,28.725,0.074,3.7],[4.75,7.96,6.64,5.9,6.5,35.75,35.5,28.725,0.075,4.2]],"PH14":[[4.65,3.02,7.84,7.1,6.4,35.75,35.5,28.725,0.081,5.2],[4.62,3.05,7.56,8.1,6.9,35.75,35.5,28.725,0.079,5.6]],"PH15":[[4.87,1.79,5.24,5.6,5.8,35.75,35.5,28.725,0.065,3.1],[4.75,1.78,5.36,6.5,6.2,35.75,35.5,28.725,0.066,4.5]],"PH16":[[4.25,1.98,6.35,6.3,5.9,33.25,34.125,32.575,0.073,3.9],[4.36,1.95,6.45,6.9,5.5,33.25,34.125,32.575,0.075,4.1]],"PH17":[[4.65,1.95,5.26,6.4,4.9,34.975,31.175,33.85,0.075,3.7],[4.52,1.9,5.65,5.9,5.2,34.975,31.175,33.85,0.074,3.9]],"PH2":[[4.85,1.75,5.21,5.9,4.5,34.675,36.475,28.875,0.075,3.8],[4.75,1.76,5.11,6.2,5.2,34.675,36.475,28.875,0.076,4.0]],"PH3":[[4.61,1.92,4.32,6.4,4.9,34.925,37.1,28.0,0.071,2.9],[4.56,1.95,4.52,6.5,4.9,34.925,37.1,28.0,0.081,3.1]],"PH4":[[4.39,1.84,3.89,5.4,6.5,34.55,34.875,30.575,0.068,3.0],[4.62,1.86,4.12,5.6,6.6,34.55,34.875,30.575,0.069,3.2]],"PH5":[[4.74,2.98,5.21,5.2,6.9,34.925,34.75,30.3,0.087,3.9],[4.41,2.89,5.56,5.9,7.2,34.925,34.75,30.3,0.085,3.9]],"PH6":[[4.89,3.21,4.98,6.5,7.2,34.925,34.75,30.3,0.091,4.1],[4.74,3.19,5.01,6.9,7.5,34.925,34.75,30.3,0.085,4.5]],"PH7":[[4.93,3.05,5.64,6.8,6.7,34.925,34.75,30.3,0.085,4.5],[4.85,3.15,5.86,6.1,7.2,34.925,34.75,30.3,0.087,5.1]],"PH8":[[4.56,2.87,4.56,6.5,6.5,36.175,36.575,27.275,0.065,4.2],[4.65,2.89,4.21,7.1,6.6,36.175,36.575,27.275,0.071,4.6]],"PH9":[[4.74,2.89,5.64,5.2,6.4,36.175,36.575,27.275,0.081,4.5],[4.84,2.84,5.69,4.6,6.9,36.175,36.575,27.275,0.085,4.2]],"Q\u01101":[[4.33,3.78,8.9,4.3,9.5,35.65,35.55,28.725,0.12,11.3],[4.39062,3.764940239043825,8.5,5.3,8.7,35.65,35.55,28.725,0.11,10.3]],"Q\u011010":[[4.71,3.05,8.4,7.8,8.7,35.075,36.025,28.9,0.095,6.9],[4.74768,3.06,8.5,7.5,7.7,35.075,36.025,28.9,0.091,7.5]],"Q\u011011":[[4.56,2.96,7.5,6.5,7.6,36.15,37.325,26.525,0.085,4.5],[4.601039999999999,2.9162561576354684,7.9,6.9,8.2,36.15,37.325,26.525,0.084,5.4]],"Q\u011012":[[4.85,2.87,7.9,8.5,7.9,37.7,31.525,30.825,0.081,4.3],[4.68,2.824803149606299,8.5,8.2,8.6,37.7,31.525,30.825,0.082,4.6]],"Q\u011013":[[4.62,2.87,8.6,7.4,6.5,34.45,32.85,32.675,0.086,5.1],[4.67082,2.89,8.3,7.6,7.6,34.45,32.85,32.675,0.085,4.5]],"Q\u011014":[[4.36,3.12,9.5,9.6,4.2,38.125,33.125,28.825,0.095,6.5],[4.41232,3.14,9.4,9.4,5.5,38.125,33.125,28.825,0.095,5.6]],"Q\u011015":[[4.74,3.56,10.1,9.5,5.9,37.5,32.475,30.025,0.14,8.9],[4.80162,3.4936211972522084,10.2,8.2,6.3,37.5,32.475,30.025,0.13,7.9]],"Q\u011016":[[4.26,2.25,8.4,6.5,7.8,35.35,35.075,29.575,0.081,4.2],[4.31964,2.2365805168986084,8.3,6.5,7.8,35.35,35.075,29.575,0.084,4.2]],"Q\u011017":[[4.54,3.67,11.2,9.7,8.2,35.575,35.1,29.35,0.14,9.2],[4.87,3.6444885799404174,10.8,9.7,8.2,35.575,35.1,29.35,0.12,9.2]],"Q\u011018":[[4.36,3.05,8.7,8.4,8.5,36.05,32.15,31.8,0.092,5.6],[4.429760000000001,3.21,8.9,8.4,8.5,36.05,32.15,31.8,0.089,5.6]],"Q\u011019":[[4.47,2.98,6.9,7.6,7.3,35.35,35.075,29.575,0.11,5.6],[4.54599,2.953419226957384,7.2,7.6,7.3,35.35,35.075,29.575,0.12,5.6]],"Q\u01102":[[4.44,3.25,8.4,5.8,8.4,36.1,34.675,29.275,0.1,8.6],[4.5066,3.2146389713155297,8.6,6.0,8.5,36.1,34.675,29.275,0.11,7.6]],"Q\u011020":[[4.69,2.65,6.2,7.4,7.9,36.1,34.675,29.275,0.094,6.2],[4.57,2.610837438423645,6.5,7.4,7.9,36.1,34.675,29.275,0.091,6.2]],"Q\u01103":[[4.57,2.89,6.9,6.5,6.9,35.675,33.525,30.8,0.11,7.5],[4.643120000000001,2.855731225296443,7.5,6.3,7.5,35.675,33.525,30.8,0.12,6.5]],"Q\u01104":[[4.46,3.24,9.4,8.5,7.5,35.2,35.3,29.5,0.09,10.1],[4.535819999999999,3.2142857142857144,8.6,7.8,7.9,35.2,35.3,29.5,0.09,9.2]],"Q\u01105":[[4.54,2.98,8.5,9.5,8.9,35.075,36.025,28.9,0.081,5.6],[4.62172,2.953419226957384,9.1,8.6,8.6,35.075,36.025,28.9,0.085,5.7]],"Q\u01106":[[4.65,3.15,7.9,7.6,7.9,35.25,35.825,28.925,0.089,8.5],[4.73835,3.1343283582089554,8.1,8.5,8.5,35.25,35.825,28.925,0.082,8.2]],"Q\u01107":[[4.54,2.88,9.2,8.9,8.2,36.625,33.475,29.85,0.084,7.5],[4.5627,2.8628230616302184,8.9,9.2,7.5,36.625,33.475,29.85,0.081,7.2]],"Q\u01108":[[4.89,3.5,7.8,6.8,8.5,37.525,34.05,28.35,0.12,6.5],[4.66,3.36,8.6,6.5,8.9,37.525,34.05,28.35,0.11,6.6]],"Q\u01109":[[4.65,3.21,6.9,7.5,8.9,36.625,33.475,29.85,0.11,7.5],[4.68255,3.25,7.2,7.2,8.5,36.625,33.475,29.85,0.12,7.8]]}, v31Names=["pH KCl", "Chất hữu cơ (SOM)", "Dung tích trao đổi cation (CEC)", "Lân dễ tiêu", "Kali dễ tiêu", "Hàm lượng cát", "Hàm lượng limon", "Hàm lượng sét", "Nitơ tổng số", "Nitơ dễ tiêu"], v31Units=["", "%", "cmol(+)/kg", "mg/100 g", "mg/100 g", "%", "%", "%", "%", "mg/100 g"];
const v31Panel=document.getElementById('v31chart'),v31Select=document.getElementById('v31select');let v31Field=null;
v31Names.forEach((n,i)=>{const o=document.createElement('option');o.value=i;o.textContent=n;v31Select.append(o)});
function v31Draw(){if(!v31Field)return;const pair=v31Pairs[v31Field];if(!pair){v31Panel.hidden=true;return}const i=+v31Select.value,a=pair[0][i],b=pair[1][i],delta=b-a,unit=v31Units[i],max=Math.max(a,b,0)||1;const f=x=>Number(x.toFixed(5)).toString();document.getElementById('v31unit').textContent=unit;document.getElementById('v31a').textContent=f(a);document.getElementById('v31b').textContent=f(b);document.getElementById('v31barA').style.width=(100*a/max)+'%';document.getElementById('v31barB').style.width=(100*b/max)+'%';document.getElementById('v31delta').textContent='Δ '+(delta>0?'+':'')+f(delta)+' '+unit;document.getElementById('v31trend').textContent=Math.abs(delta)<1e-10?'Không đổi':delta>0?'Tăng':'Giảm';document.getElementById('v31source').textContent=i>=5&&i<=7?'Thành phần cơ giới từ dữ liệu không gian; không phải phép đo độc lập mỗi năm.':'Dữ liệu ghép cặp theo mã ruộng, 2025–2026.';v31Panel.hidden=false}
v31Select.onchange=v31Draw;const v31OldInfo=obsInfo;obsInfo=function(f){v31OldInfo(f);v31Field=f.properties.field_id;v31Draw()};const v31OldHide=hideExtendedForRaster;hideExtendedForRaster=function(){v31OldHide();v31Panel.hidden=true;v31Field=null};map.on('click',()=>{if(tab!=='observed'&&tab!=='decision'){v31Panel.hidden=true;v31Field=null}});document.querySelectorAll('.tab').forEach(b=>b.addEventListener('click',()=>{v31Panel.hidden=true;v31Field=null}));
