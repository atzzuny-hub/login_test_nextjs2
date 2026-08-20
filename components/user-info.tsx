// ─────────────────────────────────────────────────────────────
// components/user-info.tsx — 대시보드의 안내 카드
//
// 로그인 후 보이는 화면. 입고 데이터 조회(get DATA)와
// 로그아웃(Logout) 두 가지 동작을 담당한다.
// ─────────────────────────────────────────────────────────────

'use client'

import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { logout, type LoginResponse } from "@/lib/api/auth"
import { getDtinDataList, IInbound } from "@/lib/api/dtin";
import { useRouter } from "next/navigation";
import { useState } from "react";



export default function UserInfo(){

    // 조회한 입고 목록. 초기값은 빈 배열 → 화면에는 "데이터 없음"이 먼저 보인다
    const [invoiceData, setinvoiceData] = useState<IInbound[]>([])
    const router = useRouter()

    const handleClickLogout = async() => {

        // 주머니(localStorage)에서 user를 꺼낸다. 없으면 이미 로그아웃 상태이므로 종료
        const localUser = localStorage.getItem('user')
        if (!localUser) return
        const user = JSON.parse(localUser) as LoginResponse

        try{
            // 서버에 refreshToken을 넘겨 세션 무효화를 "알린다"
            await logout(user.refreshToken)
        }catch(err){
            console.log(err);

        }finally {
            // 서버 응답이 실패해도 내 주머니만 비우면 이 브라우저에선 확실히 로그아웃.
            // 그래서 catch가 아니라 finally에서 처리한다
            localStorage.removeItem('user')   // 성공하든 실패하든
            router.replace('/login')          // 무조건 로그아웃 처리
        }
    }

    // get DATA 버튼 클릭 → 검색 조건으로 입고 목록을 조회해 state에 저장
    const handleGetDataList = async () => {
        try {
            const result = await getDtinDataList({
                wmsLinkId: -100,                    // 실제 값으로
                startDt: 1785283200,          // 조회 기간 (⚠️ 밀리초 13자리 기준인지 확인!)
                endDt: 1785974399,
                searchDt: "REQ_DT",
                pageNo: 0,
                pageSize: 300,
            })

            // state 저장 → React가 리렌더링 → 아래 map이 목록을 그린다.
            // 주의: 이 함수 안에서 invoiceData를 바로 읽으면 아직 옛날 값이다
            // (state는 다음 렌더링에 반영). 방금 받은 값은 result로 확인할 것.
            setinvoiceData(result)
        } catch (err) {
            console.log(err)
        }
    }


            console.log();
    return(
        <Card size="sm" className="mx-auto w-full max-w-xs">
            <CardHeader>
                <CardTitle>로그인 성공!</CardTitle>
                <CardAction>
                    <Button onClick={handleGetDataList} size="sm" className="w-full">
                        get DATA
                    </Button>   
                </CardAction>
            </CardHeader>
            <CardContent>
                {/* max-h-75(300px)를 넘으면 overflow-y-auto가 세로 스크롤을 만든다 */}
                <ul className="grid max-h-75 gap-2 overflow-y-auto py-2 text-sm">
                    {/* 목록이 비어 있을 때만 안내 문구 표시 */}
                    {invoiceData.length === 0 &&
                        <li className="text-center">
                            <span>데이터 없음</span>
                        </li>
                    }
                    {/* key는 React가 목록 항목을 구분하는 이름표.
                        지금은 index를 쓰지만, 고유값인 v.idx가 더 안전하다 */}
                    {invoiceData.map((v, index )=> (
                        <li key={index} className="text-center">
                            <span>{v.dataId}</span>
                        </li>
                    ))}
                </ul>
            </CardContent>
            <CardFooter className="flex-col gap-2">
                <Button onClick={handleClickLogout} size="sm" className="w-full">
                    Logout
                </Button>               
            </CardFooter>
            </Card>
    )
}