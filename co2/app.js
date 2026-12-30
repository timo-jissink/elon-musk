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
  const word=k=>k==="P"?t("projection","verwachting"):t("assumption","aanname");
  const mark=ks=>{
    ks=[...new Set(ks.filter(k=>k==="P"||k==="A"))];
    if(!ks.length)return "";
    return '<span class="tagk">\u00a0·\u00a0'+word(ks.includes("P")?"P":"A")+'</span>';
  };
  const note=(text,...ks)=>{
    ks=ks.filter(k=>k==="P"||k==="A");
    if(!ks.length)return text;
    const words=ks.map(word).join(t(" and "," en "));
    // Keep the label with the last word of its note.
    const m=text.match(/^(.*?)(\S+)$/);
    return (m?m[1]:'')+'<span class="tagk">'+(m?m[2]:"")+(m?"\u00a0":"")+'·\u00a0'+words+'</span>';
  };
  const $=id=>document.getElementById(id); let scenario="today", vehicle="petrol", dustOpen=null;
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
      ?note(t("2030–2035: 100% electric buses","2030–2035: 100% elektrische bussen"),"P")+"<br>"+note(t("Dutch and German future grids scaled by us","Toekomstige stroom in Nederland en Duitsland zelf omgerekend"),"A")
      :t("Today: 2025 grid, 53% electric buses","Nu: stroomnet 2025, 53% elektrische bussen");
    const gr=$("grid").value;
    if(!fut) $("gridTag").innerHTML=gr==="solar"?t("Solar panels: published estimate","Zonnepanelen: gepubliceerde berekening"):t("2025 grid data","Gegevens over het stroomnet in 2025");
    else if(gr==="nl"||gr==="de") $("gridTag").innerHTML=note(t("Future grid, scaled by us from published projections","Toekomstig stroomnet, zelf omgerekend uit gepubliceerde prognoses"),"P","A");
    else if(gr==="eu") $("gridTag").innerHTML=note(t("EU grid in 2030","Europees stroomnet in 2030"),"P");
    else $("gridTag").innerHTML=t("Solar panels: same published value","Zonnepanelen: dezelfde gepubliceerde waarde");

    const early=o.emptyShare===.45;
    const mature=o.emptyShare===.22 && o.rtLifeKm===805000 && o.rtVehicle==="cybercab";
    $("rtHeading").textContent=mature?t("Robotaxi defaults: mature network (projection)","Standaardwaarden robotaxi: volwassen netwerk (verwachting)")
      :t("Robotaxi: changed settings","Robotaxi: aangepaste instellingen");
    $("emptyTag").innerHTML=o.emptyShare===.22
      ?note(t("Mature network: city simulation","Volwassen netwerk: simulatie van een stadsnetwerk"),"P")
      :(early?t("Today's early robotaxi fleets, California 2025","Eerste robotaxivloten van nu, Californië 2025"):t("Rides with Uber/Lyft today","Ritten met Uber/Lyft nu"));
    $("earlyBtn").textContent=early?t("Back to mature network: 22% empty km","Terug naar volwassen netwerk: 22% lege kilometers"):t("Early fleets today: 45% empty km (California 2025)","Eerste vloten nu: 45% lege kilometers (Californië 2025)");
    $("earlyBtn").hidden=false;
    $("lifeTag").innerHTML=o.rtLifeKm===805000
      ?note(t("Design target, not a measured lifetime","Ontwerpdoel, geen gemeten levensduur"),"P")
      :(o.rtLifeKm===240000?t("Average car lifetime, ICCT 2025","Gemiddelde levensduur van een auto, ICCT 2025"):t("Ride-hail car today","Taxi via een app vandaag"));
    $("carTag").innerHTML=o.rtVehicle==="cybercab"
      ?note(t("Tesla figures; charging and body","Tesla-cijfers; laden en carrosserie"),"A")
      :t("Average EU electric car","Gemiddelde Europese elektrische auto");

    const car=o.rtVehicle==="euev"?t("average EU electric car","gemiddelde Europese elektrische auto"):"Cybercab";
    const life=fmt(o.rtLifeKm);
    $("rtSummary").textContent=mature
      ?t("Robotaxi figures describe a mature network of Cybercabs.","De cijfers voor de robotaxi beschrijven een volwassen netwerk van Cybercabs.")
      :t("Robotaxi figures use your changed settings with ","De cijfers voor de robotaxi gebruiken je aangepaste instellingen met ")+(o.rtVehicle==="euev"?t("an average EU electric car.","een gemiddelde Europese elektrische auto."):car+".");
    const projected=o.emptyShare===.22||o.rtLifeKm===805000||fut;
    const basis=projected?t("projections and assumptions","verwachtingen en aannames"):t("assumptions","aannames");
    const futureSummary=fut
      ?t("2030–2035: electric vehicles and public transport are based on ", "2030–2035: elektrische voertuigen en openbaar vervoer zijn gebaseerd op ")+
       ((gr==="nl"||gr==="de")?t("projections and assumptions.","verwachtingen en aannames."):t("projections.","verwachtingen."))+"<br>"
      :"";
    $("estimateSummary").innerHTML=futureSummary+
      t("Robotaxi: based on ","Robotaxi: gebaseerd op ")+basis+" ("+
      Math.round(o.emptyShare*100)+t("% empty km, ","% lege kilometers, ")+life+t(" km life"," km levensduur")+").\u00a0"+
      '<a href="#averages" id="rtEdit">'+t("Change","Aanpassen")+"</a>";
    // Rebind after replacing the link.
    $("rtEdit").onclick=e=>{e.preventDefault();$("averages").open=true;$("averages").scrollIntoView({block:"start"});$("averages").querySelector("summary").focus({preventScroll:true});};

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
    const kinds=(m,part)=>mark(kind(m,part));
    $("bars").innerHTML=rows.map(r=>'<div class="bar'+(r.m===vehicle?" mine":"")+(kinds(r.m,"total")?" marked":"")+'"><div class="row"><span class="name">'+LABEL[r.m]+kinds(r.m,"total")+'</span><span class="amount"><span class="kg">'+kg(r.y)+' kg</span> <span class="muted perkm"><span class="dot">· </span>'+fmt(Math.round(r.g))+' g/km</span></span></div><div class="track"><div class="fill" style="width:'+(r.y/max*100).toFixed(1)+'%"></div></div></div>').join("");
    $("partsh").textContent=t("Where your CO₂ comes from: "+LABEL[vehicle]+", g per person per km","Waar je CO₂ vandaan komt: "+LABEL[vehicle]+", gram per persoon per km");
    const P=mine.p, pt=["train","tram","bus"].includes(vehicle);
    const pr=[[pt?t("Building and maintaining the vehicle","Bouw en onderhoud van het voertuig"):t("Building the vehicle and battery","Bouw van het voertuig en de accu"),P.build,"build"],[t("Fuel or electricity","Brandstof of stroom"),P.energy,"energy"]];
    if(!pt) pr.push([t("Upkeep: tyres, repairs","Onderhoud: banden, reparaties"),P.upkeep,"upkeep"]);
    pr.push([vehicle==="train"?t("Track, bridges, overhead wires, stations","Spoor, bruggen, bovenleidingen, stations"):vehicle==="tram"?t("Tram track and stops","Tramspoor en haltes"):t("Roads: building and repair","Wegen: aanleg en onderhoud"),P.infra,"infra"]);
    if(vehicle==="robotaxi") pr.push([t("Empty km to the next rider","Lege kilometers naar de volgende passagier"),P.empty,"empty"]);
    pr.push(["Total",mine.g,"total"]);
    if(NL)pr[pr.length-1][0]="Totaal";
    $("parts").innerHTML=pr.map((x,i)=>'<tr'+(i===pr.length-1?' style="font-weight:700"':"")+'><td>'+x[0]+kinds(vehicle,x[2])+'</td><td class="n">'+fmt(Math.round(x[1]))+'</td></tr>').join("")+
      (vehicle==="robotaxi"&&rb?'<tr><td>'+t("Extra travel","Extra reizen")+mark(["A"])+'</td><td class="n">+'+Math.round(rb*100)+'%</td></tr>':"");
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
      (mature?t("mature network. ","volwassen netwerk. "):t("changed settings. ","aangepaste instellingen. "))+
      (o.rtVehicle==="euev"?t("Average EU electric car","Gemiddelde Europese elektrische auto"):"Cybercab")+", "+Math.round(o.emptyShare*100)+t("% empty km","% lege kilometers")+
      (o.emptyShare===.22?mark(["P"]):"")+
      (isCab&&rb?", "+t("plus ","plus ")+Math.round(rb*100)+t("% extra travel", "% extra reizen")+mark(["A"]):"")+".";
    const pm=rows.map(r=>Object.assign({},r,{tot:r.ex+r.wear}));
    const maxPm=Math.max(...pm.map(r=>r.tot))||1;
    const gd=n=>n>0&&n<10?fmt(n,{maximumFractionDigits:1})+" g":g1(n);
    const railName=t("rails, wheels & overhead lines (not split)","rails, wielen en bovenleidingen (niet opgesplitst)");
    const partsDef=[["ex",t("Exhaust","Uitlaat"),"#b99c78"],["brake",t("Brakes","Remmen"),"#bd8797"],["tyre",t("Tyres","Banden"),"#7fa3c2"],["road",t("Road or track wear","Weg- of spoorslijtage"),"#88ac91"]];
    const railDef=["rail",railName,"#88ac91"];
    const valOf=(r,k)=>k==="ex"?r.ex:(r.parts[k]||0);
    const isRail=r=>r.m==="train"||r.m==="tram";
    const partsFor=r=>isRail(r)?[partsDef[0],railDef]:partsDef;
    const kindDust=m=>m==="petrol"?"":m==="robotaxi"?(o.emptyShare===.22?"P":"A"):m==="bus"&&scenario!=="today"?"P":"A";
    const allSame=pm.every(r=>kindDust(r.m)===kindDust(pm[0].m));
    const dustTags=m=>allSame?"":mark([kindDust(m)]);
    const swatch=d=>'<i class="dust-swatch'+(d[0]==="rail"?" rail":"")+'" aria-hidden="true" style="--c:'+d[2]+'"></i>';

    const share=m=>pm.find(r=>r.m===m);
    const pt=share("petrol"),evv=share("bev"),rt=share("robotaxi");
    const neutralDust=t("Per person per year: compare the sources in each bar, or open a vehicle to see its numbers.",
                        "Per persoon per jaar: vergelijk de bronnen in elke balk, of open een vervoermiddel om de cijfers te zien.");
    let dustTake=neutralDust;
    if(pm.every(r=>Number.isFinite(r.tot))&&pm.some(r=>r.tot>0)&&
       evv.ex===0&&pt.ex>0&&evv.parts.brake<pt.parts.brake&&evv.parts.tyre>pt.parts.tyre){
      const rtLabel=t("robotaxis","robotaxi's")+(kindDust("robotaxi")?"\u00a0("+word(kindDust("robotaxi"))+")":"");
      let robotClause;
      const withoutEmpty=rt.tot*(1-o.emptyShare);
      if(Math.round(rt.tot)>Math.round(evv.tot)){
        if(o.emptyShare>0&&withoutEmpty<=evv.tot)
          robotClause=t(rtLabel+" exceed EVs through empty km",rtLabel+" zitten door lege kilometers boven elektrische auto's");
        else if(o.occ>2)
          robotClause=t(rtLabel+" exceed EVs (max. 2 riders)",rtLabel+" zitten boven elektrische auto's (max. 2 personen)");
        else if(oo.rebound&&rt.tot/(1+oo.rebound)<=evv.tot)
          robotClause=t(rtLabel+" exceed EVs through extra travel",rtLabel+" zitten door extra reizen boven elektrische auto's");
        else
          robotClause=t(rtLabel+" exceed private EVs",rtLabel+" zitten boven eigen elektrische auto's");
      }else if(Math.round(rt.tot)<Math.round(evv.tot)){
        robotClause=t(rtLabel+" stay below private EVs",rtLabel+" zitten onder eigen elektrische auto's");
      }else{
        robotClause=t(rtLabel+" match private EVs",rtLabel+" zijn gelijk aan eigen elektrische auto's");
      }
      const highest=Math.max(...pm.map(r=>r.tot));
      const tops=pm.filter(r=>Math.abs(r.tot-highest)<1e-9);
      let topClause="";
      if(tops.length===1){
        const top=tops[0];
        const main=partsFor(top).slice().sort((x,y)=>valOf(top,y[0])-valOf(top,x[0]))[0];
        const mainNames={ex:t("exhaust","uitlaatstof"),brake:t("brakes","remstof"),tyre:t("tyres","bandenslijtage"),road:t("road wear","wegslijtage"),rail:t("rail wear","railslijtage")};
        const names={petrol:t("petrol cars","benzineauto's"),bev:t("EVs","elektrische auto's"),robotaxi:t("robotaxis","robotaxi's"),bus:t("bus","bus"),train:t("trains","treinen"),tram:t("trams","trams")};
        let name=names[top.m];
        if(kindDust(top.m)==="P")name+=" ("+word("P")+")";
        topClause=(top.m==="bus"?t("the bus is highest","de bus scoort het hoogst"):t(name+" are highest",name+" scoren het hoogst"))+(valOf(top,main[0])>top.tot/2?t(", mostly ",", vooral ")+mainNames[main[0]]:"");
        if(top.m==="bus"&&kindDust("bus")==="P")topClause=topClause.replace(t("the bus","de bus"),t("the bus (projection)","de bus (verwachting)"));
      }
      if(topClause){
        const evClause=t("EVs cut exhaust and brake dust but add tyre wear","elektrisch vermindert uitlaat- en remstof maar verhoogt bandenslijtage");
        dustTake=t("Per person per year: ","Per persoon per jaar: ")+[evClause,robotClause,topClause].join("; ")+".";
      }
    }
    $("dustTake").textContent=dustTake;
    $("dustBasis").textContent=
      t("Grams per person per year at "+one(o.occ)+(o.occ===1?" person":" people")+" per car, train "+fmt(Math.round(o.trainOcc*100))+"% full, tram "+fmt(Math.round(o.tramOcc*100))+"% full. Lifted road dust is left out for every vehicle.",
        "Gram per persoon per jaar bij "+one(o.occ)+(o.occ===1?" persoon":" personen")+" per auto, trein "+fmt(Math.round(o.trainOcc*100))+"% vol, tram "+fmt(Math.round(o.tramOcc*100))+"% vol. Bij geen enkel vervoermiddel telt opwaaiend wegstof mee.")+
      (allSame&&kindDust(pm[0].m)?t(" All vehicles here: "," Alle vervoermiddelen hier: ")+word(kindDust(pm[0].m))+".":"");

    $("dustLegend").innerHTML=partsDef.map(d=>'<span>'+swatch(d)+d[1]+'</span>').join("")+
      '<span class="dust-rail-key">'+swatch(railDef)+t("Striped: ","Gestreept: ")+railName+'</span>';
    const focused=document.activeElement&&document.activeElement.closest("#pmBars .dust-row");
    const focusMode=focused?focused.dataset.dust:null;
    $("pmBars").innerHTML=pm.map(r=>{
      const open=dustOpen===r.m;
      const ds=partsFor(r);
      return '<div class="dust-item"><button type="button" class="dust-row'+(r.m===vehicle?" mine":"")+'" data-dust="'+r.m+'" aria-expanded="'+open+'" aria-controls="dust-detail-'+r.m+'">'+
        '<span class="dn">'+BL[r.m]+dustTags(r.m)+'</span><span class="dust-plot"><span class="dust-track" aria-hidden="true" style="width:calc((100% - var(--dust-total-space)) * '+(r.tot/maxPm).toFixed(5)+')">'+
        ds.filter(d=>valOf(r,d[0])>0).map(d=>'<span class="dust-seg'+(d[0]==="rail"?" rail":"")+'" data-part="'+d[0]+'" style="--c:'+d[2]+';width:'+(valOf(r,d[0])/r.tot*100).toFixed(4)+'%"></span>').join("")+
        '</span><span class="dust-total">'+g1(r.tot)+'</span></span></button>'+
        '<div class="dust-detail" id="dust-detail-'+r.m+'"'+(open?"":" hidden")+'>'+
        ds.map(d=>'<span>'+d[1].charAt(0).toUpperCase()+d[1].slice(1)+': <b>'+gd(valOf(r,d[0]))+'</b></span>').join("")+'</div></div>';
    }).join("");
    if(focusMode){const el=$("pmBars").querySelector('[data-dust="'+focusMode+'"]');if(el)el.focus({preventScroll:true});}

    $("pmParts").innerHTML='<table class="dust-table" role="table"><caption class="dust-sr">'+t("Fine dust (PM2.5), grams per person per year","Fijnstof (PM2.5), gram per persoon per jaar")+'</caption><thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col">'+t("Vehicle","Vervoer")+'</th>'+
      partsDef.map(h=>'<th role="columnheader" scope="col">'+h[1]+'</th>').join("")+
      '<th role="columnheader" scope="col">'+t("Total","Totaal")+'</th></tr></thead><tbody role="rowgroup">'+pm.map(r=>{
        const cells=[partsDef[0],...(isRail(r)?[null,null]:partsDef.slice(1,3)),isRail(r)?railDef:partsDef[3]];
        return '<tr role="row"><th role="rowheader" scope="row">'+BL[r.m]+dustTags(r.m)+'</th>'+cells.map((d,i)=>d?
          '<td role="cell"'+(d[0]==="rail"?' class="rail-cell"':'')+'><span class="dust-cell-label">'+(d[0]==='rail'?railName.charAt(0).toUpperCase()+railName.slice(1):partsDef[i][1])+': </span><span class="dust-cell-value">'+gd(valOf(r,d[0]))+'</span></td>':
          '<td role="cell" class="na"><span class="dust-sr">'+t("Not applicable","Niet van toepassing")+'</span></td>').join("")+
          '<td role="cell"><span class="dust-cell-label">'+t("Total","Totaal")+': </span><span class="dust-cell-value">'+g1(r.tot)+'</span></td></tr>';
      }).join("")+'</tbody></table><p class="dust-basis dust-table-note">'+t("For trains and trams, the road or track wear column shows ","Bij treinen en trams omvat weg- of spoorslijtage: ")+railName+'.</p>';
    const by=m=>pm.find(r=>r.m===m);
    $("resusNote").textContent=t("Estimate for cars (OECD 2020): petrol ","Schatting voor auto's (OESO 2020): benzine ")+g1(by("petrol").resus)+t(", electric ",", elektrisch ")+g1(by("bev").resus)+t(", robotaxi ", ", robotaxi ")+g1(by("robotaxi").resus)+t(" per year."," per jaar.");
    const other=o.brakeCut===BEYOND.guidebookBrakeCut?BEYOND.onRoadBrakeCut:BEYOND.guidebookBrakeCut;
    const alt=m=>by(m).tot+by(m).parts.brake/(1-o.brakeCut)*(o.brakeCut-other);
    $("regenNote").textContent=t("Now using ","Nu wordt ")+Math.round(o.brakeCut*100)+t("%. With ","% gebruikt. Met ")+Math.round(other*100)+t("%, the total would be about ","% zou het totaal ongeveer ")+g1(alt("bev"))+t(" for the electric car and "," zijn voor de elektrische auto en ")+g1(alt("robotaxi"))+t(" for the robotaxi."," voor de robotaxi.");
    const maxN=Math.max(...rows.map(r=>r.nox))||1;
    $("noxBars").innerHTML=rows.map(r=>'<div class="r'+(r.m===vehicle?" mine":"")+'"><span class="nm">'+BL[r.m]+'</span><span class="track"><span class="wr" style="width:'+(r.nox/maxN*100).toFixed(1)+'%"></span></span><span class="val">'+grams(r.nox)+'</span></div>').join("");
    $("noxTag").innerHTML=t("Dutch emission data","Nederlandse emissiegegevens")+(scenario!=="today"?". "+note(t("Buses: 100% electric","Bussen: 100% elektrisch"),"P"):"");
  }
  $("pmBars").addEventListener("click",e=>{
    const b=e.target.closest("button[data-dust]");
    if(!b)return;
    dustOpen=dustOpen===b.dataset.dust?null:b.dataset.dust;
    $("pmBars").querySelectorAll("button[data-dust]").forEach(x=>{
      const open=x.dataset.dust===dustOpen;
      x.setAttribute("aria-expanded",String(open));
      $("dust-detail-"+x.dataset.dust).hidden=!open;
    });
  });
  function openLinkedSection(){
    if(!location.hash)return;
    let el=null;
    try{el=$(decodeURIComponent(location.hash.slice(1)));}catch(e){return;}
    if(!el)return;
    let opened=false;
    for(let d=el.closest("details");d;d=d.parentElement.closest("details")){d.open=true;opened=true;}
    if(opened)el.scrollIntoView({block:"start"});
  }
  window.addEventListener("hashchange",openLinkedSection);
  render();
  openLinkedSection();
})();
