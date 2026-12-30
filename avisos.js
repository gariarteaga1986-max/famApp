let C=null,E=0;

const u=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const s=x=>u(new TextEncoder().encode(x));
async function T(env){
  if(C&&Date.now()<E)return C;
  const a=JSON.parse(env.FIREBASE_KEY);
  a.client_email=a.client_email||Object.values(a).find(x=>String(x).includes('@'));a.private_key=a.private_key||Object.values(a).find(x=>String(x).includes('PRIVATE KEY'));a.project_id=a.project_id||'famapp-ebd34';
  a.private_key=a.private_key||Object.values(a).find(x=>String(x).includes('-----'));
  const n=Math.floor(Date.now()/1000);
  const h=s(JSON.stringify({alg:'RS256',typ:'JWT'}));
  const c=s(JSON.stringify({iss:a.client_email,scope:'https://www.googleapis.com/auth/firebase.messaging',aud:'https://oauth2.googleapis.com/token',iat:n,exp:n+3600}));
  const p=a.private_key.replace(/-----[^-]+-----/g,'').replace(/\s/g,'');
  const d=Uint8Array.from(atob(p),x=>x.charCodeAt(0));
  const k=await crypto.subtle.importKey('pkcs8',d,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['sign']);
  const g=await crypto.subtle.sign('RSASSA-PKCS1-v1_5',k,new TextEncoder().encode(h+'.'+c));
  const r=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion='+h+'.'+c+'.'+u(g)});
  const j=await r.json();
  if(!j.access_token)throw new Error(JSON.stringify(j));
  C=j.access_token;
  E=Date.now()+3000000;
  return C;
}
export default{
  async fetch(q,env){
    const o={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Methods':'POST,GET,OPTIONS'};
    if(q.method=='OPTIONS')return new Response('',{headers:o});
    try{
      let d=q.method=='POST'?await q.json().catch(()=>({})):{};
      if(new URL(q.url).searchParams.get('prueba'))d={para:'',de:'famApp',texto:'Prueba de aviso'};
      const para=String(d.para||'').replace(/\D/g,'');
      const a=JSON.parse(env.FIREBASE_KEY);
      a.project_id='famapp-ebd34';
      const m={message:{topic:para?'famapp_'+para:'famapp_todos',notification:{title:String(d.de||'famApp').slice(0,60),body:String(d.texto||'Te enviaron un mensaje').slice(0,180)},android:{priority:'HIGH'},data:{ tel:String(d.tel||''),tipo:String(d.tipo||''),de:String(d.de||''),para: para } } };
      if(d.token){m.message.token=d.token;delete m.message.topic;}
      if(String(d.tipo||'').includes('call')||String(d.tipo||'').includes('llamada')){delete m.message.notification;m.message.data.texto=String(d.texto||'Te está llamando');}
      const r=await fetch('https://fcm.googleapis.com/v1/projects/'+a.project_id+'/messages:send',{method:'POST',headers:{Authorization:'Bearer '+await T(env),'Content-Type':'application/json'},body:JSON.stringify(m)});
      return new Response(await r.text(),{status:r.status,headers:{...o,'Content-Type':'application/json'}});
    }catch(e){
      return new Response(JSON.stringify({error:String(e)}),{status:500,headers:{...o,'Content-Type':'application/json'}});
    }
  }
};
