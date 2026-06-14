const express = require('express');
const multer = require('multer');
const fetch = (...a) => import('node-fetch').then(({ default: f }) => f(...a));

require('dotenv').config();
const app = express();
const PORT = process.env.PORT || 3000;
const KEY = process.env.OPENAI_API_KEY;

app.use(express.json({ limit: '50mb' }));
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } });

const SYSTEM = `You are CodeMaster AI — an expert senior software engineer. Always respond in Arabic. Put all code in proper code blocks. Be precise and practical.`;

// Rate limit بسيط
const hits = new Map();
function rateOk(ip) {
  const k = ip + '_' + Math.floor(Date.now() / 3600000);
  const n = (hits.get(k) || 0) + 1;
  hits.set(k, n);
  return n <= (parseInt(process.env.RATE_LIMIT) || 40);
}

// ── الـ HTML كامل مدمج في السيرفر
const HTML = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
<title>CodeMaster AI</title>
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;900&family=Fira+Code:wght@400;500&display=swap" rel="stylesheet">
<style>
*{margin:0;padding:0;box-sizing:border-box;-webkit-tap-highlight-color:transparent}
:root{--red:#C0392B;--red-dark:#922B21;--red-glow:rgba(192,57,43,0.3);--gold:#D4AF37;--gold-light:#F0D060;--gold-dim:rgba(212,175,55,0.12);--black:#0A0A0A;--b2:#111;--b3:#181818;--b4:#222;--b5:#2a2a2a;--white:#F0F0F0;--dim:rgba(240,240,240,0.55);--green:#4ade80}
html,body{height:100%;background:var(--black);color:var(--white);font-family:'Cairo',sans-serif;overflow:hidden}
@keyframes blink{0%,100%{opacity:1}50%{opacity:.3}}
@keyframes glow{0%,100%{box-shadow:0 0 30px var(--red-glow)}50%{box-shadow:0 0 60px var(--red-glow)}}
@keyframes fadeUp{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}
@keyframes bounce{0%,60%,100%{transform:translateY(0)}30%{transform:translateY(-5px)}}
.header{height:56px;background:var(--b2);border-bottom:1px solid var(--gold);display:flex;align-items:center;padding:0 16px;gap:12px;flex-shrink:0;box-shadow:0 2px 20px rgba(0,0,0,.6)}
.logo-box{width:36px;height:36px;background:linear-gradient(135deg,var(--red-dark),var(--red));border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:18px;box-shadow:0 0 14px var(--red-glow);flex-shrink:0}
.logo-name{font-size:18px;font-weight:900;background:linear-gradient(90deg,var(--white),var(--gold-light));-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text}
.header-actions{margin-right:auto;display:flex;align-items:center;gap:10px}
.status-dot{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--green)}
.status-dot::before{content:'';width:7px;height:7px;background:var(--green);border-radius:50%;display:block;animation:blink 2s infinite}
.app{display:flex;flex-direction:column;height:100vh}
.messages{flex:1;overflow-y:auto;overflow-x:hidden;padding:16px 12px;display:flex;flex-direction:column;gap:14px;-webkit-overflow-scrolling:touch;scroll-behavior:smooth}
.messages::-webkit-scrollbar{width:3px}
.messages::-webkit-scrollbar-thumb{background:#333;border-radius:2px}
.welcome{display:flex;flex-direction:column;align-items:center;text-align:center;padding:30px 20px;gap:14px}
.w-icon{width:72px;height:72px;background:linear-gradient(135deg,var(--red-dark),var(--red));border-radius:22px;display:flex;align-items:center;justify-content:center;font-size:36px;box-shadow:0 0 40px var(--red-glow);animation:glow 3s infinite}
.w-title{font-size:22px;font-weight:900;background:linear-gradient(90deg,var(--white),var(--gold-light));-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text}
.w-sub{font-size:14px;color:var(--dim);line-height:1.7;max-width:320px}
.w-chips{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:4px}
.chip{background:var(--b4);border:1px solid #333;color:var(--dim);padding:8px 14px;border-radius:20px;font-size:13px;font-family:'Cairo',sans-serif;cursor:pointer;transition:all .2s;-webkit-appearance:none}
.chip:active{border-color:var(--red);color:var(--white);background:var(--red-glow)}
.msg{display:flex;gap:10px;max-width:100%;animation:fadeUp .25s ease}
.msg.user{flex-direction:row-reverse;align-self:flex-end;max-width:88%}
.msg.bot{align-self:flex-start;max-width:94%}
.av{width:32px;height:32px;border-radius:9px;flex-shrink:0;display:flex;align-items:center;justify-content:center;font-size:16px;margin-top:2px}
.msg.bot .av{background:linear-gradient(135deg,var(--red-dark),var(--red));box-shadow:0 0 10px var(--red-glow)}
.msg.user .av{background:var(--b4);border:1px solid var(--gold)}
.bubble{padding:11px 14px;border-radius:14px;font-size:14px;line-height:1.75;word-break:break-word}
.msg.bot .bubble{background:var(--b3);border:1px solid var(--b5);border-right:3px solid var(--red);border-radius:4px 14px 14px 14px}
.msg.user .bubble{background:linear-gradient(135deg,#1c0800,#260b00);border:1px solid rgba(212,175,55,.4);border-left:3px solid var(--gold);border-radius:14px 4px 14px 14px}
.bubble pre{background:#0d0d0d;border:1px solid #2a2a2a;border-radius:8px;padding:10px 12px;margin:8px 0;overflow-x:auto;font-family:'Fira Code',monospace;font-size:12px;color:#98e06a;direction:ltr;text-align:left;-webkit-overflow-scrolling:touch}
.bubble code{background:rgba(212,175,55,.1);color:var(--gold-light);padding:1px 5px;border-radius:4px;font-family:'Fira Code',monospace;font-size:12px}
.bubble strong{color:var(--gold-light)}
.bubble em{color:#aaa}
.bubble ul,.bubble ol{padding-right:20px;margin:6px 0}
.bubble li{margin:3px 0}
.bubble img{max-width:100%;border-radius:8px;margin:6px 0;border:1px solid #333;display:block}
.pre-wrap{position:relative;margin:8px 0}
.copy-btn{position:absolute;top:6px;left:6px;background:#222;border:1px solid #444;border-radius:6px;color:#aaa;font-size:11px;padding:3px 8px;cursor:pointer;font-family:'Cairo',sans-serif;transition:all .2s}
.copy-btn:active{background:var(--green);color:#000;border-color:var(--green)}
.pre-wrap pre{margin:0}
.typing-dots{display:flex;gap:4px;padding:4px 2px}
.typing-dots span{width:6px;height:6px;background:var(--red);border-radius:50%;animation:bounce 1.1s infinite}
.typing-dots span:nth-child(2){animation-delay:.18s}
.typing-dots span:nth-child(3){animation-delay:.36s}
.file-bar{display:flex;gap:8px;flex-wrap:wrap;padding:0 12px 8px}
.fchip{display:flex;align-items:center;gap:6px;background:var(--b4);border:1px solid var(--gold);color:var(--gold-light);padding:4px 10px;border-radius:20px;font-size:12px;max-width:180px}
.fchip span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fchip button{background:none;border:none;color:var(--red);cursor:pointer;font-size:15px;padding:0;flex-shrink:0}
.img-preview-bar{display:flex;gap:8px;padding:0 12px 8px;flex-wrap:wrap}
.img-thumb{position:relative;width:60px;height:60px}
.img-thumb img{width:60px;height:60px;object-fit:cover;border-radius:8px;border:1px solid var(--gold)}
.img-thumb button{position:absolute;top:-6px;right:-6px;background:var(--red);border:none;color:white;width:18px;height:18px;border-radius:50%;font-size:11px;cursor:pointer;display:flex;align-items:center;justify-content:center}
.input-area{background:var(--b2);border-top:1px solid #222;padding:10px 12px;padding-bottom:max(10px,env(safe-area-inset-bottom));flex-shrink:0}
.input-row{display:flex;gap:8px;align-items:flex-end}
.attach-label{width:44px;height:44px;background:var(--b4);border:1px solid #333;border-radius:12px;color:var(--dim);font-size:20px;display:flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0;transition:all .2s;position:relative;overflow:hidden;user-select:none;-webkit-user-select:none}
.attach-label:active{border-color:var(--gold);color:var(--gold-light);background:var(--gold-dim)}
.attach-label input[type=file]{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;font-size:0}
.textarea-wrap{flex:1;background:var(--b4);border:1px solid #333;border-radius:14px;display:flex;align-items:flex-end;padding:2px 4px;transition:border-color .2s}
.textarea-wrap:focus-within{border-color:var(--gold)}
textarea{flex:1;background:none;border:none;outline:none;color:var(--white);font-family:'Cairo',sans-serif;font-size:14px;resize:none;padding:10px;min-height:44px;max-height:130px;direction:rtl;-webkit-appearance:none;line-height:1.5}
textarea::placeholder{color:#444}
.send-btn{width:44px;height:44px;background:linear-gradient(135deg,var(--red-dark),var(--red));border:none;border-radius:12px;color:white;font-size:20px;display:flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0;transition:all .2s;box-shadow:0 0 14px var(--red-glow);-webkit-appearance:none}
.send-btn:active{transform:scale(.94)}
.send-btn:disabled{opacity:.4;cursor:not-allowed;transform:none}
.toast{position:fixed;bottom:80px;left:50%;transform:translateX(-50%);background:#1a1a1a;border:1px solid #333;color:white;padding:10px 20px;border-radius:20px;font-size:13px;font-family:'Cairo',sans-serif;z-index:9999;box-shadow:0 4px 20px rgba(0,0,0,.5);animation:fadeUp .2s ease;white-space:nowrap}
</style>
</head>
<body>
<div class="app">
  <div class="header">
    <div class="logo-box">⚡</div>
    <div class="logo-name">CodeMaster AI</div>
    <div class="header-actions"><div class="status-dot">متاح</div></div>
  </div>
  <div class="messages" id="msgs">
    <div class="welcome" id="welcome">
      <div class="w-icon">🤖</div>
      <div class="w-title">CodeMaster AI</div>
      <div class="w-sub">مساعدك الذكي في البرمجة — ابعتلي كودك أو صورتك وأنا أحلها</div>
      <div class="w-chips">
        <button class="chip" onclick="quick('راجعلي الكود ده واصلحه')">🔍 راجع كودي</button>
        <button class="chip" onclick="quick('اشرح لي هذا الخطأ')">❌ شرح خطأ</button>
        <button class="chip" onclick="quick('ازاي ابدأ أتعلم البرمجة؟')">🚀 ابدأ من الصفر</button>
        <button class="chip" onclick="quick('اكتب لي كود Python يطبع أرقام من 1 لـ 10')">💻 اكتب كود</button>
        <button class="chip" onclick="quick('ما الفرق بين Python و JavaScript؟')">⚖️ قارن لغات</button>
        <button class="chip" onclick="quick('اشرح لي ما هو الـ API وازاي يشتغل')">🌐 شرح مفاهيم</button>
      </div>
    </div>
  </div>
  <div id="imgBar" class="img-preview-bar"></div>
  <div id="fileBar" class="file-bar"></div>
  <div class="input-area">
    <div class="input-row">
      <label class="attach-label">📎
        <input type="file" id="fi" multiple accept="image/jpeg,image/png,image/gif,image/webp,.py,.js,.ts,.cpp,.c,.java,.html,.css,.sql,.txt,.json,.jsx,.tsx,.php,.cs,.go,.rs,.rb,.swift,.kt,.md" onchange="onFiles(event)">
      </label>
      <div class="textarea-wrap">
        <textarea id="inp" placeholder="اكتب سؤالك أو ارفع صورة..." rows="1" oninput="resizeTA(this)" onkeydown="handleKey(event)"></textarea>
      </div>
      <button class="send-btn" id="sendBtn" onclick="send()">➤</button>
    </div>
  </div>
</div>
<script>
let history=[],pendingFiles=[],busy=false;
function resizeTA(el){el.style.height='auto';el.style.height=Math.min(el.scrollHeight,130)+'px'}
function handleKey(e){if(e.key==='Enter'&&!e.shiftKey&&window.innerWidth>600){e.preventDefault();send()}}
function quick(t){const i=document.getElementById('inp');i.value=t;resizeTA(i);send()}
function showToast(m,d=3000){const t=document.createElement('div');t.className='toast';t.textContent=m;document.body.appendChild(t);setTimeout(()=>t.remove(),d)}
async function onFiles(e){const files=Array.from(e.target.files);for(const f of files){if(f.size>20*1024*1024){showToast('❌ '+f.name+' أكبر من 20MB');continue}pendingFiles.push({file:f,isImage:f.type.startsWith('image/'),name:f.name})}renderPreviews();e.target.value=''}
function removeFile(i){pendingFiles.splice(i,1);renderPreviews()}
function renderPreviews(){const ib=document.getElementById('imgBar'),fb=document.getElementById('fileBar');ib.innerHTML='';fb.innerHTML='';pendingFiles.forEach((pf,i)=>{if(pf.isImage){const u=URL.createObjectURL(pf.file),w=document.createElement('div');w.className='img-thumb';w.innerHTML='<img src="'+u+'" alt="">';const b=document.createElement('button');b.textContent='×';b.onclick=()=>removeFile(i);w.appendChild(b);ib.appendChild(w)}else{const c=document.createElement('div');c.className='fchip';c.innerHTML='<span>📄 '+pf.name+'</span>';const b=document.createElement('button');b.textContent='×';b.onclick=()=>removeFile(i);c.appendChild(b);fb.appendChild(c)}})}
async function send(){if(busy)return;const inp=document.getElementById('inp'),text=inp.value.trim(),files=[...pendingFiles];if(!text&&!files.length)return;const w=document.getElementById('welcome');if(w)w.remove();let dh='';files.filter(f=>f.isImage).forEach(f=>{dh+='<img src="'+URL.createObjectURL(f.file)+'" alt="">'});files.filter(f=>!f.isImage).forEach(f=>{dh+='<div style="color:var(--gold-light);font-size:13px">📄 '+esc(f.name)+'</div>'});if(text)dh+='<div>'+esc(text)+'</div>';appendMsg('user',dh);inp.value='';inp.style.height='auto';pendingFiles=[];renderPreviews();busy=true;document.getElementById('sendBtn').disabled=true;const tid=appendTyping();try{const fd=new FormData();fd.append('message',text);fd.append('history',JSON.stringify(history));files.forEach(pf=>fd.append('files',pf.file,pf.name));const res=await fetch('/api/chat',{method:'POST',body:fd});const data=await res.json();if(!res.ok)throw new Error(data.error||'خطأ '+res.status);const reply=data.reply||'عذراً، حدث خطأ.';removeTyping(tid);appendMsg('bot',fmt(reply));history.push({role:'user',content:text||'(ملفات)'});history.push({role:'assistant',content:reply});if(history.length>40)history=history.slice(-40)}catch(err){removeTyping(tid);appendMsg('bot','<span style="color:var(--red)">⚠️ '+esc(err.message)+'</span>')}finally{busy=false;document.getElementById('sendBtn').disabled=false}}
function appendMsg(role,html){const msgs=document.getElementById('msgs'),div=document.createElement('div');div.className='msg '+role;const av=document.createElement('div');av.className='av';av.textContent=role==='bot'?'🤖':'👤';const b=document.createElement('div');b.className='bubble';b.innerHTML=html;div.appendChild(av);div.appendChild(b);msgs.appendChild(div);msgs.scrollTop=msgs.scrollHeight}
function appendTyping(){const id='ty_'+Date.now(),msgs=document.getElementById('msgs'),div=document.createElement('div');div.className='msg bot';div.id=id;const av=document.createElement('div');av.className='av';av.textContent='🤖';const b=document.createElement('div');b.className='bubble';b.innerHTML='<div class="typing-dots"><span></span><span></span><span></span></div>';div.appendChild(av);div.appendChild(b);msgs.appendChild(div);msgs.scrollTop=msgs.scrollHeight;return id}
function removeTyping(id){document.getElementById(id)?.remove()}
function fmt(text){text=text.replace(/\`\`\`(\w*)\n?([\s\S]*?)\`\`\`/g,(_,l,c)=>'<div class="pre-wrap"><button class="copy-btn" onclick="copyCode(this)">📋 نسخ</button><pre>'+esc(c.trim())+'</pre></div>');text=text.replace(/\`([^\`\n]+)\`/g,(_,c)=>'<code>'+esc(c)+'</code>');text=text.replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>');text=text.replace(/\*(.+?)\*/g,'<em>$1</em>');text=text.replace(/^\d+\. (.+)/gm,'<li>$1</li>');text=text.replace(/^[-*] (.+)/gm,'<li>$1</li>');text=text.replace(/((?:<li>.*<\/li>\n?)+)/g,'<ul>$1</ul>');const p=text.split(/(<div class="pre-wrap">[\s\S]*?<\/div>)/);return p.map((x,i)=>i%2===0?x.replace(/\n/g,'<br>'):x).join('')}
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
function copyCode(btn){const pre=btn.nextElementSibling;navigator.clipboard.writeText(pre.textContent).then(()=>{btn.textContent='✅ تم النسخ';setTimeout(()=>btn.textContent='📋 نسخ',2000)}).catch(()=>showToast('❌ فشل النسخ'))}
</script>
</body>
</html>`;

// ── Routes
app.get('/', (req, res) => res.send(HTML));

app.post('/api/chat', upload.array('files', 10), async (req, res) => {
  const ip = req.headers['x-forwarded-for']?.split(',')[0] || req.socket.remoteAddress;
  if (!rateOk(ip)) return res.status(429).json({ error: 'تجاوزت الحد المسموح، انتظر ساعة' });

  let history = [];
  try { history = JSON.parse(req.body.history || '[]'); } catch {}
  const text = req.body.message || '';
  const files = req.files || [];
  if (!text && !files.length) return res.status(400).json({ error: 'مفيش رسالة' });

  const parts = [];
  for (const f of files) {
    if (f.mimetype.startsWith('image/')) {
      parts.push({ type: 'image_url', image_url: { url: `data:${f.mimetype};base64,${f.buffer.toString('base64')}`, detail: 'high' } });
    } else {
      parts.push({ type: 'text', text: `[ملف: ${f.originalname}]\n\`\`\`\n${f.buffer.toString('utf-8')}\n\`\`\`` });
    }
  }
  if (text) parts.push({ type: 'text', text });

  const userContent = parts.length === 1 && parts[0].type === 'text' ? text : parts;
  const messages = [{ role: 'system', content: SYSTEM }, ...history.slice(-20), { role: 'user', content: userContent }];

  try {
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${KEY}` },
      body: JSON.stringify({ model: process.env.OPENAI_MODEL || 'gpt-4o', max_tokens: 4000, messages })
    });
    if (!r.ok) {
      const e = await r.json().catch(() => ({}));
      return res.status(r.status).json({ error: e?.error?.message || `خطأ ${r.status}` });
    }
    const data = await r.json();
    res.json({ reply: data.choices?.[0]?.message?.content?.trim() || 'عذراً، حدث خطأ.' });
  } catch (e) {
    res.status(500).json({ error: 'خطأ في السيرفر' });
  }
});

app.get('/api/health', (_, res) => res.json({ status: 'ok' }));
app.listen(PORT, () => console.log(`✅ شغال على port ${PORT}`));
