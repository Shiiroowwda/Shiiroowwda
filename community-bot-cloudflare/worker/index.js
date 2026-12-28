const API="https://discord.com/api/v10",OWNER="1347469355062919278",EPH=64;
const P={KICK:2n,BAN:4n,ADMIN:8n,CHANNELS:16n,GUILD:32n,MODERATE:1099511627776n};
const SUPPORT=[["general","General question","Questions about the bot"],["account","Account / verification","Account linking"],["bug","Bug report","Something is broken"],["report","User report","Report an issue"],["other","Other","Anything else"]];
const TICKET=[["general","General Support","General questions"],["account","Account Help","Verification issues"],["report","Report","Report an incident"],["appeal","Appeal","Moderation appeal"],["bug","Bug Report","Technical issue"]];
const GROUPS={general:["General","/verify — link Discord and Roblox","/profile — view your linked profile","/privacy searchable:true|false — control search visibility","/unlink — remove Roblox link"],search:["Search","/search query:discord@username — search Discord","/search query:discord@ID — search Discord ID","/search query:RobloxUsername — search Roblox","Only linked users who opted in are searchable."],support:["Support","/support — send a private support request","Choose category, subject, message and up to three images.","The message and images are forwarded to the central support inbox."],tickets:["Tickets","/ticket panel — post a ticket panel","/ticket claim — claim ticket","/ticket close — close ticket","/ticket add user:@member — add member","/ticket remove user:@member — remove member"],moderation:["Moderation","/ban, /unban, /hackban, /softban","/kick, /timeout, /warn, /cases","Requires the matching Discord moderation permission in the current server."],developer:["Developer","/badge add — add a manual badge","/badge remove — remove a badge","/badge list — show badges","Owner only. Developer is automatic for the bot owner."]};
const now=()=>Math.floor(Date.now()/1000);
const safe=(v,n=1000)=>String(v||"").replace(/@everyone/g,"@​everyone").replace(/@here/g,"@​here").slice(0,n);
const esc=v=>String(v??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
const j=(d,s=200,h={})=>new Response(JSON.stringify(d),{status:s,headers:{"content-type":"application/json; charset=utf-8",...h}});
const h=(s,st=200,headers={})=>new Response(s,{status:st,headers:{"content-type":"text/html; charset=utf-8","x-content-type-options":"nosniff","x-frame-options":"DENY","referrer-policy":"strict-origin-when-cross-origin",...headers}});
const go=(url,headers={})=>new Response(null,{status:302,headers:{location:url,...headers}});
function b64(a){let s="";for(const x of a)s+=String.fromCharCode(x);return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"")}
function token(n=32){const a=new Uint8Array(n);crypto.getRandomValues(a);return b64(a)}
async function sha(s){const x=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s));return Array.from(new Uint8Array(x)).map(v=>v.toString(16).padStart(2,"0")).join("")}
function hex(s){if(!/^[a-f0-9]+$/i.test(s)||s.length%2)return new Uint8Array();return new Uint8Array(s.match(/.{2}/g).map(x=>parseInt(x,16)))}
async function sigOk(ts,body,sig,key){if(!ts||!sig||!key||!Number.isFinite(+ts)||Math.abs(now()-(+ts))>300)return false;try{const k=await crypto.subtle.importKey("raw",hex(key),{name:"Ed25519"},false,["verify"]);return await crypto.subtle.verify({name:"Ed25519"},k,hex(sig),new TextEncoder().encode(ts+body))}catch(e){console.error("signature",String(e));return false}}
async function one(env,sql,...a){return env.DB.prepare(sql).bind(...a).first()}
async function many(env,sql,...a){const r=await env.DB.prepare(sql).bind(...a).all();return r.results||[]}
async function db(env,sql,...a){return env.DB.prepare(sql).bind(...a).run()}
async function setting(env,k){const r=await one(env,"SELECT value FROM global_config WHERE key=?",k);return r?.value||""}
async function saveSetting(env,k,v){await db(env,"INSERT INTO global_config(key,value,updated_at) VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at",k,String(v||""),now())}
async function server(env,g){return g?one(env,"SELECT * FROM server_settings WHERE guild_id=?",g):null}
function parseRoles(s){try{const a=JSON.parse(s||"[]");return Array.isArray(a)?a.map(String):[]}catch{return[]}}
function opt(a,n){for(const x of a||[]){if(x.name===n)return x.value!==undefined?x.value:x.user?.id;const v=opt(x.options,n);if(v!==undefined)return v}return undefined}
function sub(i){const x=(i.data.options||[]).find(v=>v.type===1||v.type===2);return x?.name||""}
function perms(m,b){try{const n=BigInt(m?.permissions||"0");return(n&b)===b||(n&8n)===8n}catch{return false}}
function textEmbed(title,description,fields=[],extra={}){return{title,description,color:0x3b82f6,fields,timestamp:new Date().toISOString(),...extra}}
function epher(content,embeds,components){const d={flags:EPH};if(content)d.content=content;if(embeds)d.embeds=embeds;if(components)d.components=components;return{type:4,data:d}}
function menu(id,items,placeholder){return[{type:1,components:[{type:3,custom_id:id,placeholder,min_values:1,max_values:1,options:items.map(x=>({label:x[1],value:x[0],description:x[2]}))}]}]}
async function discord(env,path,o={}){
 if(!env.DISCORD_BOT_TOKEN)throw Error("DISCORD_BOT_TOKEN is missing");
 const headers=new Headers(o.headers||{});headers.set("Authorization","Bot "+env.DISCORD_BOT_TOKEN);if(o.reason)headers.set("X-Audit-Log-Reason",encodeURIComponent(o.reason).slice(0,450));
 let body=o.body;if(body!==undefined&&!(body instanceof FormData)&&!(body instanceof Blob)&&!(body instanceof ArrayBuffer)){headers.set("content-type","application/json");body=JSON.stringify(body)}
 const r=await fetch(API+path,{method:o.method||"GET",headers,body}),t=await r.text();if(!r.ok)throw Error("Discord API "+r.status+": "+t.slice(0,400));return t?JSON.parse(t):{}
}
async function patch(i,msg,embeds){const d={content:safe(msg,1900),components:[]};if(embeds)d.embeds=embeds;const r=await fetch(API+"/webhooks/"+i.application_id+"/"+i.token+"/messages/@original",{method:"PATCH",headers:{"content-type":"application/json"},body:JSON.stringify(d)});if(!r.ok)console.error("interaction update",r.status,await r.text())}
function commands(){
 const str=(name,description,required=true)=>({type:3,name,description,required}),user=(name,description="Target user",required=true)=>({type:6,name,description,required});
 const cmd=(name,description,options=[],permission)=>{const x={type:1,name,description,options};if(permission!==undefined)x.default_member_permissions=String(permission);return x};
 return[
 cmd("verify","Link your Discord and Roblox accounts"),
 cmd("search","Search a linked, searchable profile",[str("query","discord@username, discord@ID, or Roblox username")]),
 cmd("profile","View your own linked profile"),
 cmd("privacy","Control global search visibility",[{type:5,name:"searchable",description:"Allow others to find your linked profile",required:true}]),
 cmd("unlink","Remove your linked Roblox account"),cmd("support","Send a private support request with optional screenshots"),cmd("command","Browse commands by category"),
 cmd("ticket","Manage private tickets",[
 {type:1,name:"panel",description:"Post the ticket panel",options:[{type:7,name:"channel",description:"Panel channel",required:false}]},
 {type:1,name:"close",description:"Close this ticket"},{type:1,name:"claim",description:"Claim this ticket"},
 {type:1,name:"add",description:"Add a member",options:[user("user")]},{type:1,name:"remove",description:"Remove a member",options:[user("user")]}]),
 cmd("ban","Ban a member",[user("user"),str("reason","Reason")],P.BAN),
 cmd("unban","Unban by user ID",[str("user_id","Discord ID"),str("reason","Reason")],P.BAN),
 cmd("hackban","Ban a user not in the server",[str("user_id","Discord ID"),str("reason","Reason")],P.BAN),
 cmd("softban","Ban then unban and remove recent messages",[user("user"),str("reason","Reason")],P.BAN),
 cmd("kick","Kick a member",[user("user"),str("reason","Reason")],P.KICK),
 cmd("timeout","Timeout a member",[user("user"),str("duration","10m, 2h, or 1d"),str("reason","Reason")],P.MODERATE),
 cmd("warn","Record a warning",[user("user"),str("reason","Reason")],P.MODERATE),
 cmd("cases","View moderation cases",[user("user","Optional member",false)],P.MODERATE),
 cmd("badge","Manage profile badges (owner only)",[
 {type:1,name:"add",description:"Add badge",options:[user("user"),str("badge","Badge name"),str("emoji","Optional emoji",false)]},
 {type:1,name:"remove",description:"Remove badge",options:[user("user"),str("badge","Badge name")]},
 {type:1,name:"list",description:"List badges",options:[user("user")]}])
 ]}
