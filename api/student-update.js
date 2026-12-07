const {Pool} = require("pg");
const jwt = require("jsonwebtoken");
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
    if(info.role !== "admin") return res.status(403).json({code:-1,message:"无权限"});
    const {id,stu_no,name,gender,age,class_name,major} = req.body;
    await pool.query(`
UPDATE student SET stu_no=$1,name=$2,gender=$3,age=$4,class_name=$5,major=$6 WHERE id=$7
    `,[stu_no,name,gender,age,class_name,major,id]);
    res.json({code:0,message:"修改成功"});
  }catch(e){
    res.status(400).json({code:-1,message:e.message});
  }
}
