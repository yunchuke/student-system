const {Pool} = require("pg");
const bcrypt = require("bcrypt");
const pool = new Pool({connectionString:process.env.DATABASE_URL,ssl:true});

module.exports = async (req,res)=>{
  res.setHeader("Content-Type","application/json;charset=utf-8");
  if(req.method !== "POST") return res.status(405).json({code:-1,message:"method error"});
  const {stu_no,name,gender,age,class_name,major,password} = req.body;
  try{
    const hash = await bcrypt.hash(password,10);
    await pool.query(`
INSERT INTO student(stu_no,name,gender,age,class_name,major,password)
VALUES($1,$2,$3,$4,$5,$6,$7)
    `,[stu_no,name,gender,age,class_name,major,hash]);
    res.json({code:0,message:"注册成功"});
  }catch(e){
    res.status(400).json({code:-1,message:"学号重复或参数错误"});
  }
}