async function register(env){const id=env.DISCORD_APPLICATION_ID||env.DISCORD_CLIENT_ID;if(!id)throw Error("DISCORD_APPLICATION_ID missing");return discord(env,"/applications/"+id+"/commands",{method:"PUT",body:commands()})}
async function getBadges(env,id){const rows=await many(env,"SELECT badge,emoji FROM badges WHERE discord_id=? ORDER BY created_at",id),b=rows.map(x=>({badge:x.badge,emoji:x.emoji||"🏷️"}));if(id===OWNER&&!b.some(x=>x.badge.toLowerCase()==="developer"))b.unshift({badge:"Developer",emoji:"🛠️"});return b}
async function search(env,q){
 const s=String(q||"").trim();
 if(s.toLowerCase().startsWith("discord@")){const x=s.slice(8).replace(/[<@!>]/g,"").trim();return{mode:"discord",rows:/^\d{15,22}$/.test(x)?await many(env,"SELECT * FROM users WHERE discord_id=? AND search_opt_in=1 LIMIT 2",x):await many(env,"SELECT * FROM users WHERE search_opt_in=1 AND (LOWER(discord_username)=LOWER(?) OR LOWER(discord_global_name)=LOWER(?)) LIMIT 5",x,x)}}
 const x=s.toLowerCase().startsWith("roblox:")?s.slice(7).trim():s;return{mode:"roblox",rows:await many(env,"SELECT * FROM users WHERE search_opt_in=1 AND LOWER(roblox_username)=LOWER(?) LIMIT 5",x)}
}
function created(id){try{return new Date(Number((BigInt(id)>>22n)+1420070400000n)).toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric",timeZone:"UTC"})}catch{return"Unknown"}}
function date(value){if(!value)return"Unknown";const d=new Date(value);return isNaN(d.getTime())?"Unknown":d.toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric",timeZone:"UTC"})}
async function userCard(env,row,mode){
 const label=mode==="discord"?(row.roblox_display_name||row.roblox_username):(row.discord_global_name||row.discord_username),b=await getBadges(env,row.discord_id),author={name:safe(label||"Linked user",240)};
 if(mode==="discord"&&row.roblox_avatar_url)author.icon_url=row.roblox_avatar_url;if(mode==="roblox"&&row.discord_avatar_url)author.icon_url=row.discord_avatar_url;
 const card=textEmbed("Linked profile","This user opted in to global profile search.",[
 {name:"Discord",value:"<@"+row.discord_id+"> | "+safe(row.discord_username,50),inline:true},
 {name:"Roblox",value:"["+safe(row.roblox_username,50)+"]("+row.roblox_profile_url+")\\nDisplay: "+safe(row.roblox_display_name,80),inline:true},
 {name:"Discord created",value:created(row.discord_id),inline:true},{name:"Roblox created",value:date(row.roblox_created_at),inline:true},
 {name:"Badges",value:b.length?b.map(x=>x.emoji+" "+x.badge).join("\\n"):"No badges",inline:false},
 {name:"Country",value:"Not provided by authorized public profile data; not collected or inferred.",inline:true},
 {name:"Recently played games",value:"Not available through the authorized profile data used by this bot.",inline:false}
 ],{author,footer:{text:"Public profile fields only • Search is opt-in"}});
 if(row.roblox_avatar_url)card.thumbnail={url:row.roblox_avatar_url};return card
}
async function searchCommand(i,env){const r=await search(env,opt(i.data.options,"query"));if(!r.rows.length)return epher("No searchable linked profile found. The user must link both accounts and opt in with /privacy.");if(r.rows.length>1)return epher("Multiple profiles matched. Use an exact Discord ID or Roblox username.");return{type:4,data:{flags:EPH,embeds:[await userCard(env,r.rows[0],r.mode)]}}}
async function profileCommand(i,env){
 const u=i.member?.user||i.user,r=await one(env,"SELECT * FROM users WHERE discord_id=? AND roblox_user_id IS NOT NULL",u.id);if(!r)return epher("Your Roblox account is not linked. Run /verify first.");
 const b=await getBadges(env,u.id),card=textEmbed("Your linked profile","Read-only profile. Use /privacy to control search visibility.",[
 {name:"Discord",value:"<@"+r.discord_id+"> | "+safe(r.discord_username,50),inline:true},{name:"Roblox",value:"["+safe(r.roblox_username,50)+"]("+r.roblox_profile_url+")\\n"+safe(r.roblox_display_name,80),inline:true},
 {name:"Discord created",value:created(r.discord_id),inline:true},{name:"Roblox created",value:date(r.roblox_created_at),inline:true},
 {name:"Search visibility",value:r.search_opt_in?"Public in global /search":"Private",inline:true},{name:"Badges",value:b.length?b.map(x=>x.emoji+" "+x.badge).join("\\n"):"No badges",inline:true}]);
 if(r.roblox_avatar_url)card.thumbnail={url:r.roblox_avatar_url};return{type:4,data:{flags:EPH,embeds:[card]}}
}
async function verifyCommand(i,req,env){const u=i.member?.user||i.user,id=token(24);await db(env,"INSERT INTO verify_flows(flow_id,discord_id,guild_id,stage,created_at,expires_at) VALUES(?,?,?,'pending',?,?)",id,u.id,i.guild_id||"",now(),now()+900);const url=new URL("/verify?flow="+encodeURIComponent(id),req.url).toString();return{type:4,data:{flags:EPH,content:"Open the secure page, confirm your Discord account, then authorize Roblox. Global search is optional and off unless you agree.",components:[{type:1,components:[{type:2,style:5,label:"Open verification",url}]}]}}}
async function caseAdd(env,i,action,target,reason,status,until){const u=i.member?.user||i.user,r=await db(env,"INSERT INTO moderation_cases(guild_id,target_id,moderator_id,moderator_name,action,reason,created_at,duration_until,status) VALUES(?,?,?,?,?,?,?,?,?)",i.guild_id,String(target),u.id,u.username||u.global_name||u.id,action,safe(reason,900),now(),until||null,status);return Number(r.meta?.last_row_id||0)}
async function modLog(env,i,id,action,target,reason,status){const s=await server(env,i.guild_id);if(!s?.mod_log_channel_id)return;const u=i.member?.user||i.user;await discord(env,"/channels/"+s.mod_log_channel_id+"/messages",{method:"POST",body:{embeds:[textEmbed("Moderation Case #"+id,"Action: **"+action.toUpperCase()+"** • Status: **"+status+"**",[{name:"Target",value:"<@"+target+"> ("+target+")",inline:true},{name:"Moderator",value:"<@"+u.id+">",inline:true},{name:"Reason",value:safe(reason,900),inline:false},{name:"Date",value:new Date().toISOString(),inline:false}])]}})}
function duration(s){const m=/^(\d{1,4})(s|m|h|d)$/i.exec(String(s||"").trim());if(!m)return null;const a=Number(m[1]),u=m[2].toLowerCase(),n=a*(u==="s"?1:u==="m"?60:u==="h"?3600:86400);return n>=60&&n<=2419200?n:null}
async function moderation(i,env){
 const n=i.data.name,o=i.data.options||[],target=opt(o,"user")||opt(o,"user_id"),reason=safe(opt(o,"reason")||"No reason supplied",900);let until=null;
 try{
  if(!i.guild_id)throw Error("Use this command inside a server.");if(!target||!/^\d{15,22}$/.test(String(target)))throw Error("Valid Discord user ID required.");
  const bit=n==="kick"?P.KICK:(n==="warn"||n==="timeout"?P.MODERATE:P.BAN);if(!perms(i.member,bit))throw Error("You do not have the required moderation permission in this server.");
  if(n==="ban"||n==="hackban")await discord(env,"/guilds/"+i.guild_id+"/bans/"+target,{method:"PUT",reason,body:{delete_message_seconds:0}});
  else if(n==="unban")await discord(env,"/guilds/"+i.guild_id+"/bans/"+target,{method:"DELETE",reason});
  else if(n==="softban"){await discord(env,"/guilds/"+i.guild_id+"/bans/"+target,{method:"PUT",reason,body:{delete_message_seconds:86400}});await discord(env,"/guilds/"+i.guild_id+"/bans/"+target,{method:"DELETE",reason:"Softban: "+reason})}
  else if(n==="kick")await discord(env,"/guilds/"+i.guild_id+"/members/"+target,{method:"DELETE",reason});
  else if(n==="timeout"){const seconds=duration(opt(o,"duration"));if(!seconds)throw Error("Use 10m, 2h or 1d. Maximum is 28 days.");until=new Date(Date.now()+seconds*1000).toISOString();await discord(env,"/guilds/"+i.guild_id+"/members/"+target,{method:"PATCH",reason,body:{communication_disabled_until:until}})}
  const id=await caseAdd(env,i,n,target,reason,"success",until);await modLog(env,i,id,n,target,reason,"success").catch(e=>console.error("mod log",String(e)));await patch(i,"✅ "+n.toUpperCase()+" completed. Case #"+id+" • target <@"+target+">.")
 }catch(e){const id=i.guild_id&&target?await caseAdd(env,i,n,target,reason,"failed",until).catch(()=>0):0;await patch(i,"❌ "+String(e.message||e).slice(0,500)+(id?" Failed action recorded as case #"+id:""))}
}
async function casesCommand(i,env){if(!i.guild_id||!perms(i.member,P.MODERATE))return epher("You need Moderate Members permission in this server.");const target=opt(i.data.options,"user"),rows=target?await many(env,"SELECT * FROM moderation_cases WHERE guild_id=? AND target_id=? ORDER BY case_id DESC LIMIT 10",i.guild_id,target):await many(env,"SELECT * FROM moderation_cases WHERE guild_id=? ORDER BY case_id DESC LIMIT 10",i.guild_id);if(!rows.length)return epher("No moderation cases found.");return{type:4,data:{flags:EPH,embeds:[textEmbed("Moderation cases",rows.map(x=>"**#"+x.case_id+" "+x.action.toUpperCase()+"** — <@"+x.target_id+">\\nBy <@"+x.moderator_id+"> • "+date(x.created_at*1000)+"\\n"+safe(x.reason,180)).join("\\n\\n"))]}}}
async function badgeCommand(i,env){const u=i.member?.user||i.user;if(u.id!==OWNER)return epher("Only the bot owner can manage badges.");const s=sub(i),o=i.data.options?.[0]?.options||[],target=opt(o,"user"),name=safe(opt(o,"badge"),32).trim();if(!target)return epher("Select a user.");if(s==="add"){if(!name||name.toLowerCase()==="developer")return epher("Invalid or reserved badge.");await db(env,"INSERT INTO badges(discord_id,badge,emoji,added_by,created_at) VALUES(?,?,?,?,?) ON CONFLICT(discord_id,badge) DO UPDATE SET emoji=excluded.emoji,added_by=excluded.added_by",target,name,safe(opt(o,"emoji")||"🏷️",80),u.id,now());return epher("Added **"+name+"** to <@"+target+">.")}if(s==="remove"){await db(env,"DELETE FROM badges WHERE discord_id=? AND LOWER(badge)=LOWER(?)",target,name);return epher("Removed **"+name+"** if it existed.")}const b=await getBadges(env,target);return epher(b.length?b.map(x=>x.emoji+" **"+x.badge+"**").join("\\n"):"No badges.")}
async function ticketCommand(i,env,ctx){const s=sub(i),o=i.data.options?.[0]?.options||[];if(!i.guild_id)return epher("Tickets are server-only.");if(s==="panel"){if(!perms(i.member,P.GUILD))return epher("You need Manage Server permission.");const ch=opt(o,"channel")||i.channel_id;await discord(env,"/channels/"+ch+"/messages",{method:"POST",body:{embeds:[textEmbed("Support Center","Choose a category to open a private ticket. Only you, configured staff and the bot can view it.")],components:menu("ticket:open",TICKET,"Choose ticket category")}});return epher("Ticket panel posted in <#"+ch+">.")}if(["close","claim","add","remove"].includes(s)){ctx.waitUntil(ticketAction(i,env,s,o));return{type:5,data:{flags:EPH}}}return epher("Unknown ticket command.")}
async function createTicket(i,env){
 const u=i.member?.user||i.user,category=i.data.values?.[0]||"general";
 try{
  const s=await server(env,i.guild_id);if(!s)throw Error("Configure this server in the owner dashboard first.");const bot=await discord(env,"/users/@me");
  const common="117760",botPerm="125968";
  const overwrites=[{id:i.guild_id,type:0,deny:"1024",allow:"0"},{id:u.id,type:1,allow:common,deny:"0"},{id:bot.id,type:1,allow:botPerm,deny:"0"},...parseRoles(s.staff_role_ids).map(id=>({id,type:0,allow:common,deny:"0"}))];
  const name=("ticket-"+String(u.username||"member").toLowerCase().replace(/[^a-z0-9-]/g,"").slice(0,18)+"-"+u.id.slice(-4)).slice(0,90),body={name,type:0,permission_overwrites:overwrites};if(s.ticket_category_id)body.parent_id=s.ticket_category_id;
  const ch=await discord(env,"/guilds/"+i.guild_id+"/channels",{method:"POST",body}),id=token(8);
  await db(env,"INSERT INTO tickets(ticket_id,guild_id,channel_id,opener_id,category,status,created_at) VALUES(?,?,?,?,?,'open',?)",id,i.guild_id,ch.id,u.id,category,now());
  await discord(env,"/channels/"+ch.id+"/messages",{method:"POST",body:{embeds:[textEmbed("Ticket opened","Hello <@"+u.id+">. A staff member will assist you.",[{name:"Category",value:TICKET.find(x=>x[0]===category)?.[1]||category,inline:true},{name:"Ticket ID",value:id,inline:true}])],components:[{type:1,components:[{type:2,style:1,label:"Claim",custom_id:"ticket:claim"},{type:2,style:4,label:"Close",custom_id:"ticket:close"}]}]}});
  await patch(i,"✅ Private ticket created: <#"+ch.id+">.")
 }catch(e){await patch(i,"❌ Ticket creation failed: "+String(e.message||e).slice(0,500))}
}
function isStaff(i,s){if(perms(i.member,P.CHANNELS)||perms(i.member,P.ADMIN)||perms(i.member,P.GUILD))return true;return parseRoles(s?.staff_role_ids).some(x=>(i.member?.roles||[]).includes(x))}
async function ticketAction(i,env,action,opts){const ch=i.channel_id,u=i.member?.user||i.user;try{
 const t=await one(env,"SELECT * FROM tickets WHERE channel_id=? AND status='open'",ch);if(!t)throw Error("This is not an open ticket.");const s=await server(env,t.guild_id),staff=isStaff(i,s);
 if(action==="close"){if(u.id!==t.opener_id&&!staff)throw Error("Only the ticket opener or staff can close.");await db(env,"UPDATE tickets SET status='closed',closed_at=? WHERE channel_id=?",now(),ch);await discord(env,"/channels/"+ch+"/permissions/"+t.opener_id,{method:"PUT",body:{type:1,allow:"1024",deny:"2048"}});const c=await discord(env,"/channels/"+ch);await discord(env,"/channels/"+ch,{method:"PATCH",body:{name:("closed-"+c.name).slice(0,95)}});await discord(env,"/channels/"+ch+"/messages",{method:"POST",body:{embeds:[textEmbed("Ticket closed","Closed by <@"+u.id+"> • "+new Date().toISOString())]}});await patch(i,"Ticket closed.");return}
 if(!staff)throw Error("Only configured staff or Manage Channels members can do this.");
 if(action==="claim"){await db(env,"UPDATE tickets SET claimed_by=? WHERE channel_id=?",u.id,ch);await discord(env,"/channels/"+ch+"/messages",{method:"POST",body:{content:"Ticket claimed by <@"+u.id+">."}});await patch(i,"Ticket claimed.");return}
 const target=opt(opts,"user");if(!target)throw Error("Select a user.");
 if(action==="add"){await discord(env,"/channels/"+ch+"/permissions/"+target,{method:"PUT",body:{type:1,allow:"117760",deny:"0"}});await discord(env,"/channels/"+ch+"/messages",{method:"POST",body:{content:"Added <@"+target+"> to this ticket."}})}
 else{await discord(env,"/channels/"+ch+"/permissions/"+target,{method:"DELETE"});await discord(env,"/channels/"+ch+"/messages",{method:"POST",body:{content:"Removed <@"+target+"> from this ticket."}})}
 await patch(i,"Ticket updated.")
 }catch(e){await patch(i,"❌ "+String(e.message||e).slice(0,500))}}
function flatten(rows,out={}){for(const row of rows||[])for(const c of row.components||[]){if(c.type===4)out[c.custom_id]=c.value||"";if(c.type===19)out[c.custom_id]=c.values||[]}return out}
async function supportSubmit(i,env){
 try{
  const ch=await setting(env,"support_channel_id"),guild=await setting(env,"support_guild_id");if(!ch||!guild)throw Error("The owner has not configured the central support inbox.");
  const u=i.member?.user||i.user,catId=i.data.custom_id.split(":").slice(2).join(":"),cat=SUPPORT.find(x=>x[0]===catId)?.[1]||"Other",v=flatten(i.data.components||[]),subject=safe(v.subject,90),message=safe(v.message,1800),resolved=i.data.resolved?.attachments||{},ids=Array.isArray(v.files)?v.files:[];
  const form=new FormData(),attachments=[];let total=0;
  for(const id of ids.slice(0,3)){const f=Array.isArray(resolved)?resolved.find(x=>String(x.id)===String(id)):resolved[id];if(!f?.url||!(f.content_type||"").startsWith("image/"))continue;const r=await fetch(f.url);if(!r.ok)continue;const bytes=await r.arrayBuffer();if(bytes.byteLength>8*1024*1024||total+bytes.byteLength>20*1024*1024)continue;total+=bytes.byteLength;const filename=(f.filename||("image-"+id)).replace(/[^a-zA-Z0-9._-]/g,"_").slice(0,100),n=attachments.length;attachments.push({id:String(n),filename});form.append("files["+n+"]",new Blob([bytes],{type:f.content_type}),filename)}
  const code=token(6).toUpperCase(),payload={content:"**Support Request "+code+"**\\n**Name:** "+safe(u.global_name||u.username,80)+"\\n**Discord:** <@"+u.id+"> ("+u.id+")\\n**Category:** "+cat+"\\n**Subject:** "+subject+"\\n\\n"+message,allowed_mentions:{parse:[]},attachments,embeds:[textEmbed("Support Request "+code,"Forwarded from the private support form.",[{name:"Category",value:cat,inline:true},{name:"Requester",value:safe(u.global_name||u.username,80),inline:true},{name:"Submitted",value:new Date().toISOString(),inline:true}])]};
  form.append("payload_json",JSON.stringify(payload));const sent=await discord(env,"/channels/"+ch+"/messages",{method:"POST",body:form});let thread="";
  try{const t=await discord(env,"/channels/"+ch+"/messages/"+sent.id+"/threads",{method:"POST",body:{name:("support-"+code+"-"+subject).replace(/[^a-zA-Z0-9 -]/g,"").slice(0,95),auto_archive_duration:1440}});thread=t.id||""}catch(e){console.error("support thread",String(e))}
  await db(env,"INSERT INTO support_tickets(ticket_code,source_user_id,source_username,category,subject,message,attachments_json,support_channel_id,support_thread_id,created_at,status) VALUES(?,?,?,?,?,?,?,?,?,?, 'open')",code,u.id,u.global_name||u.username||"",cat,subject,message,JSON.stringify(attachments),ch,thread,now());
  await patch(i,"✅ Support request **"+code+"** forwarded to the support team.")
 }catch(e){console.error("support submit",String(e));await patch(i,"❌ Could not forward support request: "+String(e.message||e).slice(0,450))}
}
async function component(i,env,ctx){
 const id=i.data.custom_id||"";
 if(id==="support:category"){const selected=SUPPORT.find(x=>x[0]===(i.data.values||[])[0])||SUPPORT[4];return{type:9,data:{custom_id:"support:submit:"+selected[0],title:"Support request",components:[
 {type:18,label:"Subject",component:{type:4,custom_id:"subject",style:1,min_length:3,max_length:90,required:true,placeholder:"Briefly describe the issue"}},
 {type:18,label:"Message",description:"Include the details support needs.",component:{type:4,custom_id:"message",style:2,min_length:10,max_length:1800,required:true,placeholder:"Write your message..."}},
 {type:18,label:"Images (optional)",description:"Attach up to three screenshots.",component:{type:19,custom_id:"files",min_values:0,max_values:3,required:false,file_types:["image"]}}
 ]}}}
 if(id==="commands:category"){const x=GROUPS[(i.data.values||[])[0]];return x?{type:4,data:{flags:EPH,embeds:[textEmbed(x[0]+" commands",x.slice(1).map(v=>"• "+v).join("\\n"))]}}:epher("Unknown category.")}
 if(id==="ticket:open"){ctx.waitUntil(createTicket(i,env));return{type:5,data:{flags:EPH}}}
 if(id==="ticket:claim"||id==="ticket:close"){ctx.waitUntil(ticketAction(i,env,id.split(":")[1],[]));return{type:5,data:{flags:EPH}}}
 return epher("Unknown interaction.")
}
async function modal(i,env,ctx){if((i.data.custom_id||"").startsWith("support:submit:")){ctx.waitUntil(supportSubmit(i,env));return{type:5,data:{flags:EPH}}}return epher("Unknown form.")}
async function command(i,env,ctx,req){
 const n=i.data.name;
 if(n==="verify")return verifyCommand(i,req,env);
 if(n==="search")return searchCommand(i,env);
 if(n==="profile")return profileCommand(i,env);
 if(n==="support")return epher("Choose a support category. The next private form accepts a message and screenshots.",null,menu("support:category",SUPPORT,"Choose support category"));
 if(n==="command")return epher("Choose a category to see commands.",null,menu("commands:category",[["general","General","Profile and verification"],["search","Search","Global search"],["support","Support","Private support"],["tickets","Tickets","Server tickets"],["moderation","Moderation","Server moderation"],["developer","Developer","Owner badges"]],"Choose command category"));
 if(n==="privacy"){const u=i.member?.user||i.user,r=await one(env,"SELECT discord_id FROM users WHERE discord_id=?",u.id);if(!r)return epher("Link your Roblox account first.");const yes=Boolean(opt(i.data.options,"searchable"));await db(env,"UPDATE users SET search_opt_in=?,updated_at=? WHERE discord_id=?",yes?1:0,now(),u.id);return epher(yes?"Your profile is now searchable globally.":"Your profile is now private from global search.")}
 if(n==="unlink"){const u=i.member?.user||i.user,r=await one(env,"SELECT discord_id FROM users WHERE discord_id=?",u.id);if(!r)return epher("No linked Roblox account.");await db(env,"UPDATE users SET roblox_user_id=NULL,roblox_username=NULL,roblox_display_name=NULL,roblox_created_at=NULL,roblox_profile_url=NULL,roblox_avatar_url=NULL,search_opt_in=0,updated_at=? WHERE discord_id=?",now(),u.id);return epher("Your Roblox link was removed and search disabled.")}
 if(n==="ticket")return ticketCommand(i,env,ctx);
 if(n==="cases")return casesCommand(i,env);
 if(n==="badge")return badgeCommand(i,env);
 if(["ban","unban","hackban","softban","kick","timeout","warn"].includes(n)){const bit=n==="kick"?P.KICK:(n==="timeout"||n==="warn"?P.MODERATE:P.BAN);if(!i.guild_id||!perms(i.member,bit))return epher("You do not have the required moderation permission in this server.");ctx.waitUntil(moderation(i,env));return{type:5,data:{flags:EPH}}}
 return epher("Unknown command. Use /command.")
}
async function interactions(req,env,ctx){const body=await req.text();if(!await sigOk(req.headers.get("X-Signature-Timestamp"),body,req.headers.get("X-Signature-Ed25519"),env.DISCORD_PUBLIC_KEY))return new Response("Invalid signature",{status:401});const i=JSON.parse(body);if(i.type===1)return j({type:1});const r=i.type===2?await command(i,env,ctx,req):i.type===3?await component(i,env,ctx):i.type===5?await modal(i,env,ctx):epher("Unsupported interaction.");return j(r)}
async function authState(env,kind,flow,verifier="",searchable=false){const state=token(24);await db(env,"INSERT INTO auth_states(state,kind,flow_id,code_verifier,searchable,created_at,expires_at) VALUES(?,?,?,?,?,?,?)",state,kind,flow||"",verifier,searchable?1:0,now(),now()+600);return state}
async function session(req,env){const v=cookie(req,"community_session");if(!v)return null;const s=await one(env,"SELECT * FROM dashboard_sessions WHERE session_hash=? AND expires_at>?",await sha(v),now());return s?.discord_id===OWNER?s:null}
function discordOauth(env,origin,state){const u=new URL("https://discord.com/oauth2/authorize");u.searchParams.set("client_id",env.DISCORD_CLIENT_ID||env.DISCORD_APPLICATION_ID);u.searchParams.set("redirect_uri",origin+"/auth/discord/callback");u.searchParams.set("response_type","code");u.searchParams.set("scope","identify");u.searchParams.set("state",state);return u.toString()}
async function exchangeDiscord(env,code,origin){const f=new URLSearchParams({client_id:env.DISCORD_CLIENT_ID||env.DISCORD_APPLICATION_ID,client_secret:env.DISCORD_CLIENT_SECRET,grant_type:"authorization_code",code,redirect_uri:origin+"/auth/discord/callback"});const r=await fetch("https://discord.com/api/v10/oauth2/token",{method:"POST",headers:{"content-type":"application/x-www-form-urlencoded"},body:f});if(!r.ok)throw Error("Discord OAuth token exchange failed "+r.status);return r.json()}
async function pkce(){const verifier=token(48),d=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(verifier));return{verifier,challenge:b64(new Uint8Array(d))}}
async function exchangeRoblox(env,code,origin,verifier){const f=new URLSearchParams({client_id:env.ROBLOX_CLIENT_ID,client_secret:env.ROBLOX_CLIENT_SECRET,grant_type:"authorization_code",code,redirect_uri:origin+"/auth/roblox/callback",code_verifier:verifier});const r=await fetch("https://apis.roblox.com/oauth/v1/token",{method:"POST",headers:{"content-type":"application/x-www-form-urlencoded"},body:f});if(!r.ok)throw Error("Roblox OAuth token exchange failed "+r.status);return r.json()}
function page(title,body,action=""){return h("<!doctype html><html><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>"+esc(title)+"</title><style>body{margin:0;background:#080d19;color:#e8eef8;font:15px system-ui;display:grid;min-height:100vh;place-items:center}.card{max-width:560px;margin:20px;padding:28px;background:#101827;border:1px solid #253248;border-radius:14px;line-height:1.65}.muted{color:#94a3b8}button,.btn{display:inline-block;background:#2563eb;color:white;border:0;border-radius:8px;padding:12px 17px;font-weight:700;text-decoration:none;cursor:pointer}</style></head><body><main class='card'><h1>"+esc(title)+"</h1>"+body+action+"</main></body></html>")}
async function dashboardPage(env){
 const counts={users:(await one(env,"SELECT COUNT(*) n FROM users WHERE roblox_user_id IS NOT NULL"))?.n||0,support:(await one(env,"SELECT COUNT(*) n FROM support_tickets WHERE status='open'"))?.n||0,tickets:(await one(env,"SELECT COUNT(*) n FROM tickets WHERE status='open'"))?.n||0,cases:(await one(env,"SELECT COUNT(*) n FROM moderation_cases"))?.n||0};
 const sup=await many(env,"SELECT ticket_code,source_username,category,subject,created_at,status FROM support_tickets ORDER BY created_at DESC LIMIT 10"),cases=await many(env,"SELECT case_id,guild_id,action,target_id,moderator_name,reason,created_at,status FROM moderation_cases ORDER BY created_at DESC LIMIT 10");
 const sc=await setting(env,"support_channel_id"),sg=await setting(env,"support_guild_id"),rows=(arr,keys)=>"<div style='overflow:auto'><table><tr>"+keys.map(x=>"<th>"+esc(x)+"</th>").join("")+"</tr>"+arr.map(r=>"<tr>"+keys.map(k=>"<td>"+esc(r[k])+"</td>").join("")+"</tr>").join("")+"</table></div>";
 const css="body{margin:0;background:#080d19;color:#e8eef8;font:14px system-ui}.wrap{max-width:1100px;margin:auto;padding:28px 18px}header,.stats{display:flex;gap:12px;flex-wrap:wrap;justify-content:space-between}.brand{font-size:22px;font-weight:800}h1{font-size:27px}h2{font-size:17px}.muted{color:#94a3b8}.stats{margin:18px 0}.stat,.panel{background:#101827;border:1px solid #253248;border-radius:12px;padding:16px;flex:1;min-width:200px}.stat b{font-size:24px;display:block}label{display:block;font-size:12px;margin:10px 0 5px}input{width:100%;box-sizing:border-box;background:#080f1c;border:1px solid #334155;border-radius:7px;padding:10px;color:#e8eef8}button,a{display:inline-block;margin-top:12px;background:#2563eb;color:white;border:0;border-radius:7px;padding:10px 13px;text-decoration:none;font-weight:700;cursor:pointer}.panel{margin-bottom:14px}table{border-collapse:collapse;width:100%;font-size:12px}td,th{text-align:left;padding:8px;border-bottom:1px solid #253248;vertical-align:top}th{color:#94a3b8}.grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}@media(max-width:760px){.grid{grid-template-columns:1fr}}";
 let out="<!doctype html><html><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>Community Control</title><style>"+css+"</style></head><body><main class='wrap'><header><div class='brand'>COMMUNITY CONTROL</div><form method='post' action='/dashboard/logout'><button>Log out</button></form></header><h1>Control panel</h1><p class='muted'>Owner-only · Support inbox, server tickets, moderation logs and badges.</p><div class='stats'>";
 for(const [label,value] of [["Linked profiles",counts.users],["Open support",counts.support],["Open tickets",counts.tickets],["Moderation cases",counts.cases]])out+="<div class='stat'><span class='muted'>"+label+"</span><b>"+value+"</b></div>";
 out+="</div><div class='panel'><h2>Global support inbox</h2><form method='post' action='/dashboard/support'><label>Support server ID</label><input name='guild_id' value='"+esc(sg)+"'><label>Private support channel ID</label><input name='channel_id' value='"+esc(sc)+"'><button>Save support inbox</button></form></div><div class='grid'><section class='panel'><h2>Per-server configuration</h2><form method='post' action='/dashboard/server'><label>Guild ID</label><input name='guild_id' required><label>Ticket category channel ID</label><input name='ticket_category_id'><label>Staff role IDs (comma-separated)</label><input name='staff_roles'><label>Moderation log channel ID</label><input name='mod_log_channel_id'><label>Ticket log channel ID</label><input name='ticket_log_channel_id'><label>Discord verified role ID</label><input name='verify_role_id'><label>Roblox verified role ID</label><input name='roblox_role_id'><button>Save server settings</button></form></section><section class='panel'><h2>Register slash commands</h2><p class='muted'>Register application commands after Discord secrets are configured.</p><form method='post' action='/dashboard/register'><button>Register commands</button></form><h2>Manual profile badges</h2><form method='post' action='/dashboard/badge'><label>Action: add or remove</label><input name='action' value='add'><label>Discord user ID</label><input name='discord_id' required><label>Badge name</label><input name='badge' placeholder='Supporter' required><label>Emoji</label><input name='emoji' placeholder='⭐ or <:name:id>'><button>Apply badge</button></form><p class='muted'>Developer badge is automatic for the bot owner.</p></section></div><section class='panel'><h2>Recent support requests</h2>"+(sup.length?rows(sup,["ticket_code","source_username","category","subject","created_at","status"]):"<p class='muted'>No requests yet.</p>")+"</section><section class='panel'><h2>Recent moderation cases</h2>"+(cases.length?rows(cases,["case_id","guild_id","action","target_id","moderator_name","reason","created_at","status"]):"<p class='muted'>No cases yet.</p>")+"</section><p class='muted'>Never put tokens or OAuth secrets in GitHub. Configure Worker secrets in Cloudflare settings.</p></main></body></html>";
 return h(out)
}
async function dashboardPost(req,env,path){
 const origin=req.headers.get("origin");if(origin&&origin!==new URL(req.url).origin)return page("Blocked","Origin check failed.");const f=await req.formData();
 if(path==="/dashboard/support"){await saveSetting(env,"support_guild_id",String(f.get("guild_id")||""));await saveSetting(env,"support_channel_id",String(f.get("channel_id")||""))}
 else if(path==="/dashboard/server"){
  const g=String(f.get("guild_id")||"");if(!/^\d{15,22}$/.test(g))return page("Invalid server ID","Please provide a valid Discord server ID.");
  const rr=String(f.get("staff_roles")||"").split(",").map(x=>x.trim()).filter(x=>/^\d{15,22}$/.test(x));
  await db(env,"INSERT INTO server_settings(guild_id,ticket_category_id,staff_role_ids,mod_log_channel_id,ticket_log_channel_id,verify_role_id,roblox_role_id,updated_at) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(guild_id) DO UPDATE SET ticket_category_id=excluded.ticket_category_id,staff_role_ids=excluded.staff_role_ids,mod_log_channel_id=excluded.mod_log_channel_id,ticket_log_channel_id=excluded.ticket_log_channel_id,verify_role_id=excluded.verify_role_id,roblox_role_id=excluded.roblox_role_id,updated_at=excluded.updated_at",g,String(f.get("ticket_category_id")||""),JSON.stringify(rr),String(f.get("mod_log_channel_id")||""),String(f.get("ticket_log_channel_id")||""),String(f.get("verify_role_id")||""),String(f.get("roblox_role_id")||""),now())
 }else if(path==="/dashboard/register")await register(env);
 else if(path==="/dashboard/badge"){
  const id=String(f.get("discord_id")||""),name=safe(f.get("badge"),32).trim(),action=String(f.get("action")||"add");if(!/^\d{15,22}$/.test(id)||!name||name.toLowerCase()==="developer")return page("Invalid badge","Check the Discord ID and badge name.");
  if(action==="remove")await db(env,"DELETE FROM badges WHERE discord_id=? AND LOWER(badge)=LOWER(?)",id,name);
  else await db(env,"INSERT INTO badges(discord_id,badge,emoji,added_by,created_at) VALUES(?,?,?,?,?) ON CONFLICT(discord_id,badge) DO UPDATE SET emoji=excluded.emoji,added_by=excluded.added_by",id,name,safe(f.get("emoji")||"🏷️",80),OWNER,now())
 }
 return go("/dashboard")
}
async function dashboardLogin(req,env){if(!env.DISCORD_CLIENT_SECRET||!(env.DISCORD_CLIENT_ID||env.DISCORD_APPLICATION_ID))return page("Setup needed","Discord OAuth variables are not configured.");const state=await authState(env,"dashboard","");return go(discordOauth(env,new URL(req.url).origin,state))}
async function discordCallback(req,env){
 const u=new URL(req.url),state=u.searchParams.get("state")||"",code=u.searchParams.get("code")||"",a=await one(env,"SELECT * FROM auth_states WHERE state=? AND expires_at>?",state,now());if(!a)return page("Expired","This authorization expired. Start again.");await db(env,"DELETE FROM auth_states WHERE state=?",state);if(!code)return page("Cancelled","Authorization was cancelled.");
 try{
  const t=await exchangeDiscord(env,code,u.origin),r=await fetch(API+"/users/@me",{headers:{authorization:"Bearer "+t.access_token}});if(!r.ok)throw Error("Discord identity unavailable");const user=await r.json();
  if(a.kind==="dashboard"){if(user.id!==OWNER)return page("Access denied","The dashboard is owner-only.");const sid=token(32);await db(env,"INSERT INTO dashboard_sessions(session_hash,discord_id,created_at,expires_at) VALUES(?,?,?,?)",await sha(sid),user.id,now(),now()+43200);return go("/dashboard",{"set-cookie":"community_session="+encodeURIComponent(sid)+"; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=43200"})}
  if(a.kind!=="verify_discord")return page("Invalid flow","Invalid authorization flow.");const flow=await one(env,"SELECT * FROM verify_flows WHERE flow_id=? AND expires_at>?",a.flow_id,now());if(!flow||flow.discord_id!==user.id)return page("Account mismatch","Use the Discord account that started /verify.");
  await db(env,"UPDATE verify_flows SET stage='discord_ok',discord_username=?,discord_global_name=?,discord_avatar=? WHERE flow_id=?",user.username||"",user.global_name||"",user.avatar||"",a.flow_id);
  const s=await server(env,flow.guild_id);if(s?.verify_role_id)await discord(env,"/guilds/"+flow.guild_id+"/members/"+user.id+"/roles/"+s.verify_role_id,{method:"PUT"}).catch(e=>console.error("verify role",String(e)));return go("/verify/roblox?flow="+encodeURIComponent(a.flow_id))
 }catch(e){console.error("Discord callback",String(e));return page("Verification failed","Discord authorization failed. Try /verify again.")}
}
async function startDiscord(req,env){const f=await req.formData(),id=String(f.get("flow")||""),flow=await one(env,"SELECT * FROM verify_flows WHERE flow_id=? AND expires_at>?",id,now());if(!flow)return page("Expired","Run /verify again.");if(!env.DISCORD_CLIENT_SECRET)return page("Setup needed","Discord OAuth is not configured.");const state=await authState(env,"verify_discord",id);return go(discordOauth(env,new URL(req.url).origin,state))}
async function startRoblox(req,env){
 const f=await req.formData(),id=String(f.get("flow")||""),flow=await one(env,"SELECT * FROM verify_flows WHERE flow_id=? AND stage='discord_ok' AND expires_at>?",id,now());if(!flow)return page("Expired","Run /verify again.");if(!env.ROBLOX_CLIENT_ID||!env.ROBLOX_CLIENT_SECRET)return page("Setup needed","Roblox OAuth is not configured.");
 const consent=f.get("searchable")==="1",p=await pkce(),state=await authState(env,"verify_roblox",id,p.verifier,consent),u=new URL("https://apis.roblox.com/oauth/v1/authorize");
 u.searchParams.set("client_id",env.ROBLOX_CLIENT_ID);u.searchParams.set("redirect_uri",new URL("/auth/roblox/callback",req.url).toString());u.searchParams.set("response_type","code");u.searchParams.set("scope","openid profile");u.searchParams.set("state",state);u.searchParams.set("code_challenge",p.challenge);u.searchParams.set("code_challenge_method","S256");return go(u.toString())
}
async function robloxCallback(req,env){
 const u=new URL(req.url),state=u.searchParams.get("state")||"",code=u.searchParams.get("code")||"",a=await one(env,"SELECT * FROM auth_states WHERE state=? AND kind='verify_roblox' AND expires_at>?",state,now());if(!a)return page("Expired","Run /verify again.");await db(env,"DELETE FROM auth_states WHERE state=?",state);if(!code)return page("Cancelled","Roblox authorization was cancelled.");
 try{
  const t=await exchangeRoblox(env,code,u.origin,a.code_verifier),r=await fetch("https://apis.roblox.com/oauth/v1/userinfo",{headers:{authorization:"Bearer "+t.access_token}});if(!r.ok)throw Error("Roblox profile unavailable");const rb=await r.json(),flow=await one(env,"SELECT * FROM verify_flows WHERE flow_id=? AND expires_at>?",a.flow_id,now());if(!flow)return page("Expired","Run /verify again.");
  const id=String(rb.sub||"");if(!/^\d+$/.test(id))throw Error("Roblox user ID missing");const linked=await one(env,"SELECT discord_id FROM users WHERE roblox_user_id=?",id);if(linked&&linked.discord_id!==flow.discord_id)return page("Already linked","This Roblox account is linked to another Discord account.");
  const prior=await one(env,"SELECT roblox_user_id FROM users WHERE discord_id=?",flow.discord_id);if(prior?.roblox_user_id&&prior.roblox_user_id!==id)return page("Already linked","Use /unlink before connecting another Roblox account.");
  const username=rb.preferred_username||rb.nickname||rb.name||"",display=rb.name||rb.nickname||username,createdAt=rb.created_at?(Number(rb.created_at)>1e12?new Date(Number(rb.created_at)).toISOString():new Date(Number(rb.created_at)*1000).toISOString()):null;
  const avatar=flow.discord_avatar?"https://cdn.discordapp.com/avatars/"+flow.discord_id+"/"+flow.discord_avatar+".png?size=128":null,profile=rb.profile||"https://www.roblox.com/users/"+id+"/profile";
  await db(env,"INSERT INTO users(discord_id,discord_username,discord_global_name,discord_avatar_url,roblox_user_id,roblox_username,roblox_display_name,roblox_created_at,roblox_profile_url,roblox_avatar_url,search_opt_in,linked_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(discord_id) DO UPDATE SET discord_username=excluded.discord_username,discord_global_name=excluded.discord_global_name,discord_avatar_url=excluded.discord_avatar_url,roblox_user_id=excluded.roblox_user_id,roblox_username=excluded.roblox_username,roblox_display_name=excluded.roblox_display_name,roblox_created_at=excluded.roblox_created_at,roblox_profile_url=excluded.roblox_profile_url,roblox_avatar_url=excluded.roblox_avatar_url,search_opt_in=excluded.search_opt_in,linked_at=excluded.linked_at,updated_at=excluded.updated_at",flow.discord_id,flow.discord_username||"",flow.discord_global_name||"",avatar,id,username,display,createdAt,profile,rb.picture||null,a.searchable?1:0,now(),now());
  const s=await server(env,flow.guild_id);if(s?.roblox_role_id)await discord(env,"/guilds/"+flow.guild_id+"/members/"+flow.discord_id+"/roles/"+s.roblox_role_id,{method:"PUT"}).catch(e=>console.error("Roblox role",String(e)));await db(env,"DELETE FROM verify_flows WHERE flow_id=?",a.flow_id);return page("Verification complete","Your Discord and Roblox accounts are linked. Global search: "+(a.searchable?"enabled":"private")+". Change this with /privacy.")
 }catch(e){console.error("Roblox callback",String(e));return page("Verification failed","Roblox authorization failed. Run /verify again.")}
}
function verifyPage(id){return page("Link Discord + Roblox","<p class='muted'>Confirm the Discord account that started /verify, then authorize Roblox using its official page. We never ask for passwords, codes or cookies.</p>","<form method='post' action='/oauth/discord/start'><input type='hidden' name='flow' value='"+esc(id)+"'><button>Continue with Discord</button></form>")}
function robloxPage(id){return page("Connect Roblox","<p class='muted'>Roblox will show its official authorization screen. Only OpenID and basic profile fields are requested. Country, private presence and play history are not collected.</p>","<form method='post' action='/oauth/roblox/start'><input type='hidden' name='flow' value='"+esc(id)+"'><label style='display:block;margin:20px 0'><input type='checkbox' name='searchable' value='1'> I agree that my linked usernames, display names, public profile link, avatar and account creation dates may appear in global /search. I can opt out with /privacy.</label><button>Authorize Roblox</button></form>")}
async function fetchHandler(req,env,ctx){
 const u=new URL(req.url),p=u.pathname;
 if(p==="/health")return j({name:"Community Control Bot",status:"online",database:Boolean(env.DB),interactions:"/discord/interactions",dashboard:"/dashboard"});
 if(p==="/discord/interactions"&&req.method==="POST"){if(!env.DISCORD_PUBLIC_KEY)return new Response("DISCORD_PUBLIC_KEY is missing",{status:503});return interactions(req,env,ctx)}
 if(p==="/verify"&&req.method==="GET"){const id=u.searchParams.get("flow")||"",r=await one(env,"SELECT flow_id FROM verify_flows WHERE flow_id=? AND expires_at>?",id,now());return r?h(verifyPage(id)):page("Expired","Run /verify again.")}
 if(p==="/oauth/discord/start"&&req.method==="POST")return startDiscord(req,env);
 if(p==="/auth/discord/callback"&&req.method==="GET")return discordCallback(req,env);
 if(p==="/verify/roblox"&&req.method==="GET"){const id=u.searchParams.get("flow")||"",r=await one(env,"SELECT flow_id FROM verify_flows WHERE flow_id=? AND stage='discord_ok' AND expires_at>?",id,now());return r?h(robloxPage(id)):page("Expired","Run /verify again.")}
 if(p==="/oauth/roblox/start"&&req.method==="POST")return startRoblox(req,env);
 if(p==="/auth/roblox/callback"&&req.method==="GET")return robloxCallback(req,env);
 if(p==="/dashboard/login"&&req.method==="GET"){if(!env.DISCORD_CLIENT_SECRET||!(env.DISCORD_CLIENT_ID||env.DISCORD_APPLICATION_ID))return page("Setup needed","Discord OAuth variables are not configured.");const state=await authState(env,"dashboard","");return go(discordOauth(env,u.origin,state))}
 if(p==="/dashboard/logout"&&req.method==="POST"){const c=cookie(req,"community_session");if(c)await db(env,"DELETE FROM dashboard_sessions WHERE session_hash=?",await sha(c));return go("/dashboard",{"set-cookie":"community_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0"})}
 if(p.startsWith("/dashboard/")&&p!=="/dashboard/login"&&req.method==="POST"){if(!await session(req,env))return page("Unauthorized","Sign in first.", "",401);return dashboardPost(req,env,p)}
 if(p==="/dashboard"&&req.method==="GET"){if(!await session(req,env))return page("Community Control","<p class='muted'>Owner-only dashboard. Sign in with the bot owner Discord account.</p>","<a class='btn' href='/dashboard/login'>Continue with Discord</a>");return dashboardPage(env)}
 return j({error:"Not found"},404)
}
function cookie(req,name){const x=(req.headers.get("cookie")||"").split(";").map(s=>s.trim()).find(s=>s.startsWith(name+"="));return x?decodeURIComponent(x.slice(name.length+1)):""}
export default{async fetch(req,env,ctx){try{return await fetchHandler(req,env,ctx)}catch(e){console.error("Worker error",String(e&&e.stack||e));return j({error:"Internal error",detail:String(e&&e.message||e).slice(0,200)},500)}}};