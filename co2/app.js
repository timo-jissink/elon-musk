// Shared calculator UI for /co2/ and /nl/co2/.
(function(){
  const NL=document.documentElement.lang==="nl";
  const t=(en,nl)=>NL?nl:en;
  const LOC=NL?"nl-NL":"en-GB";
  const fmt=(n,opt)=>n.toLocaleString(LOC,opt);
  const one=n=>fmt(n,{minimumFractionDigits:1,maximumFractionDigits:1});
  const LABEL=NL
    ?{petrol:"Benzineauto",diesel:"Dieselauto",hybrid:"Hybride auto",bev:"Elektrische auto",emoped:"Elektrische scooter",train:"Trein",tram:"Tram",bus:"Bus",robotaxi:"Robotaxi"}
    :{petrol:"Petrol car",diesel:"Diesel car",hybrid:"Hybrid car",bev:"Electric car",emoped:"E-moped",train:"Train",tram:"Tram",bus:"Bus",robotaxi:"Robotaxi"};
  const tag=k=>{
    const names={D:["k-data",t("Data","Gegevens")],P:["k-proj",t("Projection","Verwachting")],A:["k-own",t("Assumption","Aanname")]};
    return '<span class="tagk '+names[k][0]+'">'+names[k][1]+'</span>';
  };
  const $=id=>document.getElementById(id); let scenario="today", vehicle="petrol";
  const kg=n=>fmt(Math.round(n/10)*10);
  document.querySelectorAll("#scenario button").forEach(b=>b.onclick=()=>{scenario=b.dataset.v;document.querySelectorAll("#scenario button").forEach(x=>x.setAttribute("aria-pressed",x===b));render();});
  ["grid","km","occ","trainOcc","tramOcc","busOcc","empty","rtLife","rtCar","rebound","brakeCut"].forEach(id=>{$(id).oninput=render;$(id).onchange=render;});
  $("vehicle").onchange=e=>{vehicle=e.target.value;render();};
  $("earlyBtn").onclick=()=>{$("empty").value=$("empty").value==="0.45"?"0.22":"0.45";render();};

  function renderTags(o,rb,isCab){
    const fut=scenario!=="today";
    const notes={
      today:t("Today: the grid stays as it was in 2025 for the whole life of the car. 53% of Dutch buses are electric.","Nu: het stroomnet blijft tijdens de hele levensduur van de auto zoals in 2025. 53% van de Nederlandse bussen is elektrisch."),
      future:t("2030–2035: cleaner grids, batteries made with less CO₂, and all Dutch buses electric. Petrol and diesel stay about the same.","2030–2035: schonere stroom, accu's die met minder CO₂ worden gemaakt en alleen elektrische bussen in Nederland. Benzine en diesel blijven ongeveer gelijk."),
      cybercab:t("Robotaxi world: the 2030–2035 values, plus shared self-driving electric taxis. People per trip is capped at 2 for the robotaxi.","Robotaxiwereld: de waarden voor 2030–2035, aangevuld met gedeelde zelfrijdende elektrische taxi's. Voor de robotaxi tellen we maximaal 2 mensen per rit.")
    };
    $("scnote").textContent=notes[scenario];
    $("scenarioTags").innerHTML=fut
      ?tag("P")+t("2030–2035 scenario: 100% electric buses","Scenario 2030–2035: 100% elektrische bussen")+tag("A")+t("Dutch and German future grids scaled by us","Toekomstige stroom in Nederland en Duitsland zelf omgerekend")
      :tag("D")+t("Today: 2025 grid, 53% electric buses","Nu: stroomnet 2025, 53% elektrische bussen");
    const gr=$("grid").value;
    if(!fut) $("gridTag").innerHTML=tag("D")+(gr==="solar"?t("Solar panels: published estimate","Zonnepanelen: gepubliceerde berekening"):t("2025 grid data","Gegevens over het stroomnet in 2025"));
    else if(gr==="nl"||gr==="de") $("gridTag").innerHTML=tag("P")+tag("A")+t("Future grid, scaled by us from published projections","Toekomstig stroomnet, zelf omgerekend uit gepubliceerde prognoses");
    else if(gr==="eu") $("gridTag").innerHTML=tag("P")+t("EU grid in 2030","Europees stroomnet in 2030");
    else $("gridTag").innerHTML=tag("D")+t("Solar panels: same published value","Zonnepanelen: dezelfde gepubliceerde waarde");

    const early=o.emptyShare===.45;
    const mature=o.emptyShare===.22 && o.rtLifeKm===805000 && o.rtVehicle==="cybercab";
    const title=mature?t("Robotaxi defaults: Mature network (projection)","Standaardwaarden robotaxi: volwassen netwerk (verwachting)")
      :t("Robotaxi: changed settings","Robotaxi: aangepaste instellingen");
    $("rtTitle").textContent=title;
    $("rtHeading").textContent=title;
    $("emptyTag").innerHTML=o.emptyShare===.22
      ?tag("P")+t("Mature network (projection): city simulation","Volwassen netwerk (verwachting): simulatie van een stadsnetwerk")
      :tag("D")+(early?t("Today's early robotaxi fleets, California 2025","Eerste robotaxivloten van nu, Californië 2025"):t("Rides with Uber/Lyft today","Ritten met Uber/Lyft nu"));
    $("earlyBtn").textContent=early?t("Back to mature network: 22% empty km","Terug naar volwassen netwerk: 22% lege kilometers"):t("Early fleets today: 45% empty km (California 2025)","Eerste vloten nu: 45% lege kilometers (Californië 2025)");
    $("earlyBtn").hidden=false;
    $("lifeTag").innerHTML=o.rtLifeKm===805000
      ?tag("P")+t("Design target, not a measured lifetime","Ontwerpdoel, geen gemeten levensduur")
      :tag("D")+(o.rtLifeKm===240000?t("Average car lifetime, ICCT 2025","Gemiddelde levensduur van een auto, ICCT 2025"):t("Ride-hail car today","Taxi via een app vandaag"));
    $("carTag").innerHTML=o.rtVehicle==="cybercab"
      ?tag("D")+t("Tesla figures","Cijfers van Tesla")+tag("A")+t("charging losses and body","laadverlies en carrosserie")
      :tag("D")+t("Average EU electric car","Gemiddelde Europese elektrische auto");

    const car=o.rtVehicle==="euev"?t("average EU electric car","gemiddelde Europese elektrische auto"):"Cybercab";
    const life=fmt(o.rtLifeKm);
    $("rtSummary").innerHTML=
      tag(o.emptyShare===.22?"P":"D")+" "+t(Math.round(o.emptyShare*100)+"% empty km",Math.round(o.emptyShare*100)+"% lege kilometers")+" · "+car+"<br>"+
      tag(o.rtLifeKm===805000?"P":"D")+" "+t("Lifetime ","Levensduur ")+life+" km"+(o.rtLifeKm===805000?t(" (Tesla design target)"," (ontwerpdoel van Tesla)"):"")+" · "+
      tag("A")+" "+t("smooth driving","gelijkmatig rijden")+
      "<br><a href=\"#averages\" id=\"rtEdit\">"+t("Change robotaxi settings","Robotaxi-instellingen aanpassen")+"</a>";
    // Rebind after replacing the link.
    $("rtEdit").onclick=e=>{e.preventDefault();$("averages").open=true;$("rtopts").scrollIntoView({block:"start"});};
    $("rtScope").textContent=isCab
      ?t("These settings apply to the robotaxi results for CO₂, fine dust and NOx.","Deze instellingen gelden voor de robotaxi bij CO₂, fijnstof en NOx.")
      :t("In this scenario the robotaxi appears under Beyond CO₂. Choose Robotaxi world to compare its CO₂ too. Extra travel only counts in Robotaxi world.","In dit scenario staat de robotaxi onder Meer dan CO₂. Kies Robotaxiwereld om ook de CO₂ van de robotaxi te vergelijken. Extra reizen telt alleen mee in Robotaxiwereld.");
    const sc=document.querySelector('#scenario button[aria-pressed="true"]').textContent;
    $("avgHint").textContent=sc+" · "+$("grid").selectedOptions[0].textContent+" · "+t("public transport and robotaxi","openbaar vervoer en robotaxi");
  }

  function render(){
    const isCab=scenario==="cybercab", fut=scenario!=="today";
    const modes=["petrol","diesel","hybrid","bev","emoped","train","tram","bus"].concat(isCab?["robotaxi"]:[]);
    if(!isCab&&vehicle==="robotaxi") vehicle="bev";
    $("vehicle").innerHTML=modes.map(m=>'<option value="'+m+'"'+(m===vehicle?" selected":"")+'>'+LABEL[m]+'</option>').join("");
    const km=+$("km").value, occ=+$("occ").value, rb=+$("rebound").value;
    $("kmv").textContent=fmt(km)+" km"; $("occv").textContent=one(occ);
    $("trainOccv").textContent=$("trainOcc").value+"%"; $("tramOccv").textContent=$("tramOcc").value+"%"; $("busOccv").textContent=one(+$("busOcc").value);
    const o={scenario,grid:$("grid").value,occ,trainOcc:$("trainOcc").value/100,tramOcc:$("tramOcc").value/100,busOcc:+$("busOcc").value,emptyShare:+$("empty").value,rtLifeKm:+$("rtLife").value,rtVehicle:$("rtCar").value,brakeCut:+$("brakeCut").value};
    renderTags(o,rb,isCab);
    const rows=modes.map(m=>{const p=perPassengerKm(m,o);const g=total(p);return{m,p,g,y:g*km*(m==="robotaxi"?1+rb:1)/1000};}).sort((a,b)=>b.y-a.y);
    const max=rows[0].y, mine=rows.find(r=>r.m===vehicle), pet=rows.find(r=>r.m==="petrol"), ev=rows.find(r=>r.m==="bev"), low=rows[rows.length-1];
    const pct=Math.round((1-mine.y/pet.y)*100);
    let take="";
    if(vehicle==="petrol"){
      const cut=Math.round((1-ev.y/pet.y)*100);
      take=t("A petrol car: about "+kg(pet.y)+" kg CO₂ a year for you. An electric car would cut that by "+cut+"%.","Een benzineauto: ongeveer "+kg(pet.y)+" kg CO₂ per jaar voor jou. Met een elektrische auto is dat "+cut+"% minder.");
    }else{
      take=t(LABEL[vehicle]+": about "+kg(mine.y)+" kg CO₂ a year for you. That is "+Math.abs(pct)+"% "+(pct>=0?"less":"more")+" than a petrol car.",
             LABEL[vehicle]+": ongeveer "+kg(mine.y)+" kg CO₂ per jaar voor jou. Dat is "+Math.abs(pct)+"% "+(pct>=0?"minder":"meer")+" dan een benzineauto.");
    }
    $("take").textContent=take+t(" Lowest here: "," Het laagst hier: ")+LABEL[low.m].toLowerCase()+".";

    const fossil=m=>["petrol","diesel","hybrid"].includes(m);
    const kind=(m,part)=>{
      if(m==="robotaxi"){
        if(part==="energy") return o.rtVehicle==="cybercab"?["D",fut?"P":"", "A"]:["D",fut?"P":""];
        if(part==="build") return [o.rtLifeKm===805000?"P":"D",o.rtVehicle==="cybercab"?"A":""];
        if(part==="empty") return [o.emptyShare===.22?"P":"D"];
        if(part==="total") return ["D",o.emptyShare===.22||o.rtLifeKm===805000||fut?"P":"","A"];
        return ["D"];
      }
      if(part==="total"){
        if(fossil(m)) return ["D"];
        if(fut) return ["D","P"].concat(o.rtVehicle&&((o.grid==="nl"||o.grid==="de"))?["A"]:[]);
        return ["D"];
      }
      if(part==="energy"){
        if(fossil(m)) return ["D"];
        if(fut){
          if(m==="bus") return ["P"].concat(o.grid==="nl"||o.grid==="de"?["A"]:[]);
          return ["P"].concat(o.grid==="nl"||o.grid==="de"?["A"]:[]);
        }
        return m==="train"?["D","A"]:["D"];
      }
      if(part==="build") return fut||fossil(m)?(fut&&!fossil(m)&&m!=="train"&&m!=="tram"&&m!=="emoped"?["P","D"]:["D"]):["D"];
      return ["D"];
    };
    const kinds=(m,part)=>{
      let ks=kind(m,part).filter(Boolean);
      if(part==="total"&&["petrol","diesel","hybrid","bev"].includes(m)) ks=ks;
      return [...new Set(ks)].map(tag).join("");
    };

    $("bars").innerHTML=rows.map(r=>'<div class="bar'+(r.m===vehicle?" mine":"")+'"><div class="row"><span class="name">'+LABEL[r.m]+' '+kinds(r.m,"total")+'</span><span>'+kg(r.y)+' kg <span class="muted">· '+fmt(Math.round(r.g))+' g/km</span></span></div><div class="track"><div class="fill" style="width:'+(r.y/max*100).toFixed(1)+'%"></div></div></div>').join("");
    $("partsh").textContent=t("Where your CO₂ comes from: "+LABEL[vehicle]+", g per person per km","Waar je CO₂ vandaan komt: "+LABEL[vehicle]+", gram per persoon per km");
    const P=mine.p, pt=["train","tram","bus"].includes(vehicle);
    const pr=[[pt?t("Building and maintaining the vehicle","Bouw en onderhoud van het voertuig"):t("Building the vehicle and battery","Bouw van het voertuig en de accu"),P.build,"build"],[t("Fuel or electricity","Brandstof of stroom"),P.energy,"energy"]];
    if(!pt) pr.push([t("Upkeep: tyres, repairs","Onderhoud: banden, reparaties"),P.upkeep,"upkeep"]);
    pr.push([vehicle==="train"?t("Track, bridges, overhead wires, stations","Spoor, bruggen, bovenleidingen, stations"):vehicle==="tram"?t("Tram track and stops","Tramspoor en haltes"):t("Roads: building and repair","Wegen: aanleg en onderhoud"),P.infra,"infra"]);
    if(vehicle==="robotaxi") pr.push([t("Empty km to the next rider","Lege kilometers naar de volgende passagier"),P.empty,"empty"]);
    pr.push(["Total",mine.g,"total"]);
    if(NL)pr[pr.length-1][0]="Totaal";
    $("parts").innerHTML=pr.map((x,i)=>'<tr'+(i===pr.length-1?' style="font-weight:700"':"")+'><td>'+x[0]+' '+kinds(vehicle,x[2])+'</td><td class="n">'+fmt(Math.round(x[1]))+'</td></tr>').join("")+
      (vehicle==="robotaxi"&&rb?'<tr><td>'+t("Extra travel","Extra reizen")+' '+tag("A")+'</td><td class="n">+'+Math.round(rb*100)+'%</td></tr>':"");
    renderBeyond(o,km,rb,vehicle,isCab);
  }
  const g1=n=>n>=1000?fmt(n/1000,{maximumFractionDigits:1})+" kg":fmt(Math.round(n))+" g";
  const grams=n=>fmt(Math.round(n))+" g";
  const BL=LABEL;
  function renderBeyond(o,km,rb,vehicle,isCab){
    const oo=Object.assign({},o,{rebound:isCab?rb:0});
    const modes=["petrol","bev","robotaxi","bus","train","tram"];
    const rows=modes.map(m=>Object.assign({m},beyondYear(m,oo,km)));
    const mature=o.emptyShare===.22&&o.rtLifeKm===805000&&o.rtVehicle==="cybercab";
    $("beyondIntro").innerHTML=t("For ","Voor ")+fmt(km)+t(" km per year, "," km per jaar, ")+one(o.occ)+t(" people per car trip. Robotaxi: "," mensen per autorit. Robotaxi: ")+
      (mature?t("Mature network (projection). ","Volwassen netwerk (verwachting). "):t("changed settings. ","aangepaste instellingen. "))+
      (o.rtVehicle==="euev"?t("Average EU electric car","Gemiddelde Europese elektrische auto"):"Cybercab")+", "+tag(o.emptyShare===.22?"P":"D")+" "+Math.round(o.emptyShare*100)+t("% empty km","% lege kilometers")+
      (isCab&&rb?", "+tag("A")+" "+t("plus ","plus ")+Math.round(rb*100)+t("% extra travel", "% extra reizen"):"")+".";
    const pm=rows.map(r=>Object.assign({},r,{tot:r.ex+r.wear}));
    const maxPm=Math.max(...pm.map(r=>r.tot))||1;
    const gd=n=>n>0&&n<10?fmt(n,{maximumFractionDigits:1})+" g":g1(n);
    const partsDef=[["ex",t("Exhaust","Uitlaat"),"var(--accent2)"],["brake",t("Brakes","Remmen"),"#ff7fa8"],["tyre",t("Tyres","Banden"),"var(--accent)"],["road",t("Road wear","Wegslijtage"),"#8fd694"],["rail",t("Rail wear","Railslijtage"),"#c7a4ff"]];
    const valOf=(r,k)=>k==="ex"?r.ex:r.parts[k];
    const dustTags=m=>m==="petrol"?tag("D"):m==="robotaxi"?tag(o.emptyShare===.22?"P":"D")+tag("A"):m==="bus"&&scenario!=="today"?tag("P")+tag("A"):tag("D")+tag("A");
    $("pmBars").innerHTML=pm.map(r=>'<div class="r'+(r.m===vehicle?" mine":"")+'"><span class="nm">'+BL[r.m]+'</span><span class="track">'+partsDef.map(d=>'<span class="pmseg" style="background:'+d[2]+';width:'+(valOf(r,d[0])/maxPm*100).toFixed(2)+'%"></span>').join("")+'</span><span class="val">'+g1(r.tot)+'</span></div>').join("");
    $("pmParts").innerHTML=pm.map(r=>{
      const rail=r.m==="train"||r.m==="tram";
      const ds=partsDef.filter(d=>rail?(d[0]==="ex"||d[0]==="rail"):d[0]!=="rail");
      return '<div class="pr'+(r.m===vehicle?" mine":"")+'"><div class="ph"><span>'+BL[r.m]+'</span><span class="tags">'+dustTags(r.m)+'</span><span class="total">'+g1(r.tot)+'</span></div><div class="pg'+(rail?" rail":"")+'">'+ds.map(d=>'<div><small><i style="display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:4px;background:'+d[2]+'"></i>'+d[1]+'</small><b>'+gd(valOf(r,d[0]))+'</b></div>').join("")+'</div></div>';
    }).join("");
    const by=m=>pm.find(r=>r.m===m);
    $("resusNote").textContent=t("Estimate for cars (OECD 2020): petrol ","Schatting voor auto's (OESO 2020): benzine ")+g1(by("petrol").resus)+t(", electric ",", elektrisch ")+g1(by("bev").resus)+t(", robotaxi ", ", robotaxi ")+g1(by("robotaxi").resus)+t(" per year."," per jaar.");
    const other=o.brakeCut===BEYOND.guidebookBrakeCut?BEYOND.onRoadBrakeCut:BEYOND.guidebookBrakeCut;
    const alt=m=>by(m).tot+by(m).parts.brake/(1-o.brakeCut)*(o.brakeCut-other);
    $("regenNote").textContent=t("Now using ","Nu wordt ")+Math.round(o.brakeCut*100)+t("%. With ","% gebruikt. Met ")+Math.round(other*100)+t("%, the total would be about ","% zou het totaal ongeveer ")+g1(alt("bev"))+t(" for the electric car and "," zijn voor de elektrische auto en ")+g1(alt("robotaxi"))+t(" for the robotaxi."," voor de robotaxi.");
    const maxN=Math.max(...rows.map(r=>r.nox))||1;
    $("noxBars").innerHTML=rows.map(r=>'<div class="r'+(r.m===vehicle?" mine":"")+'"><span class="nm">'+BL[r.m]+'</span><span class="track"><span class="wr" style="width:'+(r.nox/maxN*100).toFixed(1)+'%"></span></span><span class="val">'+grams(r.nox)+'</span></div>').join("");
    $("noxTag").innerHTML=tag("D")+t("Dutch emission data","Nederlandse emissiegegevens")+(scenario!=="today"?tag("P")+t("Buses: 100% electric","Bussen: 100% elektrisch"):"");
  }
  if(location.hash==="#averages") $("averages").open=true;
  render();
})();
