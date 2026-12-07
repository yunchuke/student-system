const {Pool} = require("pg");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const pool = new Pool({connectionString:process.env.DATABASE_URL,ssl:true});
const secret = "student-system-secret-2026";

module.exports = async (req,res)=>{
  res.setHeader("Content-Type","application/json;charset=utf-8");
  if(req.method !== "POST") return res.status(405).json({code:-1,message:"method error"});
  const auth = req.headers.authorization;
  if(!auth) return res.status(401).json({code:-1,message:"未登录"});
  const token = auth.replace("Bearer ","");
  try{
    const info = jwt.verify(token,secret);
    const hash = await bcrypt.hash(req.body.newPwd,10);
    if(info.role === "admin"){
      await pool.query("UPDATE admin SET password=$1 WHERE id=$2",[hash,info.id]);
    }else{
      await pool.query("UPDATE student SET password=$1 WHERE id=$2",[hash,info.id]);
    }
    res.json({code:0,message:"密码修改成功"});
  }catch(e){
    res.status(400).json({code:-1,message:e.message});
  }
}
