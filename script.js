/* Snapcharrt Clone - simple camera/capture app */
const video = document.getElementById('live-view');
const canvas = document.getElementById('static-view');
const shutter = document.getElementById('shutter');
const maskImg = document.getElementById('live-view-mask');
const filterSelect = document.getElementById('filter-select');
const captureBtn = document.getElementById('capture');
const chooseFileBtn = document.getElementById('choose-file');
const fileFallback = document.getElementById('file-fallback');
const maskInput = document.getElementById('mask-input');
const clearMaskBtn = document.getElementById('clear-mask');
const thumbs = document.getElementById('thumbs');
const openGalleryBtn = document.getElementById('open-gallery');
const gallery = document.getElementById('gallery');
const switchCameraBtn = document.getElementById('switch-camera');
const downloadAllBtn = document.getElementById('download-all');
const clearGalleryBtn = document.getElementById('clear-gallery');
// Login elements
const loginScreen = document.getElementById('login-screen');
const loginUsername = document.getElementById('login-username');
const loginPassword = document.getElementById('login-password');
const loginRemember = document.getElementById('login-remember');
const loginSubmit = document.getElementById('login-submit');
const logoutBtn = document.getElementById('logout');
const appMain = document.getElementById('app-main');
// Registration elements (from register card)
const showRegisterLink = document.getElementById('show-register');
const regCard = document.querySelector('.register-card');
const regUsername = document.getElementById('reg-username');
const regPassword = document.getElementById('reg-password');
const regPasswordConfirm = document.getElementById('reg-password-confirm');
const regSubmit = document.getElementById('reg-submit');
const regCancel = document.getElementById('reg-cancel');

let stream = null;
let currentFacing = 'environment';
let galleryImages = [];

async function startCamera(){
  stopCamera();
  try{
    stream = await navigator.mediaDevices.getUserMedia({video:{facingMode: currentFacing}});
    video.srcObject = stream;
    await video.play();
  }catch(err){
    console.warn('Camera failed, using fallback file input', err);
  }
}

function stopCamera(){
  if(stream){
    stream.getTracks().forEach(t=>t.stop());
    stream = null;
  }
}

switchCameraBtn?.addEventListener('click', ()=>{
  currentFacing = currentFacing === 'environment' ? 'user' : 'environment';
  startCamera();
});

// Apply filter to live video and ensure canvas uses same filter when capturing.
function applyFilterValue(val){
  try{
    video.style.filter = (!val || val === 'none') ? 'none' : val;
  }catch(e){
    console.warn('Failed to apply filter to video', e);
  }
}

if(filterSelect){
  // initialize current video filter
  applyFilterValue(filterSelect.value);
  filterSelect.addEventListener('change', ()=>{
    const val = filterSelect.value;
    applyFilterValue(val);
  });
} else {
  console.warn('filter-select not found in DOM');
}

captureBtn?.addEventListener('click', capture);
chooseFileBtn?.addEventListener('click', ()=>fileFallback.click());
fileFallback?.addEventListener('change', handleFileFallback);

maskInput?.addEventListener('change', e=>{
  const f = e.target.files && e.target.files[0];
  if(!f) return;
  const url = URL.createObjectURL(f);
  maskImg.src = url;
  // animate mask when it's set
  if(maskImg){
    maskImg.classList.remove('mask-animate');
    // reflow then add
    void maskImg.offsetWidth;
    maskImg.classList.add('mask-animate');
    // remove animation class after it finishes
    setTimeout(()=> maskImg.classList.remove('mask-animate'), 800);
  }
});
clearMaskBtn?.addEventListener('click', ()=>{ maskImg.src = ''; });

openGalleryBtn?.addEventListener('click', ()=>{ gallery.classList.toggle('open'); });
clearGalleryBtn?.addEventListener('click', ()=>{ galleryImages=[]; renderGallery(); });

