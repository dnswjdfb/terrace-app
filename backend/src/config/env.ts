// 필수 환경변수를 시작할 때 한 번에 검사한다. 값은 backend/.env 에 있다.
function required(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`환경변수 ${name} 가 없습니다. backend/.env 를 확인하세요.`);
  return value;
}

export const env = {
  port: Number(process.env.PORT ?? 4000),
  databaseUrl: required("DATABASE_URL"),
  sessionSecret: required("SESSION_SECRET"),
  frontendOrigin: process.env.FRONTEND_ORIGIN ?? "http://localhost:3000",
  isProduction: process.env.NODE_ENV === "production",
};
