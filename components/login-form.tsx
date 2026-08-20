// ─────────────────────────────────────────────────────────────
// components/login-form.tsx — 로그인 신청서 컴포넌트
//
// 이메일/비밀번호를 받아 login API를 호출하고, 성공하면 토큰을
// localStorage에 저장한 뒤 대시보드로 이동시킨다.
// ─────────────────────────────────────────────────────────────

// useState(입력값 기억)와 onSubmit(이벤트 처리)을 쓰려면
// 브라우저에서 동작하는 클라이언트 컴포넌트여야 한다
'use client'

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { login } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function LoginForm(){

    // ⚠️ 테스트 편의로 실제 계정을 기본값에 넣었다면 커밋 전에 반드시 ''로 되돌릴 것!
    //    (커밋 히스토리에 한 번 남으면 지워도 영원히 남는다)
    const [email, setEmail] = useState<string>('')
    const [password, setPassword] = useState<string>('')
    const [errorMessage, setErrorMessage] = useState<string>('')   // 실패 사유 표시용
    const [isLoading, setIsLoading] = useState<boolean>(false)     // 요청 중 버튼 잠금용

    const router = useRouter()


    // const handleClickLogin = async(e:React.FormEvent<HTMLFormElement>) => {
    //     e.preventDefault()

    //     setErrorMessage('')
    //     setIsLoading(true) 

    //     try{
    //         const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/login`, {
    //             method:'POST',
    //             headers:{
    //             'Content-Type':'application/json'
    //             },
    //             body:JSON.stringify({email, password})
    //         })

    //         if(!res.ok){
    //             setErrorMessage('이메일 또는 비밀번호를 확인해주세요')
    //             return
    //         }

    //         const result = await res.json()
    //         localStorage.setItem('user', JSON.stringify(result))      
    //         router.replace('/dashboard')
    //     }catch(err){
    //         console.log(err);
    //         setErrorMessage('서버에 연결할 수 없습니다.')
    //     }finally { 
    //         setIsLoading(false) 
    //     }
        
    // }

    // <form onSubmit>에 연결된 제출 핸들러.
    // Login 버튼 클릭뿐 아니라 입력창에서 Enter를 쳐도 실행된다 (폼의 기본 동작).
    const handleClickLogin = async(e:React.FormEvent<HTMLFormElement>) => {
        // 브라우저의 기본 폼 제출(= 페이지 전체 새로고침)을 막는다.
        // 안 막으면 요청이 나가기도 전에 페이지가 리로드돼 버린다.
        e.preventDefault()

        setErrorMessage('')     // 이전 실패 메시지 초기화
        setIsLoading(true)      // 버튼 비활성화 → 요청 중 중복 클릭 방지

        try{
            // 서버가 준 응답(토큰 포함)을 통째로 주머니(localStorage)에 저장.
            // 이후 모든 API 요청은 client.ts가 여기서 토큰을 꺼내 쓴다.
            const result = await login(email, password)
            localStorage.setItem("user", JSON.stringify(result))
            // push 대신 replace: 뒤로가기를 눌러도 로그인 화면으로 되돌아오지 않게
            router.replace("/dashboard")
        }catch(err){
            // ApiError = 서버까지 갔지만 거절당함(비밀번호 틀림 등)
            // 그 외      = 서버에 연락 자체가 안 됨(서버 다운, 네트워크 문제)
            if(err instanceof ApiError){
                setErrorMessage('이메일 또는 비밀번호를 확인해주세요')
            }else{
                setErrorMessage('서버에 연결할 수 없습니다.')
            }
        }finally {
            // 성공/실패와 무관하게 버튼 잠금 해제 (성공 시엔 어차피 화면 이동)
            setIsLoading(false)
        }

    }

    return(
        <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>로그인 해보래?</CardTitle>
        </CardHeader>

        {/* 제출 이벤트는 버튼이 아니라 form에 건다 — Enter 제출까지 한 곳에서 처리 */}
        <form onSubmit={handleClickLogin}>
        <CardContent>
            <div className="flex flex-col gap-6">
              <div className="grid gap-2">
                <Label htmlFor="email">Email</Label>
                {/* value + onChange 쌍 = "제어 컴포넌트": 입력값을 React state가 관리.
                    required는 빈 값 제출을 브라우저가 먼저 막아준다 */}
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e)=>setEmail(e.target.value)}
                  placeholder="m@example.com"
                  required
                />
              </div>
              <div className="grid gap-2">
                <div className="flex items-center">
                  <Label htmlFor="password">Password</Label>
                  <a
                    href="#"
                    className="ml-auto inline-block text-sm underline-offset-4 hover:underline"
                  >
                    Forgot your password?
                  </a>
                </div>
                <Input 
                  id="password" 
                  type="password"
                  value={password}
                  onChange={(e)=>setPassword(e.target.value)} 
                  required 
                />
              </div>
            </div>
            {/* 조건부 렌더링: 메시지가 빈 문자열이면 아무것도 안 그림 */}
            {errorMessage && <p className="text-sm text-destructive">{errorMessage}</p>}
            </CardContent>
            <CardFooter className="flex-col gap-2 mt-3 ">
              {/* type="submit"이라 클릭 시 form의 onSubmit이 실행된다.
                  요청 중(isLoading)에는 비활성화 → 중복 로그인 요청 방지 */}
              <Button disabled={isLoading} type="submit" className="w-full">
                Login
              </Button>
            </CardFooter>
          </form>
        
      </Card>
    )
}