downloadAllBtn?.addEventListener('click', ()=>{
  if(!galleryImages.length) return alert('No images');
  galleryImages.forEach((data, i)=>{
    const a = document.createElement('a');
    a.href = data;
    a.download = `snap-${i+1}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  });
});

function handleFileFallback(e){
  const f = e.target.files && e.target.files[0];
  if(!f) return;
  const img = new Image();
  img.onload = ()=>{
    drawToCanvas(img);
  };
  img.src = URL.createObjectURL(f);
}

function capture(){
  if(video && video.readyState >= 2){
    drawVideoToCanvas();
  }else{
    fileFallback.click();
  }
}

function drawVideoToCanvas(){
  const w = video.videoWidth || 640;
  const h = video.videoHeight || 480;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Use the same filter string used on the live video. If filterSelect not present, default to 'none'.
  const filterValue = (filterSelect && filterSelect.value && filterSelect.value !== 'none') ? filterSelect.value : 'none';
  try{
    ctx.save();
    ctx.filter = filterValue;
    ctx.drawImage(video, 0, 0, w, h);
    ctx.restore();
  }catch(err){
    // Some browsers may throw if filter string is invalid; fallback to no filter
    console.warn('Canvas filter draw failed, drawing without filter', err);
    ctx.drawImage(video, 0, 0, w, h);
  }

  // Draw mask (always drawn without the video filter so overlays remain crisp).
  if(maskImg && maskImg.src){
    const m = new Image();
    m.crossOrigin = 'anonymous';
    m.onload = ()=>{
      const scale = Math.min(w / m.width, h / m.height);
      const mw = m.width * scale;
      const mh = m.height * scale;
      const mx = (w - mw)/2;
      const my = (h - mh)/2;
      ctx.drawImage(m, mx, my, mw, mh);
      pushToGallery(canvas.toDataURL('image/png'));
    };
    m.src = maskImg.src;
  }else{
    pushToGallery(canvas.toDataURL('image/png'));
  }

  // visual shutter animation
  if(shutter){
    shutter.classList.remove('shuttered');
    void shutter.offsetWidth;
    shutter.classList.add('shuttered');
  }
}

function drawToCanvas(img){
  const w = img.naturalWidth || img.width || 640;
  const h = img.naturalHeight || img.height || 480;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const filterValue = (filterSelect && filterSelect.value && filterSelect.value !== 'none') ? filterSelect.value : 'none';
  try{
    ctx.save();
    ctx.filter = filterValue;
    ctx.drawImage(img, 0, 0, w, h);
    ctx.restore();
  }catch(err){
    console.warn('Canvas filter draw failed for image, drawing without filter', err);
    ctx.drawImage(img, 0, 0, w, h);
  }

  if(maskImg && maskImg.src){
    const m = new Image();
    m.crossOrigin = 'anonymous';
    m.onload = ()=>{
      const scale = Math.min(w / m.width, h / m.height);
      const mw = m.width * scale;
      const mh = m.height * scale;
      const mx = (w - mw)/2;
      const my = (h - mh)/2;
      ctx.drawImage(m, mx, my, mw, mh);
      pushToGallery(canvas.toDataURL('image/png'));
    };
    m.src = maskImg.src;
  }else{
    pushToGallery(canvas.toDataURL('image/png'));
  }
}

function pushToGallery(dataUrl){
  galleryImages.unshift(dataUrl);
  if(galleryImages.length>100) galleryImages.length=100;
  renderGallery();
}

function renderGallery(){
  thumbs.innerHTML = '';
  galleryImages.forEach((data, idx)=>{
    const el = document.createElement('div');
    el.className = 'thumb';
    const img = document.createElement('img');
    img.src = data;
    const meta = document.createElement('div');
    meta.className = 'meta';
    const dl = document.createElement('button');
    dl.title = 'Download';
    dl.innerText = '⬇';
    dl.addEventListener('click', ()=>{
      const a = document.createElement('a');
      a.href = data;
      a.download = `snap-${idx+1}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    });
    const del = document.createElement('button');
    del.title = 'Delete';
    del.innerText = '✕';
    del.addEventListener('click', ()=>{ galleryImages.splice(idx,1); renderGallery(); });
    meta.appendChild(dl);
    meta.appendChild(del);
    el.appendChild(img);
    el.appendChild(meta);
    thumbs.appendChild(el);
    // animate new thumbnail popping in
    // apply pop only to the newest item (idx==0)
    if(idx===0){
      el.classList.add('pop');
      el.addEventListener('animationend', ()=> el.classList.remove('pop'));
    }
  });
}

function showLogin(){
  if(loginScreen){
    loginScreen.style.display = 'flex';
    loginScreen.classList.remove('fade-out');
    void loginScreen.offsetWidth;
    loginScreen.classList.add('fade-in');
  }
  if(appMain) appMain.style.display = 'none';
  if(logoutBtn) logoutBtn.style.display = 'none';
  stopCamera();
}

function hideLogin(){
  if(loginScreen){
    loginScreen.classList.remove('fade-in');
    loginScreen.classList.add('fade-out');
    // wait for animation then hide
    setTimeout(()=>{ if(loginScreen) loginScreen.style.display = 'none'; }, 320);
  }
  if(appMain) appMain.style.display = '';
  if(logoutBtn) logoutBtn.style.display = 'inline-block';
}

