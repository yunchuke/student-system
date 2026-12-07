const JWT_SECRET = "student-system-secret-2026";

async function apiFetch(url,options={}){
  const token = localStorage.getItem("token");
  const headers = {"Content-Type":"application/json",...options.headers};
  if(token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(url,{...options,headers});
  const data = await res.json();
  return {res,data};
}

function showTip(msg,type="ok"){
  const div = document.createElement("div");
  div.className = `tip tip-${type}`;
  div.innerText = msg;
  document.body.appendChild(div);
  setTimeout(()=>div.remove(),2500);
}

function checkAuth(needRole){
  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");
  if(!token || !role){
    location.href="login.html";
    return false;
  }
  if(needRole && role !== needRole){
    location.href="login.html";
    return false;
  }
  return true;
}

function logout(){
  localStorage.removeItem("token");
  localStorage.removeItem("role");
  location.href="index.html";
}
