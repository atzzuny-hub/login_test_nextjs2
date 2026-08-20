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

    const [email, setEmail] = useState<string>('')
    const [password, setPassword] = useState<string>('')
    const [errorMessage, setErrorMessage] = useState<string>('')
    const [isLoading, setIsLoading] = useState<boolean>(false)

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

    const handleClickLogin = async(e:React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()

        setErrorMessage('')
        setIsLoading(true) 

        try{
            const result = await login(email, password)
            localStorage.setItem("user", JSON.stringify(result))
            router.replace("/dashboard")
        }catch(err){
            if(err instanceof ApiError){
                setErrorMessage('이메일 또는 비밀번호를 확인해주세요')                
            }else{
                setErrorMessage('서버에 연결할 수 없습니다.')
            }
        }finally { 
            setIsLoading(false) 
        }
        
    }

    return(
        <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>로그인 해보래?</CardTitle>
        </CardHeader>

        <form onSubmit={handleClickLogin}>
        <CardContent>
            <div className="flex flex-col gap-6">
              <div className="grid gap-2">
                <Label htmlFor="email">Email</Label>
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
            {errorMessage && <p className="text-sm text-destructive">{errorMessage}</p>}
            </CardContent>
            <CardFooter className="flex-col gap-2 mt-3 ">
              <Button disabled={isLoading} type="submit" className="w-full">
                Login
              </Button>
            </CardFooter>
          </form>
        
      </Card>
    )
}