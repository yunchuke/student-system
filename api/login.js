const {Pool} = require("pg");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const pool = new Pool({connectionString:process.env.DATABASE_URL,ssl:true});
const secret = "student-system-secret-2026";

module.exports = async (req,res)=>{
  res.setHeader("Content-Type","application/json;charset=utf-8");
  if(req.method !== "POST") return res.status(405).json({code:-1,message:"method error"});
  const {username,password,type} = req.body;
  try{
    let row;
    if(type === "admin"){
      const r = await pool.query("SELECT * FROM admin WHERE username=$1",[username]);
      row = r.rows[0];
    }else{
      const r = await pool.query("SELECT * FROM student WHERE stu_no=$1",[username]);
      row = r.rows[0];
    }
    if(!row) return res.status(400).json({code:-1,message:"账号不存在"});
    const ok = await bcrypt.compare(password,row.password);
    if(!ok) return res.status(400).json({code:-1,message:"密码错误"});
    const token = jwt.sign({id:row.id,role:type},secret,{expiresIn:"1d"});
    res.json({code:0,token,role:type,name:row.name || row.username});
  }catch(e){
    res.status(500).json({code:-1,message:e.message});
  }
}
