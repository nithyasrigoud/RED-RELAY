const groups = ["A+","A-","B+","B-","AB+","AB-","O+","O-"];
// Red-cell donor -> recipient compatibility.
const canDonate = {
  "O-":groups, "O+": ["O+","A+","B+","AB+"],
  "A-":["A-","A+","AB-","AB+"], "A+":["A+","AB+"],
  "B-":["B-","B+","AB-","AB+"], "B+":["B+","AB+"],
  "AB-":["AB-","AB+"], "AB+":["AB+"]
};
const $ = id => document.getElementById(id);
const now = new Date();
const plusHours = n => new Date(Date.now()+n*3600000).toISOString();
const sampleRequests = [
  {id:1,patient:"Patient R.",hospital:"Apollo Hospital",city:"Hyderabad",locality:"Jubilee Hills",group:"B+",units:2,committed:1,deadline:plusHours(4),doctor:"Hospital desk verified",status:1,details:"Emergency surgery"},
  {id:2,patient:"Patient S.",hospital:"Yashoda Hospitals",city:"Secunderabad",locality:"Somajiguda",group:"O-",units:3,committed:0,deadline:plusHours(2),doctor:"Hospital desk verified",status:0,details:"Urgent requirement"},
  {id:3,patient:"Patient M.",hospital:"Medicover Hospital",city:"Hyderabad",locality:"Madhapur",group:"A+",units:2,committed:2,deadline:plusHours(8),doctor:"Hospital desk verified",status:2,details:"Blood requirement"},
  {id:4,patient:"Patient K.",hospital:"KIMS Hospital",city:"Hyderabad",locality:"Kondapur",group:"AB-",units:1,committed:0,deadline:plusHours(6),doctor:"Hospital desk verified",status:0,details:"Urgent requirement"}
];
const sampleDonors = [
 ["Ananya R.","O+","Hyderabad","Jubilee Hills","Available","98765 43210",3],
 ["Rahul M.","B-","Hyderabad","Madhapur","Available","98765 43211",7],
 ["Sana K.","O-","Hyderabad","Somajiguda","Available","98765 43212",5],
 ["Kiran P.","B+","Hyderabad","Kondapur","Available","98765 43213",9],
 ["Meera S.","A-","Hyderabad","Madhapur","Available","98765 43214",8],
 ["Arjun T.","AB+","Hyderabad","Jubilee Hills","Unavailable","98765 43215",4],
 ["Divya N.","A+","Hyderabad","Kondapur","Available","98765 43216",6],
 ["Vivek G.","O-","Hyderabad","Miyapur","Available","98765 43217",12],
 ["Pooja L.","B+","Secunderabad","Somajiguda","Available","98765 43218",10],
 ["Nikhil D.","A-","Hyderabad","Gachibowli","Available","98765 43219",14],
 ["Isha V.","AB-","Hyderabad","Madhapur","Available","98765 43220",4],
 ["Rohan C.","O+","Hyderabad","Kondapur","Available","98765 43221",11]
].map((d,i)=>({id:i+1,name:d[0],group:d[1],city:d[2],locality:d[3],availability:d[4],phone:d[5],distance:d[6]}));
let requests = sampleRequests;
let donors = sampleDonors;
const stages = ["Open / Broadcasted","Donors Responded","Fulfilled / In Transit","Closed"];
const esc = s => String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const initials = name => name.split(" ").map(x=>x[0]).slice(0,2).join("").toUpperCase();
function toast(message){const el=$("toast");el.textContent=message;el.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove("show"),2600)}
function renderStats(){
 $("activeCount").textContent=requests.filter(r=>r.status!==3).length;
 $("donorCount").textContent=donors.filter(d=>d.availability==="Available").length;
 $("unitsCount").textContent=requests.reduce((n,r)=>n+r.committed,0);
}
function renderRequests(){
 const q=$("requestSearch").value.toLowerCase(), filter=$("statusFilter").value;
 const visible=requests.filter(r=>(filter==="all"||stages[r.status]===filter)&&`${r.hospital} ${r.locality} ${r.group}`.toLowerCase().includes(q));
 $("requestList").innerHTML=visible.length?visible.map(r=>{
   const pct=Math.min(100,Math.round(r.committed/r.units*100));
   const urgent=(new Date(r.deadline)-Date.now())<5*3600000&&r.status!==3;
   return `<article class="request-card">
    <div class="request-top"><div><p class="request-hospital">${esc(r.hospital)}</p><p class="request-location">${esc(r.locality)}, ${esc(r.city)} · ${esc(r.patient)}</p></div>${urgent?'<span class="urgent-tag">● URGENT</span>':`<span class="urgent-tag" style="color:#6e7882;background:#f2f4f5">REQUEST</span>`}</div>
    <div class="blood-line"><div class="blood-badge">${esc(r.group)}</div><div class="blood-detail"><strong>${r.units} unit${r.units===1?"":"s"} required</strong><small>${esc(r.details||"Blood donation required")} · ${timeLeft(r.deadline)}</small></div></div>
    <div class="progress-label"><span>Units fulfilled</span><strong>${r.committed} / ${r.units}</strong></div><div class="progress"><span style="width:${pct}%"></span></div>
    <div class="stepper">${stages.map((s,i)=>`<div class="step ${i<=r.status?"done":""}">${s.replace(" / ","<br>/ ")}</div>`).join("")}</div>
    <div class="request-actions"><span style="font-size:10px;color:#929ba3">Doctor: ${esc(r.doctor||"Pending verification")}</span><div><button class="text-action" data-respond="${r.id}">I can donate</button><select class="status-select" data-status="${r.id}" aria-label="Update request status">${stages.map((s,i)=>`<option value="${i}" ${r.status===i?"selected":""}>${s}</option>`).join("")}</select></div></div>
   </article>`;
 }).join(""):'<div class="empty">No requests match your search.</div>';
}
function timeLeft(date){const ms=new Date(date)-Date.now();if(ms<=0)return "Deadline passed";const h=Math.floor(ms/3600000),m=Math.floor(ms%3600000/60000);return h?`${h}h ${m}m left`:`${m}m left`}
function renderDonors(){
 const patient=$("patientGroup").value, locality=$("localityFilter").value.trim().toLowerCase(), radius=Number($("radiusFilter").value);
 const matches=donors.filter(d=>canDonate[d.group].includes(patient)&&d.availability==="Available"&&d.distance<=radius&&(!locality||`${d.locality} ${d.city}`.toLowerCase().includes(locality)));
 $("matchCount").textContent=`${matches.length} matches`;
 $("donorMatches").innerHTML=matches.length?matches.map(d=>`<div class="donor-row"><div class="avatar">${initials(d.name)}</div><div class="donor-info"><strong>${esc(d.name)}</strong><small>${esc(d.locality)}, ${esc(d.city)} · approx. ${d.distance} km</small></div><span class="donor-group">${d.group}</span><button class="relay" data-donor="${d.id}">Relay request</button></div>`).join(""):'<div class="empty">No available compatible donors found. Try a wider radius or another locality.</div>';
}
function renderCompatibility(){
 $("compatTable").innerHTML=`<thead><tr><th>Donor ↓ / Recipient →</th>${groups.map(g=>`<th>${g}</th>`).join("")}</tr></thead><tbody>${groups.map(d=>`<tr><td>${d}</td>${groups.map(r=>`<td class="${canDonate[d].includes(r)?"yes":"no"}">${canDonate[d].includes(r)?"✓":"—"}</td>`).join("")}</tr>`).join("")}</tbody>`;
}
function refresh(){renderStats();renderRequests();renderDonors()}
function openModal(){$("sosModal").classList.add("open");$("sosModal").setAttribute("aria-hidden","false")}
function closeModal(){$("sosModal").classList.remove("open");$("sosModal").setAttribute("aria-hidden","true")}
$("openSos").onclick=openModal;$("newRequest").onclick=openModal;$("closeSos").onclick=closeModal;
$("sosModal").addEventListener("click",e=>{if(e.target===$("sosModal"))closeModal()});
$("requestSearch").addEventListener("input",renderRequests);$("statusFilter").addEventListener("change",renderRequests);
["patientGroup","localityFilter","radiusFilter"].forEach(id=>$(id).addEventListener("input",renderDonors));
$("requestList").addEventListener("click",e=>{
 const btn=e.target.closest("[data-respond]");if(!btn)return;
 const r=requests.find(x=>x.id===Number(btn.dataset.respond));if(!r||r.status>=2){toast("This request is no longer accepting responses.");return}
 if(r.committed<r.units){r.committed++;r.status=1;if(r.committed>=r.units)r.status=2;refresh();toast("Your donation response has been added to the request.");}
 else toast("All required units have been committed.");
});
$("requestList").addEventListener("change",e=>{
 if(!e.target.matches("[data-status]"))return;
 const r=requests.find(x=>x.id===Number(e.target.dataset.status));if(r){r.status=Number(e.target.value);if(r.status===2)r.committed=r.units;if(r.status===3)r.committed=r.units;refresh();toast("Request status updated.");}
});
$("donorMatches").addEventListener("click",e=>{
 const btn=e.target.closest("[data-donor]");if(!btn)return;
 const d=donors.find(x=>x.id===Number(btn.dataset.donor));
 toast(`Relay request sent to ${d.name}. Phone number remains private.`);
});
$("donorForm").addEventListener("submit",e=>{
 e.preventDefault();const f=new FormData(e.target);
 donors.unshift({id:Date.now(),name:f.get("name").trim(),group:f.get("group"),city:f.get("city").trim(),locality:f.get("locality").trim(),phone:f.get("phone"),availability:f.get("available")==="yes"?"Available":"Unavailable",distance:0});
 e.target.reset();refresh();toast("Donor registered successfully. Contact details are private.");
});
$("sosForm").addEventListener("submit",e=>{
 e.preventDefault();const f=new FormData(e.target), deadline=new Date(f.get("deadline"));
 if(deadline<=new Date()){toast("Please choose a future deadline.");return}
 const r={id:Date.now(),patient:f.get("patient").trim(),hospital:f.get("hospital").trim(),city:f.get("city").trim(),locality:f.get("locality").trim(),group:f.get("group"),units:Number(f.get("units")),committed:0,deadline:deadline.toISOString(),doctor:"Verification contact provided",status:0,details:f.get("details").trim()||"Emergency blood requirement"};
 requests.unshift(r);e.target.reset();closeModal();$("requestSearch").value="";$("statusFilter").value="all";refresh();$("requests").scrollIntoView({behavior:"smooth"});toast("SOS broadcast created in this local demo.");
});
const minDate=new Date(Date.now()+60000);$("sosForm").elements.deadline.min=new Date(minDate-minDate.getTimezoneOffset()*60000).toISOString().slice(0,16);
renderCompatibility();refresh();