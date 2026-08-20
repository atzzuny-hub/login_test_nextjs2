# [Next.js] 컴포넌트 안에 있던 fetch를 API 레이어로 분리하기

> 로그인 기능을 만들다 보니 컴포넌트 안에 `fetch` 코드가 통째로 들어가 있었다.
> 앞으로 로그아웃, 토큰 갱신 등 API가 계속 늘어날 텐데, 페이지마다 이걸 다 써줘야 하나?
> 답은 "아니오"였다. **API 레이어 분리** 과정을 단계별로 정리해 본다.

---

## 0. 분리하기 전 코드 (Before)

로그인 폼 컴포넌트 안에 서버 호출 코드가 전부 들어 있었다.

```tsx
// components/login-form.tsx (분리 전)
const handleClickLogin = async (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault()

  setErrorMessage('')
  setIsLoading(true)

  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email, password })
    })

    if (!res.ok) {
      setErrorMessage('이메일 또는 비밀번호를 확인해주세요')
      return
    }

    const result = await res.json()
    localStorage.setItem('user', JSON.stringify(result))
    router.replace('/dashboard')
  } catch (err) {
    console.log(err)
    setErrorMessage('서버에 연결할 수 없습니다.')
  } finally {
    setIsLoading(false)
  }
}
```

동작은 잘 한다. 그런데 문제가 있다.

---

## 1. 뭐가 문제일까?

비유하자면 이렇다. 학교의 **모든 교실**이 각자 중국집 전화번호를 외우고, 각자 전화해서, 각자 주문하는 상황이다.

- 교실(= 페이지/컴포넌트)이 늘어날 때마다 전화 거는 방법을 **복사해서 붙여넣어야** 한다.
- 중국집 전화번호(= 서버 주소)가 바뀌면? **모든 교실을 돌아다니며 고쳐야** 한다.
- "주문할 때는 꼭 학생증을 보여주세요"(= 인증 토큰) 같은 규칙이 생기면? 역시 **전부 고쳐야** 한다.

해결책은 간단하다. **주문 담당 직원을 한 명 두는 것.**

- 교실은 담당 직원에게 "짜장면 하나요"라고 말만 한다.
- 전화번호, 주문 방법, 실패했을 때 처리 방법은 담당 직원만 알고 있으면 된다.

코드로 옮기면 역할이 이렇게 나뉜다.

| 역할 | 파일 | 하는 일 |
|---|---|---|
| 주문 담당 직원 | `lib/api/client.ts` | 서버 주소 조합, 공통 헤더, 실패 검사 |
| 메뉴판 | `lib/api/auth.ts` | "로그인", "로그아웃" 같은 주문 종류 |
| 교실 | `components/login-form.tsx` | 화면에 보여주기 (로딩, 에러 메시지) |

폴더 구조는 이렇다.

```
lib/
  api/
    client.ts    ← 공용 fetch 래퍼 (모든 요청이 여기를 거침)
    auth.ts      ← 인증 관련 API 함수 모음
components/
  login-form.tsx ← UI만 담당
```

---

## 2. 1단계: 공용 래퍼 `client.ts` 만들기

모든 API 호출에서 **반복되는 부분**을 한 곳에 모은다.
반복되는 게 뭐였나 보면 — ① 서버 주소 붙이기, ② JSON 헤더, ③ `res.ok` 검사. 이 세 가지다.

```ts
// lib/api/client.ts
const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

export async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...options?.headers },
  })

  if (!res.ok) throw new ApiError(res.status, `API 오류: ${res.status}`)

  return res.json()
}
```

### 여기서 배운 것들

**① `ApiError` — 실패 쪽지 만들기**

`fetch`는 이상한 특징이 있다. 비밀번호가 틀려서 서버가 401을 돌려줘도 **에러를 던지지 않는다.** (인터넷이 끊겼을 때만 에러를 던진다.)

그래서 `res.ok`가 아니면 **직접 에러를 던지도록** 했다. 이때 그냥 `Error`가 아니라 `ApiError`라는 우리만의 에러 클래스를 만들었다. "서버가 거절한 것"(ApiError)과 "서버에 연결 자체가 안 된 것"(그 외 에러)을 나중에 구분하기 위해서다.

`constructor(public status: number, ...)` 문법은 TypeScript의 단축 표현으로, `this.status = status`를 자동으로 해준다. 덕분에 나중에 `err.status === 401` 같은 분기가 가능하다.

> ⚠️ 주의: 에디터 자동 import가 `next/dist/server/api-utils`의 `ApiError`를 잡아줄 수 있는데, 이건 Next.js **내부 구현 코드**라 쓰면 안 된다. 경로에 `dist`가 보이면 공개 API가 아니라는 신호다. 버전 올라가면 예고 없이 깨진다. (실제로 한 번 당할 뻔했다.)

**② `<T>` — 상자에 라벨 붙이기 (제네릭)**

