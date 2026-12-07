const {Pool} = require("pg");
const jwt = require("jsonwebtoken");
const pool = new Pool({connectionString:process.env.DATABASE_URL,ssl:true});
const secret = "student-system-secret-2026";

module.exports = async (req,res)=>{
  res.setHeader("Content-Type","application/json;charset=utf-8");
  const auth = req.headers.authorization;
  if(!auth) return res.status(401).json({code:-1,message:"未登录"});
  const token = auth.replace("Bearer ","");
  try{
    const info = jwt.verify(token,secret);
    if(info.role !== "admin") return res.status(403).json({code:-1,message:"无权限"});
    const {key} = req.query;
    const r = await pool.query(`
SELECT * FROM student WHERE stu_no ILIKE $1 OR name ILIKE $1 OR major ILIKE $1
    `,[`%${key}%`]);
    res.json({code:0,data:r.rows});
  }catch(e){
    res.status(400).json({code:-1,message:e.message});
  }
}
