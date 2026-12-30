const oracledb = require('oracledb');
require('dotenv').config();

oracledb.fetchAsString = [oracledb.CLOB];

// 결과를 { TITLE: '...', NICKNAME: '...' } 같은 객체로 받는다.
// 학원 실습의 "metaData로 컬럼 이름을 붙이는 코드"를 매번 쓰지 않아도 돼요.
// (키 이름은 Oracle 컬럼 이름 그대로 대문자예요)
oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;

const dbConfig = {
    user: process.env.DB_ID,
    password: process.env.DB_PWD,
    connectString: process.env.DB_ADDRESS,
    poolMin: 1,
    poolMax: 10,
    poolIncrement: 1
};

let pool;

async function init() {
    if (!pool) {
        pool = await oracledb.createPool(dbConfig);
        console.log("✅ Oracle connection pool created");
    }
}

function getConnection() {
    if (!pool) {
        throw new Error("Connection pool not initialized. Call init() first.");
    }
    return pool.getConnection();
}

module.exports = {
    init,
    getConnection
};
