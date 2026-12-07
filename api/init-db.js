const {Pool} = require("pg");
const bcrypt = require("bcrypt");

const pool = new Pool({connectionString:process.env.DATABASE_URL,ssl:true});

module.exports = async (req,res)=>{
  res.setHeader("Content-Type","application/json;charset=utf-8");
  try{
    await pool.query(`
CREATE TABLE IF NOT EXISTS admin (
  id SERIAL PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  password VARCHAR(200) NOT NULL
);
CREATE TABLE IF NOT EXISTS student (
  id SERIAL PRIMARY KEY,
  stu_no VARCHAR(50) UNIQUE NOT NULL,
  name VARCHAR(50) NOT NULL,
  gender VARCHAR(10),
  age INT,
  class_name VARCHAR(50),
  major VARCHAR(100),
  password VARCHAR(200) NOT NULL
);
    `);
    const hashPwd = await bcrypt.hash("admin",10);
    await pool.query(`
INSERT INTO admin(username,password) VALUES($1,$2)
ON CONFLICT(username) DO NOTHING;
    `,["admin",hashPwd]);

    res.status(200).json({code:0,message:"初始化完成，建表成功；默认账号admin/admin"});
  }catch(err){
    res.status(500).json({code:-1,message:"初始化失败:"+err.message});
  }
}
