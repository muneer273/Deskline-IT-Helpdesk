import assert from 'node:assert/strict';
const base=process.env.API_URL??'http://127.0.0.1:5090/api';
let passed=0;
async function call(path,status,{method='GET',token,body}={}){
  const r=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});
  const text=await r.text();assert.equal(r.status,status,`${method} ${path}: ${text}`);passed++;
  try{return JSON.parse(text)}catch{return text}
}
const login=async (role)=>call('/auth/login',200,{method:'POST',body:{email:role+'@deskline.test',password:'DesklineDemo123!'}});
await call('/health',200);
await call('/tickets',401);
const admin=await login('admin'),agent=await login('agent'),requester=await login('user');
const other=await call('/auth/register',200,{method:'POST',body:{name:'Test requester',email:`smoke-${Date.now()}@example.test`,password:'SmokeTest12345!'}});
assert.equal(other.user.role,'Requester');
const req={token:requester.token},staff={token:agent.token},adm={token:admin.token};
assert.equal((await call('/me',200,req)).role,'Requester');
await call('/users',403,req);
await call('/users',200,adm);
await call('/auth/login',401,{method:'POST',body:{email:'user@deskline.test',password:'wrong'}});
await call('/tickets',400,{...req,method:'POST',body:{title:'x',description:'x',category:'Other',priority:'Low'}});
const t=await call('/tickets',201,{...req,method:'POST',body:{title:'API smoke test '+Date.now(),description:'This is a test ticket created by the automated integration test.',category:'Network',priority:'High'}});
assert.equal(t.requesterId,requester.user.id);
await call('/tickets/'+t.id,404,{token:other.token});
await call('/tickets/'+t.id,200,staff);
await call('/tickets/'+t.id,403,{...req,method:'PATCH',body:{status:'Resolved',priority:'High',assigneeId:null}});
const resolved=await call('/tickets/'+t.id,200,{...staff,method:'PATCH',body:{status:'Resolved',priority:'Urgent',assigneeId:agent.user.id}});
assert.equal(resolved.status,'Resolved');assert.ok(resolved.resolvedAt);assert.equal(resolved.assigneeId,agent.user.id);
await call('/tickets/'+t.id+'/comments',200,{...req,method:'POST',body:{body:'Thank you for fixing the issue.'}});
const detail=await call('/tickets/'+t.id,200,req);assert.equal(detail.comments.length,2);assert.ok(detail.comments[0].system);
const list=await call('/tickets?status=Resolved&search=API%20smoke%20test',200,req);assert.ok(list.some(x=>x.id===t.id));
await call('/users/'+other.user.id+'/role',403,{...req,method:'PATCH',body:{role:'Admin'}});
await call('/users/'+other.user.id+'/role',200,{...adm,method:'PATCH',body:{role:'Agent'}});
await call('/me',401,{token:other.token});
console.log(`PASS: ${passed} API assertions (authentication, validation, authorization, workflow, comments, role changes).`);