function doLogin(){
  (async ()=>{
    const username = loginUsername && loginUsername.value && loginUsername.value.trim();
    const password = loginPassword && loginPassword.value || '';
    if(!username){
      alert('Please enter a username to continue.');
      return;
    }
    // Check stored users
    const users = getStoredUsers();
    if(Object.keys(users).length === 0){
      // no registered users -> allow quick login (legacy behavior)
      completeLogin(username);
      return;
    }
    // If user exists, verify password
    if(users[username]){
      if(!password){ alert('Please enter your password for this account.'); return; }
      const hash = await hashPassword(password);
      if(hash !== users[username]){ alert('Invalid password.'); return; }
      completeLogin(username);
      return;
    }
    // user not found
    if(confirm('User not found. Would you like to create an account with this username?')){
      showRegisterForm(username);
    } else {
      // allow guest login fallback
      completeLogin(username);
    }
  })();
}

function completeLogin(username){
  if(loginRemember && loginRemember.checked){
    localStorage.setItem('snap_logged_in','1');
    localStorage.setItem('snap_user', username);
  } else {
    sessionStorage.setItem('snap_logged_in','1');
    sessionStorage.setItem('snap_user', username);
  }
  hideLogin();
  startCamera();
}

// --- Registration helpers ---
function getStoredUsers(){
  try{
    const raw = localStorage.getItem('snap_users');
    return raw ? JSON.parse(raw) : {};
  }catch(e){ return {}; }
}

function saveStoredUsers(obj){
  localStorage.setItem('snap_users', JSON.stringify(obj));
}

async function hashPassword(password){
  const enc = new TextEncoder();
  const data = enc.encode(password);
  const buf = await crypto.subtle.digest('SHA-256', data);
  const arr = Array.from(new Uint8Array(buf));
  return arr.map(b=>b.toString(16).padStart(2,'0')).join('');
}

async function doRegister(){
  const username = regUsername && regUsername.value && regUsername.value.trim();
  const password = regPassword && regPassword.value || '';
  const password2 = regPasswordConfirm && regPasswordConfirm.value || '';
  if(!username){ alert('Please choose a username.'); return; }
  if(password.length < 4){ alert('Please choose a password with at least 4 characters.'); return; }
  if(password !== password2){ alert('Passwords do not match.'); return; }
  const users = getStoredUsers();
  if(users[username]){ alert('That username is already taken. Choose another.'); return; }
  const hash = await hashPassword(password);
  users[username] = hash;
  saveStoredUsers(users);
  alert('Account created. You are now logged in.');
  // auto-login after register
  loginUsername.value = username;
  loginPassword.value = '';
  // if user checked remember on register, treat as remember
  if(loginRemember && loginRemember.checked){ localStorage.setItem('snap_logged_in','1'); localStorage.setItem('snap_user', username); }
  hideLogin();
  startCamera();
}

function showRegisterForm(prefillUsername){
  if(loginScreen) loginScreen.querySelector('.login-card').style.display = 'none';
  if(regCard) regCard.style.display = '';
  if(prefillUsername && regUsername) regUsername.value = prefillUsername;
}

function showLoginForm(){
  if(loginScreen) loginScreen.querySelector('.login-card').style.display = '';
  if(regCard) regCard.style.display = 'none';
}

function doLogout(){
  localStorage.removeItem('snap_logged_in');
  localStorage.removeItem('snap_user');
  sessionStorage.removeItem('snap_logged_in');
  sessionStorage.removeItem('snap_user');
  showLogin();
}

if(loginSubmit){ loginSubmit.addEventListener('click', doLogin); }
if(showRegisterLink){ showRegisterLink.addEventListener('click', (ev)=>{ ev.preventDefault(); showRegisterForm(); }); }
if(regSubmit){ regSubmit.addEventListener('click', ()=>{ doRegister(); }); }
if(regCancel){ regCancel.addEventListener('click', (ev)=>{ ev.preventDefault(); showLoginForm(); }); }
if(logoutBtn){ logoutBtn.addEventListener('click', doLogout); }

function initAuth(){
  const ls = localStorage.getItem('snap_logged_in');
  const ss = sessionStorage.getItem('snap_logged_in');
  if(ls === '1' || ss === '1'){
    // already logged in
    hideLogin();
    startCamera();
  }else{
    showLogin();
  }
}

window.addEventListener('load', ()=>{ initAuth(); });
window.addEventListener('beforeunload', ()=>{ stopCamera(); });



