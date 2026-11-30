const AQ="https://air-quality-api.open-meteo.com/v1/air-quality",GEO="https://geocoding-api.open-meteo.com/v1/search";
let place={name:"Coimbatore",country:"India",latitude:11.0168,longitude:76.9558},air,map,marker,chart;
const WORKER_URL=""; // Add your deployed Cloudflare Worker URL here. Never put an API key in this file.
const $=id=>document.getElementById(id),fmt=x=>x==null?"—":Number(x).toFixed(1);
const band=n=>n<=50?"Good":n<=100?"Moderate":n<=150?"Unhealthy for sensitive groups":n<=200?"Unhealthy":n<=300?"Very unhealthy":"Hazardous";
async function locate(q){
 if(!q)throw Error("Please enter a city name.");
 const r=await fetch(GEO+"?"+new URLSearchParams({name:q,count:10,language:"en",format:"json"}));
 if(!r.ok)throw Error("City search service is temporarily unavailable.");
 const d=await r.json(),items=d.results||[];
 if(!items.length)throw Error("City not found. Check spelling or add the state/country.");
 const normalized=q.toLowerCase().trim();
 const p=items.find(x=>(x.name+", "+(x.admin1||"")+", "+(x.country||"")).toLowerCase()===normalized)
   ||items.find(x=>x.name.toLowerCase()===normalized)||items[0];
 return {name:p.name,country:p.country,admin1:p.admin1,latitude:p.latitude,longitude:p.longitude};
}
async function load(p,zoom=true){
 $("updated").textContent="Loading air-quality data…";$("place").textContent=p.name+", "+(p.country||"");
 try{
  const u=new URLSearchParams({latitude:p.latitude,longitude:p.longitude,current:"us_aqi,pm2_5,pm10,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone",hourly:"us_aqi",forecast_days:"2",timezone:"auto"});
  const r=await fetch(AQ+"?"+u);if(!r.ok)throw Error("Air-quality provider could not return data for this location.");
  const d=await r.json();if(!d.current)throw Error("No current air-quality data is available for this location.");
  place=p;air=d;const c=d.current,n=Number(c.us_aqi);
  $("updated").textContent="Model time: "+(c.time||"not supplied")+" · "+(d.timezone||"local time")+" · Open-Meteo/CAMS";
  $("aqi").textContent=Number.isFinite(n)?Math.round(n):"—";$("category").textContent=Number.isFinite(n)?band(n):"Unavailable";
  $("bar").style.width=Number.isFinite(n)?Math.min(100,n/3.5)+"%":"0%";
  $("pm25").textContent=fmt(c.pm2_5);$("pm10").textContent=fmt(c.pm10);$("no2").textContent=fmt(c.nitrogen_dioxide);
  $("vpm25").textContent=fmt(c.pm2_5)+" µg/m³";$("vpm10").textContent=fmt(c.pm10)+" µg/m³";
  $("o3").textContent=fmt(c.ozone)+" µg/m³";$("so2").textContent=fmt(c.sulphur_dioxide)+" µg/m³";$("co").textContent=fmt(c.carbon_monoxide)+" µg/m³";
  if(marker)marker.setLatLng([p.latitude,p.longitude]);if(zoom&&map)map.setView([p.latitude,p.longitude],7);
  draw(d);renderInsights(d);$("analysis").textContent="Location loaded. Select Analyse current location for an explanation.";
 }catch(e){$("updated").textContent=e.message;throw e;}
}

