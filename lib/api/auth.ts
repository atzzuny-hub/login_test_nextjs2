// ─────────────────────────────────────────────────────────────
// lib/api/auth.ts — 인증 관련 API 목록 (로그인 / 로그아웃)
//
// 이 파일은 "어떤 주소로, 어떤 데이터를 보내는지"만 정의한다.
// 토큰 부착, 재발급, 에러 처리는 전부 client.ts(apiFetch)의 몫.
// ─────────────────────────────────────────────────────────────

import { apiFetch } from "./client";

// 로그인 성공 시 서버가 돌려주는 응답의 모양.
// login-form.tsx가 이 객체를 통째로 localStorage 'user'에 저장하고,
// 이후 client.ts가 여기서 accessToken/refreshToken을 꺼내 쓴다.
export interface LoginResponse{
    email: string,
    name: string,
    auth: string,
    accessToken: string,
    refreshToken: string,
    tmzn: string,
    utc: string,
    webClientIds: string[] | null,
}


// POST /auth/login — 이메일/비밀번호를 보내고 토큰을 받는다.
// <LoginResponse>로 응답 타입을 지정하면 호출하는 쪽에서 result.accessToken처럼
// 자동완성이 된다. (참고: /auth/* 경로는 401이어도 재발급을 시도하지 않음)
export function login(email:string, password:string){
    return apiFetch<LoginResponse>("/auth/login", {
        method:"POST",
        body: JSON.stringify({email, password}),
    })
}

// POST /auth/logout — 서버에 refreshToken을 넘겨 세션을 무효화한다.
// 응답 본문을 쓸 일이 없어서 제네릭을 지정하지 않았다 (T는 unknown이 됨).
// 실제 localStorage 정리와 화면 이동은 호출하는 쪽(user-info.tsx)의 책임.
export function logout(refreshToken:string){
    return apiFetch("/auth/logout",{
        method:"POST",
        body: JSON.stringify({refreshToken}),
    })
}