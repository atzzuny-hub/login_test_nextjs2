// ─────────────────────────────────────────────────────────────
// lib/api/client.ts — API 공통 레이어 ("심부름꾼")
//
// 모든 서버 요청은 이 파일의 apiFetch를 통해서만 나간다.
// 덕분에 토큰 부착, 만료 시 재발급, 에러 처리를 여기 "한 곳"에만
// 구현하면 모든 API 함수(auth.ts, dtin.ts, ...)에 자동 적용된다.
// ─────────────────────────────────────────────────────────────

// NEXT_PUBLIC_ 접두사가 붙은 환경변수만 브라우저 코드에서 쓸 수 있다.
// 값은 빌드(컴파일) 시점에 문자열로 박제되므로, .env 수정 후엔 dev 서버 재시작 필요.
const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL

// 상태 코드(status)를 함께 담는 커스텀 에러.
// catch 쪽에서 `err instanceof ApiError`로 "서버가 거절한 것"과
// "네트워크 자체가 안 되는 것"을 구분할 수 있다. (login-form.tsx 참고)
export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

// localStorage의 'user'에 저장해두는 로그인 결과의 모양.
interface StoredUser{
  accessToken: string
  refreshToken: string
  [key: string]: unknown // name, email 등의 나머지 필드도 보존
}

// localStorage에서 user 객체를 꺼내는 헬퍼.
// localStorage는 브라우저에만 존재하므로, 서버 렌더링 중이면(typeof window === 'undefined')
// 접근하지 말고 null을 돌려준다. ← 모듈 최상단에서 읽다가 500 났던 그 버그의 해결책
function getStoredUser(): StoredUser | null {
  if(typeof window === 'undefined') return null
  const raw = localStorage.getItem('user')
  return raw ? (JSON.parse(raw) as StoredUser) : null
}


// 실제 fetch 수행. 호출하는 "그 시점"의 최신 토큰으로 헤더를 만든다.
// 함수로 분리한 이유: 재발급 후 재시도할 때 새 토큰으로 다시 요청해야 하는데,
// 토큰을 미리 변수에 담아두면 만료된 옛 토큰을 또 보내게 되기 때문.
async function  doFetch(path: string, options?:RequestInit) {

  const token = getStoredUser()?.accessToken ?? null
  return fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type":"application/json",
      // 토큰이 있을 때만 Authorization 헤더를 추가 (로그인 전에는 토큰이 없다)
      ...(token && {Authorization: `Bearer ${token}`}),
      // 호출한 쪽이 헤더를 넘겼다면 그것이 우선하도록 마지막에 펼친다
      ...options?.headers,
    }
  })
}


// 토큰 재발급. 성공하면 localStorage를 갱신하고 true, 실패하면 false.
// apiFetch 대신 생 fetch를 쓰는 이유:
//   ① 재발급 요청이 401을 받았을 때 또 재발급을 시도하는 재귀 방지
//   ② auth.ts를 import하면 client.ts ↔ auth.ts 순환 참조가 생김
async function  tryRefresh():Promise<boolean> {
  const user = getStoredUser()
  if(!user?.refreshToken) return false

  const res = await fetch(`${BASE_URL}/auth/token`, {
    method: "POST",
    headers:{
      "Content-Type":"application/json",
    },
    body:JSON.stringify({refreshToken: user.refreshToken})
  })

  if(!res.ok) return false

  const data = await res.json()

  // 기존 user 객체에 "병합"해서 저장 — name, email 등 다른 필드를 잃지 않기 위해.
  // 서버가 refreshToken도 새로 주면(회전) 그것까지 교체한다.
  localStorage.setItem("user", JSON.stringify({
    ...user,
    accessToken : data.accessToken,
    ...(data.refreshToken && {refreshToken: data.refreshToken})
  }))

  return true
}


// 모든 API 함수가 사용하는 공통 요청 함수.
// <T>는 "응답 JSON이 어떤 타입인지"를 호출하는 쪽이 정해주는 자리.
// 예: apiFetch<IInbound[]>('/dtin?...') → 반환 타입이 Promise<IInbound[]>가 된다.
export async function apiFetch<T>(path: string, options?:RequestInit):Promise<T> {

  let res = await doFetch(path, options)

  // 401이면 재발급 후 딱 한 번 재시도. /auth/* 는 제외 (무한 루프 방지)
  // - 딱 한 번: 재시도를 무제한 허용하면 실패 시 무한 반복에 빠진다
  // - /auth/* 제외: 로그인 실패(비밀번호 틀림)도 401이라, 그때 재발급을 시도하면 안 된다
  if(res.status === 401 && !path.startsWith("/auth/")){
    if(await tryRefresh()){
      res = await doFetch(path, options)
    }else{
      // refreshToken까지 만료 = 세션이 완전히 끝남 → 정리하고 로그인 화면으로.
      // 컴포넌트가 아니라 useRouter를 못 쓰므로 window.location을 사용.
      localStorage.removeItem("user")
      window.location.href = "/login"
      // 리다이렉트가 걸리는 동안 아래 코드가 실행되지 않도록 여기서 끊는다
      throw new ApiError(401, "세션이 만료되었습니다.")
    }
  }

  if(!res.ok){
    // 서버가 에러 이유를 body에 적어주므로 버리지 말고 메시지에 포함 (디버깅용)
    const body = await res.text()
    throw new ApiError(res.status, `API 오류: ${res.status} - ${body}`)
  }

  return res.json()
}


// export async function apiFetch<T>(path: string, options?:RequestInit):Promise<T> {

//   const localUser = typeof window !== "undefined" ? localStorage.getItem("user") : null

//   const token = localUser
//     ? (JSON.parse(localUser) as {accessToken : string}).accessToken
//     : null
  
//   const res = await fetch(`${BASE_URL}${path}`,{
//       ...options,
//       headers: { 
//           "Content-Type": "application/json", 
//           ...(token && {Authorization : `Bearer ${token}`}),
//           ...options?.headers 
//       },
//   })

//   if(!res.ok) throw new ApiError(res.status, `API 오류: ${res.status}`)
      
//   return res.json()
    
// }