function renderInsights(d){
 const c=d.current||{},pollutants=[["PM2.5",Number(c.pm2_5)],["PM10",Number(c.pm10)],["NO₂",Number(c.nitrogen_dioxide)],["SO₂",Number(c.sulphur_dioxide)],["O₃",Number(c.ozone)]].filter(x=>Number.isFinite(x[1]));
 const dominant=pollutants.sort((a,b)=>b[1]-a[1])[0];
 const n=Number(c.us_aqi),h=d.hourly||{},vals=(h.us_aqi||[]).slice(0,24).map(Number).filter(Number.isFinite);
 const first=vals[0],last=vals[vals.length-1];
 const trend=vals.length>1?(last>first+5?"rising":last<first-5?"falling":"mostly steady"):"not available";
 const tips=Number.isFinite(n)&&n>100?"Air quality is elevated. Consider checking local official advisories and reducing prolonged strenuous outdoor activity if advised.":Number.isFinite(n)&&n>50?"Sensitive individuals may wish to follow local air-quality guidance.":"Continue checking local updates; model estimates can change.";
 $("basicInsights").textContent="Current modelled AQI: "+(Number.isFinite(n)?Math.round(n)+" · "+band(n):"unavailable")+". Highest listed pollutant concentration: "+(dominant?dominant[0]+" ("+fmt(dominant[1])+" µg/m³)":"not available")+". "+tips;
 $("healthGuidance").textContent=!Number.isFinite(n)?"AQI unavailable.":n<=50?"Good range: continue normal activities and check updates.":n<=100?"Moderate range: unusually sensitive people may monitor local guidance.":n<=150?"Sensitive groups may reduce prolonged or heavy outdoor exertion and follow local advisories.":n<=200?"Consider limiting prolonged outdoor exertion and follow local guidance.":n<=300?"Limit prolonged outdoor exertion where possible and follow official advisories.":"Very high AQI estimate. Follow official local advisories and consider limiting outdoor exposure.";
 $("trendSummary").textContent="Next 24-hour model trend: "+trend+(Number.isFinite(first)&&Number.isFinite(last)?" (first "+Math.round(first)+" → last "+Math.round(last)+").":"; forecast samples are not a guarantee.");
}
async function loadWatchlist(){
 const cities=[["Chennai",13.0827,80.2707],["Coimbatore",11.0168,76.9558],["Delhi",28.6139,77.209],["London",51.5072,-.1276],["Tokyo",35.6762,139.6503]];
 const root=$("watchlist");root.replaceChildren();
 for(const [name,lat,lon] of cities){const card=document.createElement("article");card.innerHTML="<small></small><strong>—</strong><p></p>";card.querySelector("small").textContent=name;card.querySelector("p").textContent="Loading…";root.append(card)}
 await Promise.all([...root.children].map(async(card,i)=>{
  const [name,lat,lon]=cities[i];
  try{const r=await fetch(AQ+"?"+new URLSearchParams({latitude:lat,longitude:lon,current:"us_aqi"}));if(!r.ok)throw Error();
   const d=await r.json(),v=d.current?.us_aqi;card.querySelector("strong").textContent=v==null?"—":Math.round(v);card.querySelector("p").textContent=v==null?"AQI unavailable":band(Number(v))+" · model estimate";
  }catch{card.querySelector("p").textContent="Data unavailable"}
 }));
 const ranked=[...root.children].map((card,i)=>({name:cities[i][0],aqi:Number(card.querySelector("strong").textContent)})).filter(x=>Number.isFinite(x.aqi)).sort((a,b)=>a.aqi-b.aqi);
 const list=$("cityRanking");list.replaceChildren();
 if(!ranked.length){const li=document.createElement("li");li.textContent="No ranking available — city data could not be loaded.";list.append(li);}
 else ranked.forEach((item,i)=>{const li=document.createElement("li");li.textContent=(i+1)+". "+item.name+" — AQI "+item.aqi+" ("+band(item.aqi)+")";list.append(li);});
}

