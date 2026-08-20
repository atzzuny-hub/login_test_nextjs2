'use client'

import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { logout, type LoginResponse } from "@/lib/api/auth"
import { getDtinDataList, IInbound } from "@/lib/api/dtin";
import { useRouter } from "next/navigation";
import { useState } from "react";



export default function UserInfo(){

    const [invoiceData, setinvoiceData] = useState<IInbound[]>([])
    const router = useRouter()

    const handleClickLogout = async() => {

        const localUser = localStorage.getItem('user')
        if (!localUser) return
        const user = JSON.parse(localUser) as LoginResponse
        
        try{
            await logout(user.refreshToken)
        }catch(err){
            console.log(err);
            
        }finally {
            localStorage.removeItem('user')   // 성공하든 실패하든
            router.replace('/login')          // 무조건 로그아웃 처리
        }
    }

    const handleGetDataList = async () => {
        try {
            const result = await getDtinDataList({
            wmsLinkId: 1,                    // 실제 값으로
            startDt: 1755561600000,          // 조회 기간
            endDt: 1755993600000,
            searchDt: "REQ_DT",
            pageNo: 0,
            pageSize: 300,
            })
            setinvoiceData(result)
        } catch (err) {
            console.log(err)
        }
    }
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
                <ul className="grid gap-2 py-2 text-sm">             
                    {invoiceData.length === 0 && 
                        <li className="text-center">                    
                            <span>데이터 없음</span>
                        </li>
                    }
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