`apiFetch<T>`의 `T`는 "이 요청의 응답이 어떤 모양인지"를 호출하는 쪽에서 알려주는 라벨이다. 택배 상자에 "안에 컵 들어있음"이라고 써 붙이는 것과 같다. 라벨을 붙이면 상자를 열 때(= 응답을 쓸 때) 에디터가 내용물을 알고 자동완성을 해준다.

**③ 헤더 병합 순서**

```ts
{ ...options, headers: { "Content-Type": "application/json", ...options?.headers } }
```

기본 헤더를 먼저 쓰고 `...options?.headers`를 뒤에 펼쳤다. 뒤에 오는 값이 이기기 때문에, 호출하는 쪽에서 헤더를 덮어쓸 수 있는 구조다.

---

## 3. 2단계: 메뉴판 `auth.ts` 만들기

이제 엔드포인트 하나당 함수 하나씩 만든다. 응답의 모양도 `interface`로 정의해서 라벨(`<T>`)로 붙여준다.

```ts
// lib/api/auth.ts
import { apiFetch } from "./client"

interface LoginResponse {
  email: string
  name: string
  auth: string
  accessToken: string
  refreshToken: string
  tmzn: string
  utc: string
  webClientIds: string[] | null
}

export function login(email: string, password: string) {
  return apiFetch<LoginResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  })
}
```

이 파일만 보면 "우리 서비스의 인증 API에는 뭐가 있고, 각각 뭘 주고받는지"가 한눈에 보인다. 문서 역할까지 하는 셈이다.

나중에 로그아웃, 토큰 갱신이 필요해지면 **이 파일에 함수만 추가**하면 된다.

```ts
export function logout() {
  return apiFetch("/auth/logout", { method: "POST" })
}
```

---

## 4. 3단계: 컴포넌트에서는 부르기만

이제 컴포넌트의 핸들러가 이렇게 줄어든다.

```tsx
// components/login-form.tsx (분리 후)
import { login } from "@/lib/api/auth"
import { ApiError } from "@/lib/api/client"

const handleClickLogin = async (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault()

  setErrorMessage('')
  setIsLoading(true)

  try {
    const result = await login(email, password)
    localStorage.setItem("user", JSON.stringify(result))
    router.replace("/dashboard")
  } catch (err) {
    if (err instanceof ApiError) {
      setErrorMessage('이메일 또는 비밀번호를 확인해주세요')
    } else {
      setErrorMessage('서버에 연결할 수 없습니다.')
    }
  } finally {
    setIsLoading(false)
  }
}
```

URL도, 헤더도, `res.ok` 검사도 사라졌다. 컴포넌트에 남은 건 **화면과 관련된 일**뿐이다.

- 로딩 시작/끝 (`isLoading`)
- 성공하면 저장하고 이동
- 실패하면 **어떤 실패인지에 따라** 다른 메시지 보여주기

`catch`의 `err instanceof ApiError`가 바로 아까 만든 "실패 쪽지" 덕분에 가능해진 부분이다.

- `ApiError`다 → 서버까지 갔는데 거절당함 → "이메일 또는 비밀번호를 확인해주세요"
- `ApiError`가 아니다 → 서버에 연결조차 안 됨 → "서버에 연결할 수 없습니다"

---

## 5. Before / After 비교

| | Before | After |
|---|---|---|
| 컴포넌트 안 코드 | fetch + 헤더 + 에러 검사 전부 | `await login(email, password)` 한 줄 |
| 서버 주소 변경 시 | 모든 페이지 수정 | `client.ts` 한 곳 |
| 새 API 추가 시 | 페이지마다 fetch 복붙 | `auth.ts`에 함수 추가 |
| 에러 구분 | 페이지마다 제각각 | `ApiError`로 일관되게 |
| 응답 타입 | `any`에 가까움 | `LoginResponse`로 자동완성 |

---

## 6. 다음에 할 일

이 구조의 진짜 힘은 다음 단계에서 나온다. 인증이 필요한 API가 생기면:

1. **토큰 자동 첨부** — 모든 요청에 `Authorization: Bearer ...`를 붙이는 코드를 `client.ts` **한 곳**에만 추가하면 전체 적용
2. **토큰 자동 갱신** — 401을 받으면 `/auth/token`으로 갱신하고 원래 요청을 재시도하는 로직도 `client.ts`에서 처리

만약 페이지마다 fetch를 복붙해 뒀다면 이 시점에 전부 갈아엎어야 했을 것이다. 호출부가 하나뿐일 때(= 로그인만 있을 때) 미리 분리해 둔 이유다.

---

## 정리

- 컴포넌트는 **화면**만, HTTP 통신은 **API 레이어**가 담당하도록 나눴다.
- `client.ts` = 주문 담당 직원 (공통 처리), `auth.ts` = 메뉴판 (API 함수 목록).
- `fetch`는 HTTP 에러에 throw하지 않으므로 `res.ok` 검사 후 커스텀 에러(`ApiError`)를 던지게 만들었다.
- 제네릭 `<T>`와 `interface`로 응답 타입을 잡아 자동완성까지 얻었다.