function draw(d){
 const h=d.hourly||{};if(chart)chart.destroy();
 const vals=(h.us_aqi||[]).slice(0,24).map(Number).filter(Number.isFinite);
 const stats=$("forecastStats");if(vals.length){const avg=vals.reduce((a,b)=>a+b,0)/vals.length;stats.children[0].querySelector("strong").textContent=Math.round(avg);stats.children[1].querySelector("strong").textContent=Math.round(Math.min(...vals));stats.children[2].querySelector("strong").textContent=Math.round(Math.max(...vals));}else stats.querySelectorAll("strong").forEach(x=>x.textContent="—");
 chart=new Chart($("chart"),{type:"line",data:{labels:(h.time||[]).slice(0,24).map(t=>t.slice(11,16)),datasets:[{label:"US AQI",data:(h.us_aqi||[]).slice(0,24),borderColor:"#58e0a3",backgroundColor:"rgba(88,224,163,.12)",fill:true,tension:.3}]},options:{responsive:true,plugins:{legend:{display:true,labels:{color:"#d8e6ed"}}},scales:{x:{ticks:{color:"#91a9ba",maxTicksLimit:8}},y:{beginAtZero:true,ticks:{color:"#91a9ba"}}}}});
}
async function askAI(action,extra){
 if(!WORKER_URL)return null;
 const r=await fetch(WORKER_URL.replace(/\/$/,"")+"/api/ai",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,location:place,airQuality:air?.current,...extra})});
 if(!r.ok)throw Error("AI service is not connected. Configure the secure Cloudflare Worker.");
 return (await r.json()).text;
}
const QUICK_CITIES=[["Chennai",13.0827,80.2707,"India"],["Coimbatore",11.0168,76.9558,"India"],["Madurai",9.9252,78.1198,"India"],["Ramanathapuram",9.3639,78.8395,"India"],["Delhi",28.6139,77.209,"India"],["Mumbai",19.076,72.8777,"India"],["London",51.5072,-.1276,"United Kingdom"],["Tokyo",35.6762,139.6503,"Japan"]];
function getFavorites(){try{return JSON.parse(localStorage.getItem("globalAiFavorites")||"[]")}catch(e){return []}}
function saveFavorites(items){try{localStorage.setItem("globalAiFavorites",JSON.stringify(items));return true}catch(e){return false}}
function renderFavorites(){const root=$("favorites"),items=getFavorites();root.replaceChildren();if(!items.length){const n=document.createElement("span");n.className="note";n.textContent="No saved cities yet.";root.append(n);return}items.forEach((p,i)=>{const wrap=document.createElement("span");wrap.className="favorite-item";const b=document.createElement("button");b.type="button";b.textContent=p.name;b.onclick=()=>load(p).catch(e=>$("updated").textContent=e.message);const remove=document.createElement("button");remove.type="button";remove.className="favorite-remove";remove.textContent="×";remove.setAttribute("aria-label","Remove "+p.name+" from favourites");remove.onclick=()=>{const next=getFavorites();next.splice(i,1);saveFavorites(next);renderFavorites()};wrap.append(b,remove);root.append(wrap)})}
function initQuickCities(){
 const root=$("quickCities");QUICK_CITIES.forEach(([name,latitude,longitude,country])=>{const b=document.createElement("button");b.type="button";b.textContent=name;b.onclick=()=>load({name,country,latitude,longitude});root.append(b)});
 $("favoriteToggle").onclick=()=>{const items=getFavorites();if(items.some(x=>x.latitude===place.latitude&&x.longitude===place.longitude)){$("favoriteToggle").textContent="★ Already saved";return}items.push(place);if(saveFavorites(items)){renderFavorites();$("favoriteToggle").textContent="★ Saved"}else $("updated").textContent="Could not save favourites in this browser."};
 $("shareReport").onclick=async()=>{if(!air?.current){$("updated").textContent="Load a city before sharing.";return}const t="GLOBAL AI · "+place.name+" · Modelled US AQI "+(air.current.us_aqi??"unavailable")+" · Open-Meteo/CAMS model estimate, not a ground sensor reading. "+location.href;try{if(navigator.share)await navigator.share({title:"GLOBAL AI air-quality report",text:t});else{await navigator.clipboard.writeText(t);$("updated").textContent="Report summary copied."}}catch(e){if(e.name!=="AbortError")$("updated").textContent="Sharing unavailable in this browser."}};
 $("downloadForecast").onclick=()=>{if(!air?.hourly?.time){$("updated").textContent="Forecast data unavailable.";return}const rows=[["Time","US AQI","City","Data type"],...air.hourly.time.slice(0,24).map((t,i)=>[t,air.hourly.us_aqi?.[i]??"",place.name,"Model estimate"])];const csv=rows.map(row=>row.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(",")).join("\n");const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="GLOBAL-AI-forecast.csv";a.click();URL.revokeObjectURL(url)};
 renderFavorites();
}
$("refreshData").onclick=async()=>{try{await load(place,false);await loadWatchlist();}catch(e){$("updated").textContent=e.message}};
$("search").onclick=async()=>{try{const p=await locate($("city").value.trim());await load(p)}catch(e){$("updated").textContent=e.message}};
$("city").onkeydown=e=>{if(e.key==="Enter")$("search").click()};
$("city").oninput=async()=>{
 const q=$("city").value.trim();if(q.length<3)return;
 try{const r=await fetch(GEO+"?"+new URLSearchParams({name:q,count:6,language:"en",format:"json"}));const d=await r.json();
  $("cityOptions").replaceChildren(...(d.results||[]).map(p=>{const o=document.createElement("option");o.value=[p.name,p.admin1,p.country].filter(Boolean).join(", ");return o}));
 }catch{}
};
$("downloadReport").onclick=()=>{
 if(!air?.current){$("updated").textContent="Load a city before downloading its report.";return}
 const c=air.current,rows=[["GLOBAL AI Air Quality Report"],["City",place.name],["Country",place.country||""],["Latitude",place.latitude],["Longitude",place.longitude],["Model time",c.time||""],["Provider","Open-Meteo / CAMS"],["Data type","Model estimate, not ground sensor reading"],["US AQI",c.us_aqi??""],["AQI category",c.us_aqi==null?"Unavailable":band(Number(c.us_aqi))],["PM2.5 µg/m³",c.pm2_5??""],["PM10 µg/m³",c.pm10??""],["NO2 µg/m³",c.nitrogen_dioxide??""],["O3 µg/m³",c.ozone??""],["SO2 µg/m³",c.sulphur_dioxide??""],["CO µg/m³",c.carbon_monoxide??""]];
 const csv=rows.map(row=>row.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(",")).join("\n");
 const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"})),a=document.createElement("a");a.href=url;a.download="GLOBAL-AI-"+place.name.replace(/[^a-z0-9]/gi,"-")+"-report.csv";a.click();URL.revokeObjectURL(url);
};
$("analyze").onclick=async()=>{
 const c=air?.current||{},n=Number(c.us_aqi);
 const fallback=Number.isFinite(n)?place.name+" modelled US AQI: "+n+" ("+band(n)+"). PM2.5: "+fmt(c.pm2_5)+" µg/m³; PM10: "+fmt(c.pm10)+" µg/m³. These are model estimates, not ground-sensor readings. Check official local advisories.":"AQI is unavailable.";
 try{$("analysis").textContent=await askAI("analysis",{})||fallback}catch(e){$("analysis").textContent=fallback+"\n"+e.message}
};
$("compareBtn").onclick=async()=>{
 $("comparison").textContent="Comparing cities…";
 try{
  const [a,b]=await Promise.all([locate($("cityA").value.trim()),locate($("cityB").value.trim())]);
  const get=async p=>{const r=await fetch(AQ+"?"+new URLSearchParams({latitude:p.latitude,longitude:p.longitude,current:"us_aqi,pm2_5,pm10"}));if(!r.ok)throw Error("Could not load comparison data.");return(await r.json()).current||{}};
  const [x,y]=await Promise.all([get(a),get(b)]);
  const ax=x.us_aqi==null?"Unavailable":x.us_aqi+" ("+band(Number(x.us_aqi))+")",by=y.us_aqi==null?"Unavailable":y.us_aqi+" ("+band(Number(y.us_aqi))+")";
  $("comparison").textContent=a.name+", "+a.country+": AQI "+ax+", PM2.5 "+fmt(x.pm2_5)+" µg/m³, PM10 "+fmt(x.pm10)+" µg/m³ | "+b.name+", "+b.country+": AQI "+by+", PM2.5 "+fmt(y.pm2_5)+" µg/m³, PM10 "+fmt(y.pm10)+" µg/m³";
 }catch(e){$("comparison").textContent=e.message}
};
$("chat").onsubmit=async e=>{
 e.preventDefault();const q=$("question").value.trim();if(!q)return;$("question").value="";
 const box=$("messages");box.textContent+="\nYou: "+q+"\nGLOBAL AI: Thinking…";
 try{const ans=await askAI("chat",{message:q});box.textContent=box.textContent.replace("GLOBAL AI: Thinking…","GLOBAL AI: "+(ans||"AI chat is not connected yet. Configure the secure Worker to enable generated answers."))}
 catch(e){box.textContent=box.textContent.replace("GLOBAL AI: Thinking…","GLOBAL AI: "+e.message)}
};
if(typeof L!=="undefined"){
 map=L.map("worldmap").setView([20,0],2);
 L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{attribution:"© OpenStreetMap contributors"}).addTo(map);
 [["Coimbatore",11.0168,76.9558],["Chennai",13.0827,80.2707],["Delhi",28.6139,77.209],["London",51.5072,-.1276],["Tokyo",35.6762,139.6503],["New York",40.7128,-74.006],["Sydney",-33.8688,151.209]].forEach(([name,lat,lon])=>L.circleMarker([lat,lon],{radius:6,color:"#58e0a3",fillColor:"#58e0a3",fillOpacity:.8}).addTo(map).bindTooltip(name).on("click",()=>load({name,country:"",latitude:lat,longitude:lon})));
 marker=L.circleMarker([place.latitude,place.longitude],{radius:9,color:"#fff",fillColor:"#58e0a3",fillOpacity:1}).addTo(map);
 map.on("click",e=>load({name:"Selected map point",country:"",latitude:e.latlng.lat,longitude:e.latlng.lng},false));
}
initQuickCities();load(place,false).catch(()=>{});loadWatchlist();

function initEcoTracker(){
 const checks=[...document.querySelectorAll(".eco-check")],key="globalAiEcoChecklist-"+new Date().toISOString().slice(0,10);
 let saved=[];try{saved=JSON.parse(localStorage.getItem(key)||"[]")}catch{}
 checks.forEach(box=>{box.checked=saved.includes(box.value);box.addEventListener("change",update)});
 function update(){const done=checks.filter(x=>x.checked).length,percent=Math.round(done/checks.length*100);$("ecoProgressText").textContent=done+" of "+checks.length+" actions completed";$("ecoProgressPercent").textContent=percent+"%";$("ecoProgressBar").style.width=percent+"%";$("ecoMessage").textContent=done===5?"Excellent! You completed all five eco actions today.":done===0?"Choose one small action to get started.":"Good progress — every positive action counts.";try{localStorage.setItem(key,JSON.stringify(checks.filter(x=>x.checked).map(x=>x.value)))}catch{$("ecoMessage").textContent+=" Browser storage is unavailable, so progress may not persist."}}
 $("resetEco").addEventListener("click",()=>{checks.forEach(x=>x.checked=false);update()});update();
}
initEcoTracker();
